import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { MercadoPagoError, Payment } from "mercadopago";
import {
  getMercadoPagoConfig,
  resolveMercadoPagoEnvironment,
} from "@/lib/server/mercadopago";
import { createAdminClient } from "@/lib/server/supabase-admin";
import {
  sendPurchaseConfirmationEmailIfNeeded,
  type PurchaseConfirmationEmailAdmin,
} from "@/lib/server/purchase-confirmation-email";

/**
 * Timeout individual para as duas chamadas feitas por
 * `blockSandboxPurchaseConfirmationEmail` — mesmo valor e mesmo motivo
 * já usados para as chamadas equivalentes em
 * src/lib/server/purchase-confirmation-email.ts (EXTERNAL_CALL_TIMEOUT_MS):
 * nenhuma chamada externa sem `AbortSignal`, nunca uma espera
 * indefinida presa dentro do webhook.
 */
const SANDBOX_EMAIL_BLOCK_TIMEOUT_MS = 5000;

/**
 * Status do Mercado Pago -> status aceito pela coluna `purchases.status`
 * (`check (status in ('pending','paid','refused','refunded','disputed'))`,
 * migration 0001). Nunca grava um valor fora dessa lista.
 */
function mapStatus(mpStatus: string | undefined): string {
  switch (mpStatus) {
    case "approved":
      return "paid";
    case "pending":
    case "in_process":
      return "pending";
    case "rejected":
    case "cancelled":
      return "refused";
    case "refunded":
      return "refunded";
    case "charged_back":
      return "disputed";
    default:
      return "pending";
  }
}

/**
 * Valida a assinatura `x-signature` (formato `ts=...,v1=...`) contra o
 * template documentado pelo Mercado Pago:
 * `id:{data.id};request-id:{x-request-id};ts:{ts};`, HMAC-SHA256 com o
 * segredo da integração. Nunca processa a notificação sem isso passar.
 */
function isSignatureValid(
  signatureHeader: string,
  requestId: string,
  dataId: string,
  secret: string,
): boolean {
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => p.trim().split("=") as [string, string]),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const template = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const expected = createHmac("sha256", secret).update(template).digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(v1, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  const config = getMercadoPagoConfig();
  if (!secret || !config) {
    return NextResponse.json(
      { error: "webhook_not_configured" },
      { status: 501 },
    );
  }

  // `MERCADOPAGO_ENV` ausente, inválida ou incompatível com `NODE_ENV`
  // (ver `resolveMercadoPagoEnvironment`, src/lib/server/mercadopago.ts):
  // falha aqui, antes de consultar a API do Mercado Pago. Nunca tenta
  // inferir o ambiente pelo formato do token.
  //
  // Valor capturado (nunca recalculado mais abaixo) porque também é
  // usado, depois, para decidir se um pagamento 'paid' pode acionar o
  // e-mail de confirmação de verdade — ver bloco perto do fim desta
  // função. Daqui em diante, `mercadoPagoEnvironment` é garantidamente
  // "test" ou "production" (nunca null, pelo próprio tipo
  // `MercadoPagoEnvironment`), por causa do `return` acima.
  const mercadoPagoEnvironment = resolveMercadoPagoEnvironment();
  if (!mercadoPagoEnvironment) {
    return NextResponse.json(
      { error: "mercadopago_environment_not_configured" },
      { status: 501 },
    );
  }

  const url = new URL(request.url);
  const dataId = url.searchParams.get("data.id");
  const signatureHeader = request.headers.get("x-signature");
  const requestId = request.headers.get("x-request-id");

  if (!dataId || !signatureHeader || !requestId) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  if (!isSignatureValid(signatureHeader, requestId, dataId, secret)) {
    // Nunca registrar o cabeçalho de assinatura nem o corpo em log —
    // só o resultado da validação.
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  // Nunca confiar só na notificação: consultar o pagamento de verdade
  // na API do Mercado Pago antes de qualquer decisão de acesso.
  const payment = new Payment(config);
  let result;
  try {
    result = await payment.get({ id: dataId });
  } catch (err) {
    // Captura só esta chamada externa (nunca o handler inteiro) — uma
    // falha de validação ou de gravação no Supabase mais abaixo continua
    // com o próprio tratamento, sem passar por aqui. Nunca loga corpo,
    // causas ou o erro inteiro (podem trazer dado do pagamento) — só a
    // classe do erro e o status HTTP, quando o SDK fornece. 502 (não
    // 500) de propósito: sinaliza falha externa, nunca concede acesso
    // nem responde como processado, e convida o Mercado Pago a tentar
    // entregar a notificação de novo mais tarde — o próprio mecanismo
    // de retry de webhook dele, não algo que este código precisa
    // reimplementar.
    console.error("webhook mercadopago: falha ao consultar pagamento na API", {
      errorClass: err instanceof Error ? err.constructor.name : typeof err,
      status: err instanceof MercadoPagoError ? err.status : undefined,
    });
    return NextResponse.json({ error: "payment_lookup_failed" }, { status: 502 });
  }

  const admin = createAdminClient();
  if (!admin) {
    // Sem service_role configurada, não há como gravar `purchases` nem
    // liberar acesso (RLS bloqueia isso pra qualquer outro papel, de
    // propósito). Responder 501 em vez de fingir que processou.
    return NextResponse.json(
      { error: "access_grant_not_configured" },
      { status: 501 },
    );
  }

  const userId = result.external_reference;
  if (!userId) {
    return NextResponse.json({ error: "missing_external_reference" }, { status: 400 });
  }

  const status = mapStatus(result.status);

  // Timestamp do PRÓPRIO pagamento, nunca da hora de processamento deste
  // servidor — é o que a coluna já documentava desde a migration 0001
  // ("timestamp do PROVEDOR, nunca do recebimento"), mas o código nunca
  // tinha honrado isso. `date_last_updated` é o campo que o tipo da SDK
  // documenta como "Last modification timestamp" — usado como guarda de
  // ordenação pela função abaixo. NÃO HÁ confirmação na documentação
  // oficial de que esse campo se atualiza em TODA transição de status
  // (reembolso, disputa) — a mesma incerteza já registrada na migration
  // 0004 (seção "PENDENTE DE CONFIRMAÇÃO EXTERNA"), não resolvida nesta
  // etapa. Por isso a função SQL nunca trata um timestamp empatado como
  // prova de ordem real dos eventos — resolve empate por precedência de
  // status (Etapa 6 da migration 0004), não por este campo. `new Date()`
  // só como último recurso, se o pagamento não trouxer nenhum dos três
  // campos (degrada pro comportamento antigo apenas nesse caso raro,
  // nunca silenciosamente no caminho comum).
  const providerEventAt =
    result.date_last_updated ?? result.date_approved ?? result.date_created ?? new Date().toISOString();

  // Grava o evento E recalcula has_paid_access numa única chamada
  // atômica (função apply_purchase_event, migration 0004) — nunca duas
  // escritas sequenciais independentes. A função:
  //   - só aplica a atualização se este evento for igual ou mais recente
  //     que o já gravado para o mesmo (provider, provider_event_id),
  //     nunca deixando um evento atrasado reverter um estado mais novo;
  //   - recalcula has_paid_access como EXISTS de qualquer compra 'paid'
  //     do usuário, nunca um valor imperativo fixado só pelo status
  //     desta chamada — consistente mesmo se o usuário tiver mais de uma
  //     compra;
  //   - levanta exceção (nunca aplica silenciosamente) se a compra já
  //     registrada para este provider_event_id pertencer a outro
  //     usuário (guarda de titularidade, Etapa 8).
  //
  // Etapa 8 (Parte B): o comportamento PADRÃO do @supabase/supabase-js
  // (confirmado via leitura do código-fonte instalado,
  // node_modules/@supabase/postgrest-js/src/PostgrestBuilder.ts, e via
  // teste de integração local contra um PostgREST real) é resolver com
  // `{ data, error }` mesmo quando a função Postgres levanta exceção —
  // nunca rejeitar a Promise — enquanto `.rpc()` não encadear
  // `.throwOnError()`, o que este código nunca faz. O try/catch abaixo
  // não deveria disparar no caminho atual; existe como defesa em
  // profundidade contra uma mudança futura (ex.: alguém encadear
  // `.throwOnError()`) virar uma exceção não tratada aqui, deixando de
  // responder ao Mercado Pago (que reinterpretaria como falha de
  // entrega e tentaria de novo — comportamento aceitável, mas pior que
  // um 500 explícito e silencioso quanto a detalhes do erro).
  let applyError: { code?: string } | null;
  try {
    const rpcResult = await admin.rpc("apply_purchase_event", {
      p_user_id: userId,
      p_provider: "mercadopago",
      p_provider_event_id: dataId,
      p_provider_event_at: providerEventAt,
      p_status: status,
      p_amount_cents: result.transaction_amount ? Math.round(result.transaction_amount * 100) : null,
    });
    applyError = rpcResult.error;
  } catch (err) {
    // Nunca logar o erro inteiro (pode conter dado do pagamento) — só a
    // classe do erro. 500 (não um 2xx) para preservar o retry do
    // Mercado Pago, igual ao caminho de `applyError` abaixo.
    console.error("webhook mercadopago: admin.rpc rejeitou inesperadamente", {
      errorClass: err instanceof Error ? err.constructor.name : typeof err,
    });
    return NextResponse.json({ error: "purchase_write_failed" }, { status: 500 });
  }

  if (applyError) {
    // Nunca logar o corpo da notificação nem dados do pagamento — só o
    // código do erro, pra diagnosticar sem expor nada sensível.
    console.error("webhook mercadopago: falha ao aplicar evento de compra", applyError.code);
    return NextResponse.json({ error: "purchase_write_failed" }, { status: 500 });
  }

  // E-mail de confirmação — só depois que apply_purchase_event já
  // confirmou e persistiu o evento, e só para 'paid' (nunca para
  // pending/refused/refunded/disputed: esses não representam uma
  // compra aprovada para confirmar). O pagamento e o acesso já estão
  // confirmados nas linhas acima, antes de chegar aqui — por isso o
  // try/catch abaixo, mesmo que `sendPurchaseConfirmationEmailIfNeeded`
  // já tenha seu próprio try/catch interno e nunca devesse rejeitar:
  // defesa em profundidade, mesmo padrão já usado acima para
  // `admin.rpc("apply_purchase_event", ...)` (Etapa 8, Parte B) — uma
  // rejeição inesperada aqui nunca pode derrubar a resposta deste
  // webhook nem reverter o que já foi confirmado.
  //
  // Proteção contra e-mail de compra sandbox (achado da revisão de
  // 2026-12-10, parecer complementar à migration 0010): nem
  // `purchases` nem `apply_purchase_event` guardam em que ambiente um
  // pagamento foi processado — sem esta checagem, uma compra feita em
  // modo de teste (`MERCADOPAGO_ENV=test`) seria tratada exatamente
  // como uma compra real pelo mecanismo de e-mail, assim que Resend e
  // Cron fossem configurados. Fora de "production", a compra NUNCA
  // aciona `sendPurchaseConfirmationEmailIfNeeded` — em vez disso, é
  // reivindicada e marcada como falha PERMANENTE pelo mesmo mecanismo
  // que a migration 0010 já usa para um erro do Resend que nenhum
  // retry resolveria, o que a torna inelegível para sempre em
  // `claim_purchase_confirmation_email` e em
  // `list_stale_purchase_confirmation_emails` (ambas exigem
  // `confirmation_email_attempts < 5`). Nunca existe um caminho de
  // fallback para o envio normal aqui: se a reivindicação ou a
  // marcação falharem, `blockSandboxPurchaseConfirmationEmail` só loga
  // e retorna — nunca cai para `sendPurchaseConfirmationEmailIfNeeded`.
  if (status === "paid") {
    if (mercadoPagoEnvironment === "production") {
      try {
        await sendPurchaseConfirmationEmailIfNeeded({
          admin,
          userId,
          provider: "mercadopago",
          providerEventId: dataId,
          payerFirstName: result.payer?.first_name,
          amountCents: result.transaction_amount ? Math.round(result.transaction_amount * 100) : null,
        });
      } catch (err) {
        console.error("webhook mercadopago: e-mail de confirmação rejeitou inesperadamente", {
          errorClass: err instanceof Error ? err.constructor.name : typeof err,
        });
      }
    } else {
      await blockSandboxPurchaseConfirmationEmail(admin, dataId);
    }
  }

  return NextResponse.json({ received: true, status });
}

/**
 * Impede permanentemente que uma compra processada em ambiente de
 * teste seja elegível para o e-mail de confirmação — nunca chama
 * `sendPurchaseConfirmationEmailIfNeeded` como alternativa, em nenhuma
 * circunstância (reivindicação falhar, marcação falhar, ou exceção
 * inesperada): esta função só reivindica e marca como falha
 * permanente, ou desiste silenciosamente (sempre logado), nunca envia
 * e-mail nenhum.
 *
 * Ordem exigida pelas próprias funções da migration 0010 (nunca
 * invertida): `mark_purchase_confirmation_email_failed` só transiciona
 * a partir de `confirmation_email_status = 'sending'` — por isso
 * reivindicar primeiro (`claim_purchase_confirmation_email`, que grava
 * 'sending') é obrigatório antes de marcar como falha.
 */
async function blockSandboxPurchaseConfirmationEmail(
  admin: PurchaseConfirmationEmailAdmin,
  providerEventId: string,
): Promise<void> {
  try {
    const claim = await admin
      .rpc("claim_purchase_confirmation_email", {
        p_provider: "mercadopago",
        p_provider_event_id: providerEventId,
      })
      .abortSignal(AbortSignal.timeout(SANDBOX_EMAIL_BLOCK_TIMEOUT_MS));
    if (claim.error) {
      console.error(
        "webhook mercadopago: falha ao reivindicar compra sandbox para bloqueio de e-mail",
        claim.error.code,
      );
      return;
    }
    if (!claim.data) {
      // Já 'sent', já esgotada (attempts >= 5), status != 'paid', ou
      // nenhuma linha para este (provider, provider_event_id) — nada
      // para bloquear, nada a fazer. Nunca um erro.
      return;
    }

    const marked = await admin
      .rpc("mark_purchase_confirmation_email_failed", {
        p_provider: "mercadopago",
        p_provider_event_id: providerEventId,
        p_permanent: true,
      })
      .abortSignal(AbortSignal.timeout(SANDBOX_EMAIL_BLOCK_TIMEOUT_MS));
    if (marked.error) {
      console.error(
        "webhook mercadopago: falha ao marcar compra sandbox como inelegível para e-mail",
        marked.error.code,
      );
    }
  } catch (err) {
    // Defesa em profundidade — nenhum caminho acima deveria lançar sem
    // já ter sido capturado, mas esta função não pode, em nenhuma
    // circunstância, propagar uma exceção para quem chamou nem abrir
    // caminho para um fallback de envio normal.
    console.error("webhook mercadopago: proteção contra e-mail de compra sandbox rejeitou inesperadamente", {
      errorClass: err instanceof Error ? err.constructor.name : typeof err,
    });
  }
}
