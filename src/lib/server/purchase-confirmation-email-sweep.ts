import type { PurchaseConfirmationEmailAdmin } from "@/lib/server/purchase-confirmation-email";
import { sendPurchaseConfirmationEmailIfNeeded } from "@/lib/server/purchase-confirmation-email";

/**
 * Lote padrão por execução — nunca ilimitado. 20 é generoso para o
 * volume esperado do Mosaico (pagamento único, não recorrente) e
 * barato o suficiente pra rodar com frequência sem custo real.
 */
const DEFAULT_BATCH_LIMIT = 20;

/**
 * Orçamento de tempo (2026-11-23, revisão "risco de loop infinito") —
 * nunca processa além deste tempo de parede numa única execução,
 * mesmo que `limit` ainda não tenha sido atingido. 8 segundos fica
 * seguro mesmo sob o limite mais curto que a Vercel impõe hoje (10s no
 * plano Hobby para Serverless Functions) — mantém uma margem real para
 * a própria sobrecarga de iniciar a função e responder, nunca cortando
 * em cima da hora. Em planos com limite maior, isso só significa que
 * um lote grande é dividido em menos itens por execução — nada é
 * perdido: um item não processado por falta de tempo nunca teve seu
 * estado tocado (o claim só acontece DEPOIS desta checagem), continua
 * elegível exatamente como estava para a próxima execução do cron, 15
 * minutos depois (vercel.json).
 */
const TIME_BUDGET_MS = 8000;

/**
 * Timeout individual para as DUAS chamadas que esta varredura faz por
 * conta própria, fora do loop de itens (`list_stale_purchase_confirmation_emails`
 * e `count_exhausted_purchase_confirmation_emails`) — verificação final
 * do timeout (2026-11-23): essas duas chamadas não tinham NENHUM
 * `AbortSignal` até esta correção, então uma delas presa travaria a
 * varredura inteira por tempo indefinido, driblando completamente o
 * orçamento de 8s (que só cobria o loop, nunca estas duas leituras).
 * 3s (mais curto que os 5s usados pelas chamadas por item em
 * purchase-confirmation-email.ts, de propósito — são leituras simples
 * de uma única consulta, nunca deveriam demorar perto disso em
 * condição normal) garante que, mesmo no pior caso, cada uma delas
 * nunca consome mais que uma fração pequena do orçamento total.
 */
const SWEEP_OWN_CALL_TIMEOUT_MS = 3000;

export interface PurchaseConfirmationEmailSweepResult {
  /** Quantos candidatos a varredura encontrou (sempre <= limit). */
  processados: number;
  enviados: number;
  /** Recuperados = enviados que vieram de 'sending' preso ou 'failed'
   * — nesta função, todo "enviado" por uma varredura É uma
   * recuperação por definição (o caminho "normal" de primeiro envio é
   * sempre o webhook, nunca esta varredura) — mantido como campo
   * próprio só para o log ficar explícito sobre a natureza da
   * operação, não porque o cálculo seja diferente de `enviados`. */
  recuperados: number;
  falharam: number;
  /** Reivindicação não obtida (outra execução concorrente já estava
   * processando a mesma linha, ou o estado mudou entre a listagem e a
   * tentativa) — não é uma falha, é o mecanismo de concorrência
   * funcionando como esperado. */
  pulados: number;
  /** Nenhum candidato elegível encontrado nesta execução. */
  vazio: boolean;
  /** Candidatos listados mas NÃO processados por falta de tempo
   * (orçamento de TIME_BUDGET_MS esgotado no meio do lote) — ficam
   * exatamente como estavam, elegíveis de novo na próxima execução. */
  interrompidosPorTempo: number;
  /** Compras 'paid' que já esgotaram as 5 tentativas (migration 0010)
   * e PARARAM de ser reivindicadas automaticamente — nunca incluídas
   * em `falharam` desta execução (podem ter esgotado em execuções
   * passadas) — só para visibilidade/monitoramento de quanto ainda
   * precisa de uma ação manual. */
  esgotados: number;
}

/**
 * Varredura de recuperação — encontra compras 'paid' cujo e-mail de
 * confirmação nunca foi enviado com sucesso (preso em 'sending' além
 * do lease de 5 minutos, 'failed', ou 'not_sent' há mais de 5 minutos —
 * ver list_stale_purchase_confirmation_emails, migration 0010) e tenta
 * reenviar cada uma, reaproveitando o MESMO claim atômico e a MESMA
 * idempotencyKey determinística que o webhook já usa — nunca um
 * caminho de envio paralelo e diferente.
 *
 * Protegida contra duas execuções concorrentes processarem a mesma
 * linha: cada tentativa passa pelo claim atômico de
 * sendPurchaseConfirmationEmailIfNeeded, que só deixa UMA execução
 * reivindicar cada linha por vez (confirmado em Postgres real, ver
 * scripts/validate-purchase-confirmation-email-postgres.sh) — esta
 * função não precisa de nenhum lock próprio além disso.
 *
 * Nunca lança: cada item é processado dentro de seu próprio try/catch,
 * e sendPurchaseConfirmationEmailIfNeeded já nunca lança por conta
 * própria — uma falha num item nunca interrompe os demais.
 */
export async function runPurchaseConfirmationEmailSweep(
  admin: PurchaseConfirmationEmailAdmin,
  limit: number = DEFAULT_BATCH_LIMIT,
  /** Parâmetro de teste — produção nunca precisa passar isto, usa
   * sempre TIME_BUDGET_MS. Exposto como parâmetro (em vez de uma
   * constante só interna) pra os testes automatizados conseguirem
   * exercitar a interrupção por tempo em milissegundos, sem depender
   * de um teste real de 8 segundos. */
  timeBudgetMs: number = TIME_BUDGET_MS,
): Promise<PurchaseConfirmationEmailSweepResult> {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : DEFAULT_BATCH_LIMIT;

  // Marcado ANTES da primeira chamada externa (não depois) — o
  // orçamento de tempo precisa contar a varredura inteira, nunca só o
  // loop de itens. Antes desta correção, uma `list_stale_...` presa
  // consumia tempo real sem nunca ser contabilizada contra
  // `timeBudgetMs`.
  const inicio = Date.now();

  const result: PurchaseConfirmationEmailSweepResult = {
    processados: 0,
    enviados: 0,
    recuperados: 0,
    falharam: 0,
    pulados: 0,
    vazio: true,
    interrompidosPorTempo: 0,
    esgotados: 0,
  };

  const { data: candidatos, error } = await admin
    .rpc("list_stale_purchase_confirmation_emails", { p_limit: safeLimit })
    .abortSignal(AbortSignal.timeout(SWEEP_OWN_CALL_TIMEOUT_MS));

  if (error) {
    console.error("purchase-confirmation-email-sweep: falha ao listar candidatos", error.code);
    return result;
  }

  const lista = Array.isArray(candidatos)
    ? (candidatos as Array<{ provider: string; provider_event_id: string; user_id: string }>)
    : [];

  result.vazio = lista.length === 0;

  for (const candidato of lista) {
    if (Date.now() - inicio > timeBudgetMs) {
      // Orçamento de tempo esgotado — para AQUI, antes de tocar neste
      // candidato (nenhum claim foi tentado para ele). Os restantes do
      // lote nunca foram processados nem tiveram estado alterado —
      // continuam elegíveis para a próxima execução do cron.
      result.interrompidosPorTempo = lista.length - result.processados;
      break;
    }

    result.processados += 1;
    try {
      const outcome = await sendPurchaseConfirmationEmailIfNeeded({
        admin,
        userId: candidato.user_id,
        provider: candidato.provider,
        providerEventId: candidato.provider_event_id,
        // Nunca disponível aqui: o nome do pagador só existe no
        // payload do Mercado Pago no momento do webhook original, não
        // fica persistido em `purchases`. O e-mail da varredura usa a
        // saudação genérica (ver renderPurchaseConfirmationEmail) —
        // comportamento correto, nunca um nome inventado.
        payerFirstName: undefined,
      });

      if (outcome.outcome === "sent") {
        result.enviados += 1;
        result.recuperados += 1;
      } else if (outcome.outcome === "not_claimed") {
        result.pulados += 1;
      } else {
        result.falharam += 1;
      }
    } catch (err) {
      // Defesa em profundidade — sendPurchaseConfirmationEmailIfNeeded
      // já não deveria lançar; se lançar de qualquer forma, a
      // varredura continua para os próximos itens do lote.
      console.error("purchase-confirmation-email-sweep: item falhou de forma inesperada", {
        errorClass: err instanceof Error ? err.constructor.name : typeof err,
      });
      result.falharam += 1;
    }
  }

  // Só monitoramento — nunca decide nada aqui, nunca afeta o
  // processamento acima. Se a consulta falhar, fica em 0 (nunca
  // interrompe a varredura por causa de uma métrica).
  const { data: exhausted, error: exhaustedError } = await admin
    .rpc("count_exhausted_purchase_confirmation_emails", {})
    .abortSignal(AbortSignal.timeout(SWEEP_OWN_CALL_TIMEOUT_MS));
  if (exhaustedError) {
    console.error(
      "purchase-confirmation-email-sweep: falha ao contar registros esgotados",
      exhaustedError.code,
    );
  } else if (typeof exhausted === "number") {
    result.esgotados = exhausted;
  }

  return result;
}
