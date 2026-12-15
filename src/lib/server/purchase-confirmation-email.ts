import type { createAdminClient } from "@/lib/server/supabase-admin";
import { getResendClient, getEmailFromAddress } from "@/lib/server/resend";
import { resolveCheckoutBackUrls } from "@/lib/server/mercadopago";
import { renderPurchaseConfirmationEmail } from "@/lib/server/email/purchase-confirmation";

/**
 * Mesmo client administrativo que o webhook já cria (nunca um segundo
 * client novo aqui) — tipo derivado diretamente de `createAdminClient`
 * (`@supabase/supabase-js` real), nunca uma interface própria
 * reimplementando a forma do client. Só dois métodos são de fato
 * usados neste módulo: `rpc(...)` (máquina de estados em `purchases`,
 * migration 0010) e `from("profiles").select(...)` (e-mail do
 * comprador).
 */
export type PurchaseConfirmationEmailAdmin = NonNullable<ReturnType<typeof createAdminClient>>;

/**
 * Resultado de uma tentativa — usado pela varredura de recuperação
 * (src/lib/server/purchase-confirmation-email-sweep.ts) pra contar
 * "quantos enviou/recuperou/falharam/pulou" sem precisar reconsultar o
 * banco depois de cada item. O webhook (chamador original) continua
 * livre pra ignorar o retorno — nada aqui muda o comportamento dele.
 */
export type SendPurchaseConfirmationEmailOutcome =
  | { outcome: "sent" }
  | { outcome: "not_claimed" }
  | {
      outcome: "failed";
      reason: "claim_error" | "profile_error" | "invalid_email" | "resend_not_configured" | "resend_error" | "unexpected_error";
    };

export interface SendPurchaseConfirmationEmailParams {
  /** Client já criado pelo chamador (webhook) — nunca criado aqui de
   * novo; o webhook já checou `null`/503 antes de chegar a este ponto. */
  admin: PurchaseConfirmationEmailAdmin;
  userId: string;
  provider: string;
  providerEventId: string;
  /** `payer.first_name` do próprio pagamento no Mercado Pago — nunca
   * inventado; `undefined`/`null` quando o provedor não trouxe esse
   * dado (ver renderPurchaseConfirmationEmail). */
  payerFirstName?: string | null;
  /** `transaction_amount` do próprio pagamento, já em centavos — nunca
   * inventado; `undefined`/`null` quando o provedor não trouxe esse
   * dado (ver renderPurchaseConfirmationEmail). */
  amountCents?: number | null;
  /** Parâmetro de teste — produção nunca precisa passar isto, usa
   * sempre EXTERNAL_CALL_TIMEOUT_MS. Exposto (mesmo padrão de
   * `timeBudgetMs` em purchase-confirmation-email-sweep.ts) pra os
   * testes automatizados conseguirem exercitar o abort de verdade
   * (`AbortSignal.timeout` real, nunca simulado) sem esperar 5
   * segundos de verdade. */
  externalCallTimeoutMs?: number;
}

/**
 * Chave de idempotência enviada ao Resend (`Idempotency-Key`) — pura e
 * determinística: a MESMA chamada lógica (mesmo provider + mesmo
 * provider_event_id) sempre produz a MESMA chave, em qualquer
 * tentativa (primeiro envio, reenvio depois de 'failed', ou
 * recuperação de uma linha 'sending' com lease vencido). Prefixo
 * "confirmation-email" escopa a chave só a este tipo de e-mail — nunca
 * colide com uma futura idempotencyKey de outro tipo de envio que
 * reaproveite o mesmo (provider, provider_event_id).
 */
function buildResendIdempotencyKey(provider: string, providerEventId: string): string {
  return `confirmation-email:${provider}:${providerEventId}`;
}

function logErro(contexto: string, detalhe?: string) {
  // Nunca loga token, payload do webhook, nem o e-mail do comprador —
  // só o contexto e, quando existir, o código de erro (nunca a
  // mensagem completa, que pode conter dado do Postgres/Resend).
  console.error(`purchase-confirmation-email: ${contexto}`, detalhe ?? "");
}

/**
 * Timeout real para CADA chamada externa individual (claim, leitura de
 * perfil, Resend, mark_sent/mark_failed) — revisão "verificação final
 * do timeout" (2026-11-23): o orçamento de 8s da varredura
 * (src/lib/server/purchase-confirmation-email-sweep.ts) só é checado
 * ENTRE itens do lote — sem isto, uma única chamada presa (conexão que
 * nunca responde) travaria indefinidamente DENTRO de um item, nunca
 * sendo interrompida por aquele controle de loop.
 *
 * `AbortSignal.timeout(ms)` é o mecanismo padrão do Node/Web, nunca
 * uma implementação própria de timeout — confirmado, por leitura do
 * código-fonte instalado de `@supabase/postgrest-js`
 * (PostgrestBuilder.ts: `then()` nunca rejeita quando
 * `shouldThrowOnError` é falso — o padrão desta rota, já auditado —
 * um abort é capturado e devolvido como `{ data: null, error }`, nunca
 * uma exceção não tratada; fetchWithRetry.ts: um abort por
 * `AbortSignal.timeout()` explicitamente NUNCA é reentregue pela
 * lógica de retry interna do SDK, propaga imediatamente), que o SDK
 * `resend` aceita (`RequestOptions.signal`).
 *
 * 5s por chamada — bem abaixo do menor tempo máximo de execução que a
 * Vercel impõe hoje (10s no plano Hobby), com margem real mesmo se
 * mais de uma chamada do mesmo item precisar desse tempo todo.
 */
const EXTERNAL_CALL_TIMEOUT_MS = 5000;

/**
 * Códigos de erro do Resend (`RESEND_ERROR_CODE_KEY`, SDK `resend`)
 * cuja causa é configuração/formato da PRÓPRIA requisição — nunca
 * algo que uma nova tentativa, sem nenhuma mudança de código ou
 * variável de ambiente, possa corrigir. Lista fechada (nunca "o
 * contrário de uma lista de transitórios") de propósito: um código
 * novo, ainda não visto, cai no lado TRANSITÓRIO por padrão — mais
 * seguro tentar de novo (e desistir depois de 5 tentativas, nunca "para
 * sempre") do que desistir precocemente de um código que, na verdade,
 * era recuperável. Janela até desistir depende da frequência do cron
 * (vercel.json) — hoje diária (limite do plano Hobby da Vercel: cron
 * só pode rodar no máximo 1x/dia), então até ~5 dias, não mais as ~4h
 * de quando o cron rodava a cada 15 minutos.
 */
const PERMANENT_RESEND_ERROR_NAMES = new Set([
  "validation_error",
  "missing_api_key",
  "restricted_api_key",
  "invalid_api_key",
  "invalid_attachment",
  "invalid_from_address",
  "invalid_access",
  "invalid_parameter",
  "invalid_region",
  "missing_required_field",
  "security_error",
  "invalid_idempotency_key",
  "invalid_idempotent_request",
  "method_not_allowed",
  "not_found",
]);

/**
 * `true` quando o chamador deve passar `p_permanent: true` para
 * `mark_purchase_confirmation_email_failed` — pula direto pro teto de
 * tentativas (migration 0010) em vez de gastar o orçamento de retries
 * num caso que nenhuma nova tentativa vai resolver.
 */
function isPermanentResendErrorName(name: string | undefined): boolean {
  return typeof name === "string" && PERMANENT_RESEND_ERROR_NAMES.has(name);
}

/**
 * Tenta enviar o e-mail de confirmação de compra — chamada só DEPOIS
 * que `apply_purchase_event` já confirmou `status === "paid"` (quem
 * chama garante isso; esta função não decide status de pagamento).
 *
 * NUNCA lança. Qualquer falha — Resend indisponível, e-mail do
 * comprador ausente/inválido, erro de rede, erro do Postgres — é
 * registrada (só a classe/código do erro, nunca dado sensível) e
 * absorvida aqui. Isso é deliberado: o pagamento já foi confirmado e o
 * acesso já foi liberado por `apply_purchase_event` ANTES desta função
 * ser chamada — uma falha de e-mail nunca pode reverter isso nem fazer
 * o webhook responder diferente ao Mercado Pago.
 *
 * Idempotência: `claim_purchase_confirmation_email` (migration 0010) é
 * um UPDATE condicional atômico — só um processo consegue sair de
 * 'not_sent'/'failed' para 'sending' por vez. Webhooks repetidos para o
 * mesmo pagamento (mesmo `provider_event_id`) chamam esta função várias
 * vezes; todas além da primeira recebem `null` do claim e retornam sem
 * enviar nada — nunca duplica o e-mail. Um reenvio deliberado e
 * controlado (fora do escopo desta função) só precisaria chamar isto
 * de novo depois de confirmar que o estado está 'failed'.
 */
export async function sendPurchaseConfirmationEmailIfNeeded(
  params: SendPurchaseConfirmationEmailParams,
): Promise<SendPurchaseConfirmationEmailOutcome> {
  const { admin, userId, provider, providerEventId, payerFirstName, amountCents } = params;
  const timeoutMs = params.externalCallTimeoutMs ?? EXTERNAL_CALL_TIMEOUT_MS;

  try {
    const claim = await admin
      .rpc("claim_purchase_confirmation_email", {
        p_provider: provider,
        p_provider_event_id: providerEventId,
      })
      .abortSignal(AbortSignal.timeout(timeoutMs));
    if (claim.error) {
      logErro("falha ao reivindicar o envio (claim)", claim.error.code);
      return { outcome: "failed", reason: "claim_error" };
    }
    if (!claim.data) {
      // Já enviado, já em andamento por outra chamada concorrente, a
      // linha não existe para este (provider, provider_event_id), ou o
      // pagamento não está (mais) 'paid' — em qualquer um dos casos,
      // nunca envia aqui.
      return { outcome: "not_claimed" };
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .abortSignal(AbortSignal.timeout(timeoutMs))
      .maybeSingle();

    const email = profile?.email;
    if (profileError) {
      logErro("falha ao consultar e-mail do comprador", profileError.code);
      // TRANSITÓRIO: falha de leitura do Postgres, nada a ver com o
      // dado em si — vale a pena tentar de novo.
      await marcarComoFalho(admin, provider, providerEventId, false, timeoutMs);
      return { outcome: "failed", reason: "profile_error" };
    }
    if (typeof email !== "string" || !email.includes("@")) {
      logErro("comprador sem e-mail válido no perfil");
      // PERMANENTE: profiles.email não tem nenhum fluxo de edição hoje
      // — sem isso mudar, nenhuma nova tentativa vai ajudar. Pula
      // direto pro teto de tentativas (migration 0010).
      await marcarComoFalho(admin, provider, providerEventId, true, timeoutMs);
      return { outcome: "failed", reason: "invalid_email" };
    }

    const resend = getResendClient();
    const from = getEmailFromAddress();
    if (!resend || !from) {
      logErro("Resend não configurado (RESEND_API_KEY/EMAIL_FROM ausentes) — envio pulado");
      // TRANSITÓRIO de propósito, mesmo sendo um problema de
      // configuração: até a Ana configurar RESEND_API_KEY/EMAIL_FROM,
      // o teto de 5 tentativas (migration 0010) já limita o custo
      // disso a uns poucos dias de backoff antes de desistir (cron
      // diário, limite do plano Hobby da Vercel — ver vercel.json) —
      // aceitável, e muito melhor que travar pra sempre (permanente)
      // uma compra só porque ela aconteceu antes da configuração
      // existir, o que impediria qualquer recuperação automática
      // depois que a Ana configurar.
      await marcarComoFalho(admin, provider, providerEventId, false, timeoutMs);
      return { outcome: "failed", reason: "resend_not_configured" };
    }

    const accountUrl = resolveCheckoutBackUrls()?.success ?? null;
    const { subject, html, text } = renderPurchaseConfirmationEmail({
      firstName: payerFirstName ?? null,
      accountUrl,
      amountCents: amountCents ?? null,
    });

    try {
      // idempotencyKey DETERMINÍSTICA (só função de provider +
      // provider_event_id, igual em toda tentativa — nunca um valor
      // aleatório por chamada) — ver CORREÇÃO 2026-11-23 na migration
      // 0010: é o que torna seguro reivindicar de novo uma linha
      // 'sending' presa (lease vencido) ou reenviar depois de 'failed'.
      // Sem isso, um timeout em que o Resend recebeu a requisição mas
      // esta função nunca viu a resposta poderia causar um e-mail
      // duplicado numa nova tentativa — com a chave, o Resend reconhece
      // a repetição e devolve o resultado já processado, nunca envia
      // de novo.
      const idempotencyKey = buildResendIdempotencyKey(provider, providerEventId);
      const sendResult = await resend.emails.send(
        { from, to: email, subject, html, text },
        { idempotencyKey, signal: AbortSignal.timeout(timeoutMs) },
      );
      if (sendResult.error) {
        const permanente = isPermanentResendErrorName(sendResult.error.name);
        logErro("Resend retornou erro no envio", `${sendResult.error.name}${permanente ? " (permanente)" : " (transitório)"}`);
        await marcarComoFalho(admin, provider, providerEventId, permanente, timeoutMs);
        return { outcome: "failed", reason: "resend_error" };
      }
    } catch (err) {
      // Uma exceção aqui (nunca um {error} estruturado) é sempre coisa
      // de rede/transporte (timeout — inclusive o nosso próprio
      // AbortSignal.timeout disparando, que rejeita com `TimeoutError`
      // — conexão recusada, DNS) — nunca classificada como permanente:
      // a mesma chamada pode funcionar na próxima tentativa sem
      // nenhuma mudança de configuração.
      logErro(
        "falha ao chamar a API do Resend",
        err instanceof Error ? err.constructor.name : typeof err,
      );
      await marcarComoFalho(admin, provider, providerEventId, false, timeoutMs);
      return { outcome: "failed", reason: "resend_error" };
    }

    await marcarComoEnviado(admin, provider, providerEventId, timeoutMs);
    return { outcome: "sent" };
  } catch (err) {
    // Defesa em profundidade — nenhum caminho acima deveria lançar sem
    // já ter sido capturado, mas esta função não pode, em nenhuma
    // circunstância, propagar uma exceção para quem chamou.
    logErro(
      "falha inesperada",
      err instanceof Error ? err.constructor.name : typeof err,
    );
    return { outcome: "failed", reason: "unexpected_error" };
  }
}

async function marcarComoEnviado(
  admin: PurchaseConfirmationEmailAdmin,
  provider: string,
  providerEventId: string,
  timeoutMs: number,
) {
  const { error } = await admin
    .rpc("mark_purchase_confirmation_email_sent", {
      p_provider: provider,
      p_provider_event_id: providerEventId,
    })
    .abortSignal(AbortSignal.timeout(timeoutMs));
  if (error) logErro("falha ao marcar e-mail como enviado", error.code);
}

async function marcarComoFalho(
  admin: PurchaseConfirmationEmailAdmin,
  provider: string,
  providerEventId: string,
  permanente: boolean,
  timeoutMs: number,
) {
  const { error } = await admin
    .rpc("mark_purchase_confirmation_email_failed", {
      p_provider: provider,
      p_provider_event_id: providerEventId,
      p_permanent: permanente,
    })
    .abortSignal(AbortSignal.timeout(timeoutMs));
  if (error) logErro("falha ao marcar e-mail como falho", error.code);
}
