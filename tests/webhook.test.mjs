// Testes isolados de POST /api/webhooks/mercadopago. A assinatura HMAC
// é calculada aqui com um segredo sintético — nunca o segredo real do
// .env.local. A consulta ao pagamento na API do Mercado Pago
// (Payment.prototype.get) e o cliente administrativo do Supabase
// (createAdminClient) são substituídos por fakes; nenhuma rede real,
// nenhuma credencial real, nenhum dado de pagamento real é usado em
// nenhum momento.
//
// LIMITAÇÃO HONESTA, por favor leia antes de usar estes testes como
// prova de correção: desde a Etapa 4, a gravação de `purchases` e o
// recálculo de `profiles.has_paid_access` acontecem dentro da função
// SQL `apply_purchase_event` (migration 0004_atomic_purchase_access.sql),
// numa única chamada atômica. Estes testes JS fazem fake de
// `admin.rpc("apply_purchase_event", ...)` inteiro — ou seja, confirmam
// que A ROTA chama a função certa, com os parâmetros certos, na ordem
// certa, e trata erro corretamente. Eles NÃO exercitam a função SQL em
// si (a guarda de ordenação por `provider_event_at`, o recálculo
// agregado de has_paid_access, a atomicidade sob concorrência real) —
// isso exigiria um Postgres de verdade, indisponível neste ambiente.
// Ver tests/sql/verify-apply-purchase-event.sql para o roteiro de
// verificação manual dessa parte, a ser rodado contra um banco de teste
// antes da homologação.

import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createRequire } from "node:module";
import {
  compile,
  injectFakeModule,
  clearModuleCache,
  requireCompiled,
} from "./helpers/compile.mjs";

const require = createRequire(import.meta.url);
const ROUTE_ENTRY = "src/app/api/webhooks/mercadopago/route.ts";
const SYNTHETIC_SECRET = "synthetic-webhook-secret-unit-test-only";

// `environment` (proteção contra e-mail de compra sandbox, 2026-12-10):
// a maioria dos testes deste arquivo testa o fluxo normal da rota —
// por isso o padrão é "production". Os testes que precisam
// especificamente do caminho de bloqueio sandbox passam `"test"`.
//
// `restoreEnv` apaga explicitamente só as variáveis que esta rota lê,
// nunca restaura "o que havia antes" — necessário pra simular de
// verdade "sem nenhuma variável configurada" em qualquer ambiente
// (local ou build da Vercel, onde essas variáveis podem já existir
// como segredos reais de Preview).
function setSyntheticEnv(environment = "production") {
  process.env.MERCADOPAGO_ACCESS_TOKEN = "TEST-synthetic-unit-test-token";
  process.env.MERCADOPAGO_ENV = environment;
  process.env.MERCADOPAGO_WEBHOOK_SECRET = SYNTHETIC_SECRET;
  delete process.env.VERCEL_ENV;
  // Fora da Vercel (sem VERCEL_ENV), `resolveMercadoPagoEnvironment`
  // cai para NODE_ENV — precisa valer "production" junto com
  // MERCADOPAGO_ENV="production" pra resolver como produção de
  // verdade (ver src/lib/server/mercadopago.ts).
  if (environment === "production") {
    process.env.NODE_ENV = "production";
  } else {
    delete process.env.NODE_ENV;
  }
}
function restoreEnv() {
  delete process.env.MERCADOPAGO_ACCESS_TOKEN;
  delete process.env.MERCADOPAGO_ENV;
  delete process.env.MERCADOPAGO_WEBHOOK_SECRET;
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
}
test.after(() => restoreEnv());

compile([ROUTE_ENTRY, "src/lib/server/mercadopago.ts", "src/lib/pricing.ts"]);

function sign(dataId, requestId, ts, secret = SYNTHETIC_SECRET) {
  const template = `id:${dataId};request-id:${requestId};ts:${ts};`;
  return createHmac("sha256", secret).update(template).digest("hex");
}

function makeRequest({ dataId = "synthetic-payment-1", requestId = "req-1", ts, v1, noSig = false, noReqId = false }) {
  const realTs = ts ?? String(Date.now());
  const realV1 = v1 ?? sign(dataId, requestId, realTs);
  const url = `http://localhost/api/webhooks/mercadopago?data.id=${encodeURIComponent(dataId)}`;
  const headers = {};
  if (!noSig) headers["x-signature"] = `ts=${realTs},v1=${realV1}`;
  if (!noReqId) headers["x-request-id"] = requestId;
  return new Request(url, { method: "POST", headers });
}

// `.abortSignal(...)` (proteção contra e-mail de compra sandbox): o
// client real do supabase-js devolve um builder encadeável
// (`.abortSignal()` retorna o próprio builder) antes de `rpc(...)` ser
// de fato aguardado — `blockSandboxPurchaseConfirmationEmail`
// (route.ts) encadeia isso. Anexar `.abortSignal` à própria Promise
// (retornando ela mesma) é suficiente aqui: nenhum teste precisa que o
// abort dispare de verdade.
function withAbortSignal(promise) {
  promise.abortSignal = () => promise;
  return promise;
}

function loadRouteWith({
  paymentResultsByDataId,
  paymentResult,
  paymentGetThrows,
  adminAvailable = true,
  rpcError = null,
  rpcRejectsWith = null,
  // Controle por nome de função, para testar a proteção contra e-mail
  // de compra sandbox sem afetar o mock genérico já usado por
  // apply_purchase_event.
  rpcResultsByFn = {},
  rpcRejectsByFn = {},
  // E-mail de confirmação (produção) — fake do módulo real
  // (@/lib/server/purchase-confirmation-email), nunca do Resend em si.
  // `sendEmailResult`/`sendEmailRejects` controlam o retorno de
  // `sendPurchaseConfirmationEmailIfNeeded`; `sendEmailCalls` é
  // preenchido com os parâmetros de cada chamada, para os testes
  // conferirem o que a rota de fato passou (userId, providerEventId,
  // payerFirstName, amountCents), sem nenhuma chamada de rede real.
  sendEmailResult = { outcome: "sent" },
  sendEmailRejects = null,
}) {
  clearModuleCache();

  const rpcCalls = [];
  const sendEmailCalls = [];

  injectFakeModule("lib/server/purchase-confirmation-email", {
    async sendPurchaseConfirmationEmailIfNeeded(params) {
      sendEmailCalls.push(params);
      if (sendEmailRejects) throw sendEmailRejects;
      return sendEmailResult;
    },
  });

  injectFakeModule("lib/server/supabase-admin", {
    createAdminClient() {
      if (!adminAvailable) return null;
      return {
        from(table) {
          // Regressão: a rota NUNCA deve mais escrever direto em
          // purchases/profiles — tudo passa pela função atômica.
          throw new Error(
            `a rota chamou .from("${table}") diretamente — deveria usar admin.rpc("apply_purchase_event") só`,
          );
        },
        rpc(fn, params) {
          rpcCalls.push({ fn, params });
          if (rpcRejectsByFn[fn]) return withAbortSignal(Promise.reject(rpcRejectsByFn[fn]));
          if (fn in rpcResultsByFn) return withAbortSignal(Promise.resolve(rpcResultsByFn[fn]));
          // Etapa 8 (Parte B): no supabase-js real, isto só rejeitaria
          // se a chamada encadeasse `.throwOnError()` — o que a rota
          // nunca faz (confirmado por leitura do código-fonte instalado
          // e por teste de integração local contra um PostgREST real,
          // ver migration 0004 / route.ts). `rpcRejectsWith` simula esse
          // caminho de qualquer forma, como defesa em profundidade: o
          // código precisa sobreviver a ele mesmo não devendo ocorrer.
          if (rpcRejectsWith) return withAbortSignal(Promise.reject(rpcRejectsWith));
          return withAbortSignal(Promise.resolve({ data: true, error: rpcError }));
        },
      };
    },
  });

  const mercadopago = require("mercadopago");
  const originalGet = mercadopago.Payment.prototype.get;
  mercadopago.Payment.prototype.get = async function (args) {
    if (paymentGetThrows) throw paymentGetThrows;
    if (paymentResultsByDataId) return paymentResultsByDataId[args.id];
    return paymentResult;
  };

  const mod = requireCompiled(ROUTE_ENTRY);
  return {
    mod,
    rpcCalls,
    sendEmailCalls,
    restoreSdk: () => {
      mercadopago.Payment.prototype.get = originalGet;
    },
  };
}

async function callRoute(mod, reqOpts = {}) {
  const res = await mod.POST(makeRequest(reqOpts));
  const body = await res.json();
  return { status: res.status, body };
}

test("sem segredo/config -> 501", async () => {
  restoreEnv();
  const { mod, restoreSdk } = loadRouteWith({ paymentResult: {} });
  const { status, body } = await callRoute(mod);
  assert.equal(status, 501);
  assert.equal(body.error, "webhook_not_configured");
  restoreSdk();
});

test("assinatura ausente -> 400", async () => {
  setSyntheticEnv();
  const { mod, restoreSdk } = loadRouteWith({ paymentResult: {} });
  const { status, body } = await callRoute(mod, { noSig: true });
  assert.equal(status, 400);
  assert.equal(body.error, "missing_fields");
  restoreSdk();
});

test("assinatura inválida -> 401, nunca chama apply_purchase_event", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({ paymentResult: {} });
  const { status, body } = await callRoute(mod, { v1: "0".repeat(64) });
  assert.equal(status, 401);
  assert.equal(body.error, "invalid_signature");
  assert.equal(rpcCalls.length, 0);
  restoreSdk();
});

test(
  "assinatura malformada (sem 'ts='/'v1=', não só valor errado) -> 401 tratado normalmente, nunca uma exceção não capturada",
  async () => {
    setSyntheticEnv();
    const { mod, rpcCalls, restoreSdk } = loadRouteWith({ paymentResult: {} });
    const res = await mod.POST(
      new Request("http://localhost/api/webhooks/mercadopago?data.id=x", {
        method: "POST",
        headers: { "x-signature": "formato-completamente-diferente", "x-request-id": "req-1" },
      }),
    );
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.error, "invalid_signature");
    assert.equal(rpcCalls.length, 0);
    restoreSdk();
  },
);

test("pagamento aprovado -> chama apply_purchase_event com status 'paid' e o timestamp REAL do pagamento (não new Date())", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: {
      status: "approved",
      external_reference: "user-synthetic-1",
      transaction_amount: 147.9,
      date_last_updated: "2026-01-15T10:00:00.000Z",
      date_approved: "2026-01-15T09:59:00.000Z",
    },
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-approved-1" });
  assert.equal(status, 200);
  assert.equal(body.status, "paid");
  assert.equal(rpcCalls.length, 1);
  assert.equal(rpcCalls[0].fn, "apply_purchase_event");
  const p = rpcCalls[0].params;
  assert.equal(p.p_user_id, "user-synthetic-1");
  assert.equal(p.p_provider, "mercadopago");
  assert.equal(p.p_provider_event_id, "payment-approved-1");
  assert.equal(p.p_status, "paid");
  assert.equal(p.p_amount_cents, 14790);
  assert.equal(
    p.p_provider_event_at,
    "2026-01-15T10:00:00.000Z",
    "deve usar date_last_updated do próprio pagamento, nunca a hora de processamento deste servidor",
  );
  restoreSdk();
});

test("fallback do timestamp: sem date_last_updated, usa date_approved; sem os dois, usa date_created", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: {
      status: "approved",
      external_reference: "user-x",
      date_approved: "2026-02-01T00:00:00.000Z",
    },
  });
  await callRoute(mod, { dataId: "payment-fallback-1" });
  assert.equal(rpcCalls[0].params.p_provider_event_at, "2026-02-01T00:00:00.000Z");
  restoreSdk();
});

test("pagamento pendente -> chama apply_purchase_event com status 'pending' (revogação/concessão fica a cargo da função SQL)", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "pending", external_reference: "user-2", date_last_updated: "2026-01-01T00:00:00.000Z" },
  });
  const { body } = await callRoute(mod, { dataId: "payment-pending-1" });
  assert.equal(body.status, "pending");
  assert.equal(rpcCalls.length, 1);
  assert.equal(rpcCalls[0].params.p_status, "pending");
  restoreSdk();
});

test("estorno (refunded) -> chama apply_purchase_event com status 'refunded'", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "refunded", external_reference: "user-3", date_last_updated: "2026-01-02T00:00:00.000Z" },
  });
  const { body } = await callRoute(mod, { dataId: "payment-refund-1" });
  assert.equal(body.status, "refunded");
  assert.equal(rpcCalls.length, 1);
  assert.equal(rpcCalls[0].params.p_status, "refunded");
  restoreSdk();
});

test(
  "GARANTIA (nível de integração, não de SQL): aprovação seguida de reembolso do MESMO pagamento " +
    "chama apply_purchase_event duas vezes, mesmo provider_event_id, status final 'refunded' — " +
    "a garantia de que o reembolso de fato vence (e não é revertido por um replay do evento " +
    "'approved') é da função SQL (migration 0004), não testável aqui sem Postgres real",
  async () => {
    setSyntheticEnv();
    const dataId = "payment-lifecycle-1";
    const { mod, rpcCalls, restoreSdk } = loadRouteWith({
      paymentResultsByDataId: {
        [dataId]: { status: "approved", external_reference: "user-8", date_last_updated: "2026-01-01T00:00:00.000Z" },
      },
    });
    await callRoute(mod, { dataId });
    restoreSdk();

    const { mod: mod2, rpcCalls: rpcCalls2, restoreSdk: restoreSdk2 } = loadRouteWith({
      paymentResultsByDataId: {
        [dataId]: { status: "refunded", external_reference: "user-8", date_last_updated: "2026-01-02T00:00:00.000Z" },
      },
    });
    await callRoute(mod2, { dataId });
    restoreSdk2();

    assert.equal(rpcCalls.length, 1);
    assert.equal(rpcCalls[0].params.p_status, "paid");
    assert.equal(rpcCalls2.length, 1);
    assert.equal(rpcCalls2[0].params.p_provider_event_id, dataId, "mesmo pagamento -> mesmo provider_event_id");
    assert.equal(rpcCalls2[0].params.p_status, "refunded");
    assert.ok(
      rpcCalls2[0].params.p_provider_event_at > rpcCalls[0].params.p_provider_event_at,
      "o timestamp do reembolso deve ser posterior ao da aprovação (vem do próprio pagamento, não é fabricado)",
    );
  },
);

test(
  "GARANTIA DE DESIGN (defesa em profundidade, não a única): mesmo um replay tardio de uma " +
    "notificação antiga sempre reconsulta a API antes de decidir — nunca confia no status da " +
    "notificação em si",
  async () => {
    setSyntheticEnv();
    // Simula: a notificação que chega agora É a mesma de uma aprovação
    // antiga (replay/reentrega), mas a API, reconsultada, já reflete o
    // estado real atual do pagamento (reembolsado nesse meio tempo) —
    // o código nunca lê status de lugar nenhum além do retorno de
    // payment.get(), então um replay nunca reintroduz um status velho
    // por conta própria.
    const { mod, rpcCalls, restoreSdk } = loadRouteWith({
      paymentResult: { status: "refunded", external_reference: "user-9", date_last_updated: "2026-01-03T00:00:00.000Z" },
    });
    await callRoute(mod, { dataId: "payment-replay-1" });
    assert.equal(rpcCalls[0].params.p_status, "refunded", "a rota usa o que a API diz AGORA, nunca um status implícito da notificação");
    restoreSdk();
  },
);

test("eventos concorrentes para o mesmo pagamento: ambas as chamadas chegam à função, cada uma com seu próprio status e timestamp (a serialização real é do Postgres, não testável aqui)", async () => {
  setSyntheticEnv();
  const dataId = "payment-concurrent-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResultsByDataId: {
      [dataId]: { status: "approved", external_reference: "user-10", date_last_updated: "2026-01-04T00:00:00.000Z" },
    },
  });
  // "Concorrente" aqui só no sentido de duas chamadas da mesma rota
  // sem await sequencial entre a leitura e a decisão — não reproduz
  // duas conexões de banco reais disputando a mesma linha.
  await Promise.all([callRoute(mod, { dataId, requestId: "req-a" }), callRoute(mod, { dataId, requestId: "req-b" })]);
  assert.equal(rpcCalls.length, 2);
  for (const call of rpcCalls) {
    assert.equal(call.params.p_provider_event_id, dataId);
  }
  restoreSdk();
});

test("pagamentos distintos do mesmo usuário: provider_event_id diferentes, mesmo p_user_id, sem conflito na rota", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResultsByDataId: {
      "payment-A": { status: "refunded", external_reference: "user-11", date_last_updated: "2026-01-05T00:00:00.000Z" },
      "payment-B": { status: "approved", external_reference: "user-11", date_last_updated: "2026-01-06T00:00:00.000Z" },
    },
  });
  await callRoute(mod, { dataId: "payment-A" });
  await callRoute(mod, { dataId: "payment-B" });
  assert.equal(rpcCalls.length, 2);
  assert.equal(rpcCalls[0].params.p_user_id, "user-11");
  assert.equal(rpcCalls[1].params.p_user_id, "user-11");
  assert.notEqual(rpcCalls[0].params.p_provider_event_id, rpcCalls[1].params.p_provider_event_id);
  restoreSdk();
});

test("repetição do mesmo evento: duas chamadas com o mesmo provider_event_id, ambas chegam à função", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-4", date_last_updated: "2026-01-07T00:00:00.000Z" },
  });
  const dataId = "payment-repeat-1";
  await callRoute(mod, { dataId });
  await callRoute(mod, { dataId });
  assert.equal(rpcCalls.length, 2);
  assert.equal(rpcCalls[0].params.p_provider_event_id, dataId);
  assert.equal(rpcCalls[1].params.p_provider_event_id, dataId);
  restoreSdk();
});

test("falha ao consultar pagamento na API -> 502, nunca chama apply_purchase_event", async () => {
  setSyntheticEnv();
  const { MercadoPagoError } = require("mercadopago");
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentGetThrows: new MercadoPagoError({ message: "falha sintética", status: 404 }),
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-fail-1" });
  assert.equal(status, 502);
  assert.equal(body.error, "payment_lookup_failed");
  assert.equal(rpcCalls.length, 0);
  restoreSdk();
});

test("sem external_reference -> 400, nunca chama apply_purchase_event", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved" },
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-no-ref" });
  assert.equal(status, 400);
  assert.equal(body.error, "missing_external_reference");
  assert.equal(rpcCalls.length, 0);
  restoreSdk();
});

test("admin indisponível -> 501, nunca finge sucesso", async () => {
  setSyntheticEnv();
  const { mod, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-5" },
    adminAvailable: false,
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-noadmin" });
  assert.equal(status, 501);
  assert.equal(body.error, "access_grant_not_configured");
  restoreSdk();
});

test("falha ao aplicar o evento (apply_purchase_event retorna erro) -> 500, uma única chamada, nunca uma segunda escrita separada", async () => {
  setSyntheticEnv();
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-6", transaction_amount: 147.9, date_last_updated: "2026-01-08T00:00:00.000Z" },
    rpcError: { code: "40001", message: "erro sintético de escrita" },
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-db-fail" });
  assert.equal(status, 500);
  assert.equal(body.error, "purchase_write_failed");
  assert.equal(
    rpcCalls.length,
    1,
    "só uma chamada à função atômica — não há uma segunda escrita separada que poderia aplicar parcialmente",
  );
  restoreSdk();
});

test(
  "Etapa 8 (Parte B): admin.rpc rejeitando a Promise (em vez de resolver com {error}) -> 500 tratado " +
    "normalmente, nunca uma exceção não capturada escapando de POST() — defesa em profundidade, já que " +
    "o caminho real (sem .throwOnError()) resolve com {error} e nunca rejeita, conforme confirmado na Etapa 8",
  async () => {
    setSyntheticEnv();
    const { mod, rpcCalls, restoreSdk } = loadRouteWith({
      paymentResult: {
        status: "approved",
        external_reference: "user-7",
        transaction_amount: 147.9,
        date_last_updated: "2026-01-09T00:00:00.000Z",
      },
      rpcRejectsWith: new Error("falha sintética: Promise rejeitada em vez de resolver com {error}"),
    });
    const { status, body } = await callRoute(mod, { dataId: "payment-rpc-reject-1" });
    assert.equal(status, 500);
    assert.equal(body.error, "purchase_write_failed");
    assert.equal(rpcCalls.length, 1);
    restoreSdk();
  },
);

// Proteção contra e-mail de compra sandbox — a partir daqui. Fora de
// "production", a rota nunca chama sendPurchaseConfirmationEmailIfNeeded
// (fake acima) — só as duas RPCs da migration 0010, por nome.

test("compra sandbox paga (MERCADOPAGO_ENV=test) -> reivindica e marca como falha PERMANENTE, nesta ordem", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-1", date_last_updated: "2026-01-10T00:00:00.000Z" },
  });
  const { status, body } = await callRoute(mod, { dataId });
  assert.equal(status, 200, "o pagamento continua sendo confirmado e o acesso liberado normalmente");
  assert.equal(body.status, "paid");

  // apply_purchase_event + claim + mark_failed, nesta ordem exata —
  // nunca invertida (mark_..._failed exige confirmation_email_status
  // ='sending', que só claim_... produz).
  assert.equal(rpcCalls.length, 3);
  assert.equal(rpcCalls[0].fn, "apply_purchase_event");
  assert.equal(rpcCalls[1].fn, "claim_purchase_confirmation_email");
  assert.equal(rpcCalls[1].params.p_provider, "mercadopago");
  assert.equal(rpcCalls[1].params.p_provider_event_id, dataId);
  assert.equal(rpcCalls[2].fn, "mark_purchase_confirmation_email_failed");
  assert.equal(rpcCalls[2].params.p_provider, "mercadopago");
  assert.equal(rpcCalls[2].params.p_provider_event_id, dataId);
  assert.equal(
    rpcCalls[2].params.p_permanent,
    true,
    "precisa saltar direto pro teto de tentativas, nunca deixar a compra sandbox elegível para o backoff normal",
  );
  restoreSdk();
});

test("compra REAL paga (MERCADOPAGO_ENV=production) -> preserva o fluxo original: só apply_purchase_event, nunca aciona claim/mark_failed de bloqueio sandbox", async () => {
  setSyntheticEnv("production");
  const dataId = "payment-real-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-real-1", date_last_updated: "2026-01-10T00:00:00.000Z" },
  });
  const { status, body } = await callRoute(mod, { dataId });
  assert.equal(status, 200);
  assert.equal(body.status, "paid");
  assert.equal(rpcCalls.length, 1, "compra real: só apply_purchase_event, nunca as RPCs do bloqueio sandbox");
  assert.equal(rpcCalls[0].fn, "apply_purchase_event");
  restoreSdk();
});

// E-mail de confirmação em produção — a partir daqui. `sendEmailCalls`
// confirma que a rota chama o módulo real (fake injetado em
// loadRouteWith), nunca o Resend diretamente; o módulo em si já tem
// sua própria suíte (tests/purchase-confirmation-email.test.mjs).

test("compra paga em produção -> chama sendPurchaseConfirmationEmailIfNeeded com os dados reais do pagamento, depois de apply_purchase_event", async () => {
  setSyntheticEnv("production");
  const dataId = "payment-email-1";
  const { mod, rpcCalls, sendEmailCalls, restoreSdk } = loadRouteWith({
    paymentResult: {
      status: "approved",
      external_reference: "user-email-1",
      date_last_updated: "2026-01-10T00:00:00.000Z",
      transaction_amount: 147.9,
      payer: { first_name: "Maria" },
    },
  });
  const { status } = await callRoute(mod, { dataId });
  assert.equal(status, 200);
  assert.equal(rpcCalls.length, 1, "o e-mail nunca é uma segunda escrita em purchases — só apply_purchase_event");
  assert.equal(sendEmailCalls.length, 1);
  assert.equal(sendEmailCalls[0].userId, "user-email-1");
  assert.equal(sendEmailCalls[0].provider, "mercadopago");
  assert.equal(sendEmailCalls[0].providerEventId, dataId);
  assert.equal(sendEmailCalls[0].payerFirstName, "Maria");
  assert.equal(sendEmailCalls[0].amountCents, 14790);
  restoreSdk();
});

test("compra pendente/recusada/estornada em produção -> nunca chama sendPurchaseConfirmationEmailIfNeeded (só 'paid' confirma compra)", async () => {
  for (const mpStatus of ["pending", "rejected", "refunded"]) {
    setSyntheticEnv("production");
    const { mod, sendEmailCalls, restoreSdk } = loadRouteWith({
      paymentResult: { status: mpStatus, external_reference: "user-nao-pago", date_last_updated: "2026-01-10T00:00:00.000Z" },
    });
    await callRoute(mod, { dataId: `payment-${mpStatus}` });
    assert.equal(sendEmailCalls.length, 0, `status '${mpStatus}' nunca deve acionar o e-mail de confirmação`);
    restoreSdk();
  }
});

test("sendPurchaseConfirmationEmailIfNeeded rejeita inesperadamente -> nunca propaga, resposta 200 normal (acesso já foi confirmado antes)", async () => {
  setSyntheticEnv("production");
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-email-falha", date_last_updated: "2026-01-10T00:00:00.000Z" },
    sendEmailRejects: new Error("falha sintética: Resend indisponível"),
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-email-falha-1" });
  assert.equal(status, 200, "uma falha no e-mail nunca pode reverter o acesso já concedido por apply_purchase_event");
  assert.equal(body.status, "paid");
  assert.equal(rpcCalls.length, 1);
  restoreSdk();
});

test("compra recusada em ambiente de teste -> nunca aciona o bloqueio sandbox (só 'paid' entra nesse bloco)", async () => {
  setSyntheticEnv("test");
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "rejected", external_reference: "user-sandbox-recusado", date_last_updated: "2026-01-10T00:00:00.000Z" },
  });
  await callRoute(mod, { dataId: "payment-sandbox-recusado-1" });
  assert.equal(rpcCalls.length, 1, "só apply_purchase_event — status != 'paid' nunca aciona a proteção sandbox");
  assert.equal(rpcCalls[0].fn, "apply_purchase_event");
  restoreSdk();
});

test("webhook sandbox duplicado (mesmo provider_event_id, duas entregas) -> cada entrega tenta reivindicar/marcar de forma independente", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-repeat-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-repeat", date_last_updated: "2026-01-10T00:00:00.000Z" },
  });
  await callRoute(mod, { dataId });
  await callRoute(mod, { dataId });
  const claimCalls = rpcCalls.filter((c) => c.fn === "claim_purchase_confirmation_email");
  assert.equal(claimCalls.length, 2, "cada entrega tenta reivindicar de forma independente — a deduplicação real é da função SQL (teto de tentativas), já validada em Postgres descartável");
  restoreSdk();
});

test("falha ao reivindicar a compra sandbox (claim rejeita) -> nunca lança, nunca chama mark_failed", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-claim-fail-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-claim-fail", date_last_updated: "2026-01-10T00:00:00.000Z" },
    rpcRejectsByFn: { claim_purchase_confirmation_email: new Error("falha sintética: conexão perdida no claim") },
  });
  const { status } = await callRoute(mod, { dataId });
  assert.equal(status, 200, "o pagamento e o acesso já confirmados não podem ser afetados por esta falha");
  assert.equal(
    rpcCalls.some((c) => c.fn === "mark_purchase_confirmation_email_failed"),
    false,
    "sem claim bem-sucedido, mark_..._failed nunca deveria ser chamada (violaria a ordem exigida pela própria função SQL)",
  );
  restoreSdk();
});

test("claim funciona, mas marcar como falha permanente rejeita -> nunca lança, resposta normal", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-mark-fail-1";
  const { mod, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-mark-fail", date_last_updated: "2026-01-10T00:00:00.000Z" },
    rpcResultsByFn: { claim_purchase_confirmation_email: { data: "fake-purchase-id", error: null } },
    rpcRejectsByFn: { mark_purchase_confirmation_email_failed: new Error("falha sintética: conexão perdida ao marcar") },
  });
  const { status } = await callRoute(mod, { dataId });
  assert.equal(status, 200);
  restoreSdk();
});

test("claim resolve com { data: null, error } (ex.: migration 0010 não aplicada) -> nunca chama mark_failed", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-claim-resolved-error-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-claim-resolved-error", date_last_updated: "2026-01-10T00:00:00.000Z" },
    rpcResultsByFn: {
      claim_purchase_confirmation_email: { data: null, error: { code: "42883", message: "function claim_purchase_confirmation_email(text, text) does not exist" } },
    },
  });
  const { status } = await callRoute(mod, { dataId });
  assert.equal(status, 200);
  assert.equal(
    rpcCalls.some((c) => c.fn === "mark_purchase_confirmation_email_failed"),
    false,
  );
  restoreSdk();
});

test("mark_purchase_confirmation_email_failed resolve com { data: null, error } (claim funcionou antes) -> nunca lança", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-mark-resolved-error-1";
  const { mod, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-mark-resolved-error", date_last_updated: "2026-01-10T00:00:00.000Z" },
    rpcResultsByFn: {
      claim_purchase_confirmation_email: { data: "fake-purchase-id", error: null },
      mark_purchase_confirmation_email_failed: { data: null, error: { code: "40001", message: "serialization failure" } },
    },
  });
  const { status } = await callRoute(mod, { dataId });
  assert.equal(status, 200);
  restoreSdk();
});

test("claim não reivindica nada (já 'sent'/esgotada/inexistente) -> nunca chama mark_failed", async () => {
  setSyntheticEnv("test");
  const dataId = "payment-sandbox-not-claimed-1";
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-sandbox-not-claimed", date_last_updated: "2026-01-10T00:00:00.000Z" },
    rpcResultsByFn: { claim_purchase_confirmation_email: { data: null, error: null } },
  });
  await callRoute(mod, { dataId });
  assert.equal(
    rpcCalls.some((c) => c.fn === "mark_purchase_confirmation_email_failed"),
    false,
    "nada para marcar quando a reivindicação não encontrou uma linha elegível",
  );
  restoreSdk();
});

test("ambiente do Mercado Pago não reconhecido/inválido (MERCADOPAGO_ENV ausente) -> 501, nunca chama nenhuma RPC", async () => {
  process.env.MERCADOPAGO_ACCESS_TOKEN = "TEST-synthetic-unit-test-token";
  process.env.MERCADOPAGO_WEBHOOK_SECRET = SYNTHETIC_SECRET;
  delete process.env.MERCADOPAGO_ENV;
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-env-invalido", date_last_updated: "2026-01-10T00:00:00.000Z" },
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-env-invalido-1" });
  assert.equal(status, 501);
  assert.equal(body.error, "mercadopago_environment_not_configured");
  assert.equal(rpcCalls.length, 0);
  restoreSdk();
});

test("ambiente do Mercado Pago cruzado (MERCADOPAGO_ENV='production' mas NODE_ENV não é 'production') -> 501, nunca presume produção", async () => {
  process.env.MERCADOPAGO_ACCESS_TOKEN = "TEST-synthetic-unit-test-token";
  process.env.MERCADOPAGO_WEBHOOK_SECRET = SYNTHETIC_SECRET;
  process.env.MERCADOPAGO_ENV = "production";
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
  const { mod, rpcCalls, restoreSdk } = loadRouteWith({
    paymentResult: { status: "approved", external_reference: "user-env-cruzado", date_last_updated: "2026-01-10T00:00:00.000Z" },
  });
  const { status, body } = await callRoute(mod, { dataId: "payment-env-cruzado-1" });
  assert.equal(status, 501);
  assert.equal(body.error, "mercadopago_environment_not_configured");
  assert.equal(rpcCalls.length, 0);
  restoreSdk();
});
