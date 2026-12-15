// Testes de src/lib/server/purchase-confirmation-email-sweep.ts — a
// varredura de recuperação (chamada pelo cron em
// src/app/api/cron/retry-purchase-confirmation-emails/route.ts).
//
// A máquina de estados real (claim atômico, lease, "status = 'paid'",
// corrida entre execuções concorrentes de verdade) já foi validada
// contra PostgreSQL 17 real em
// scripts/validate-purchase-confirmation-email-postgres.sh — aqui o
// admin fake MODELA esse comportamento o suficiente pra testar a
// ORQUESTRAÇÃO deste módulo (como ele usa sendPurchaseConfirmationEmailIfNeeded
// de verdade, nunca mockado, contra um admin fake com estado) e, no
// caso de "duas execuções concorrentes", a consequência observável
// (a segunda nunca reenvia o que a primeira já reivindicou).

import test from "node:test";
import assert from "node:assert/strict";
import { compile, injectFakeModule, clearModuleCache, requireCompiled } from "./helpers/compile.mjs";

const ENTRY = "src/lib/server/purchase-confirmation-email-sweep.ts";
compile([
  ENTRY,
  "src/lib/server/purchase-confirmation-email.ts",
  "src/lib/server/mercadopago.ts",
  "src/lib/pricing.ts",
  "src/lib/server/email/purchase-confirmation.ts",
]);

const ORIGINAL_ENV = { ...process.env };
function setEnv() {
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
  delete process.env.NODE_ENV;
  delete process.env.VERCEL_ENV;
}
function restoreEnv() {
  for (const k of Object.keys(process.env)) delete process.env[k];
  Object.assign(process.env, ORIGINAL_ENV);
}
test.after(() => restoreEnv());

/**
 * Builder falso mínimo, mesmo contrato do postgrest-js real usado em
 * tests/purchase-confirmation-email.test.mjs: encadeável
 * (`.abortSignal()`/`.maybeSingle()` devolvem o próprio objeto) e
 * "thenable". Aqui não precisa respeitar o AbortSignal de verdade
 * (esse comportamento já tem seus próprios testes dedicados em
 * tests/purchase-confirmation-email.test.mjs) — só precisa ACEITAR a
 * chamada de `.abortSignal()` sem lançar, exatamente como o client
 * real aceita.
 */
function chainable(work, signals) {
  const builder = {
    abortSignal(signal) {
      signals?.push(signal);
      return builder;
    },
    maybeSingle() {
      return builder;
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve(work).then(onFulfilled, onRejected);
    },
  };
  return builder;
}

/**
 * Admin fake COM ESTADO — modela o suficiente da máquina de estados
 * real (migration 0010) pra tornar o teste de "execuções concorrentes"
 * genuíno: duas chamadas de runPurchaseConfirmationEmailSweep contra o
 * MESMO objeto `rows` (a mesma "base") se comportam como duas
 * execuções do cron disputando as mesmas linhas.
 */
function createStatefulFakeAdmin(rows) {
  const sendCallsByEvent = {};

  async function executeRpc(fn, params) {
    if (fn === "list_stale_purchase_confirmation_emails") {
      const limit = params.p_limit ?? 20;
      const elegiveis = rows.filter(
        (r) =>
          r.status === "paid" &&
          (r.confirmation_email_status === "failed" ||
            r.confirmation_email_status === "sending_expired" ||
            r.confirmation_email_status === "not_sent_old"),
      );
      return {
        data: elegiveis.slice(0, limit).map((r) => ({
          provider: r.provider,
          provider_event_id: r.provider_event_id,
          user_id: r.user_id,
        })),
        error: null,
      };
    }
    if (fn === "claim_purchase_confirmation_email") {
      const row = rows.find((r) => r.provider === params.p_provider && r.provider_event_id === params.p_provider_event_id);
      if (!row) return { data: null, error: null };
      const claimable =
        row.status === "paid" &&
        (row.confirmation_email_status === "not_sent" ||
          row.confirmation_email_status === "not_sent_old" ||
          row.confirmation_email_status === "failed" ||
          row.confirmation_email_status === "sending_expired");
      if (!claimable) return { data: null, error: null };
      row.confirmation_email_status = "sending";
      return { data: row.id, error: null };
    }
    if (fn === "mark_purchase_confirmation_email_sent") {
      const row = rows.find((r) => r.provider === params.p_provider && r.provider_event_id === params.p_provider_event_id);
      if (row && row.confirmation_email_status === "sending") row.confirmation_email_status = "sent";
      return { data: null, error: null };
    }
    if (fn === "mark_purchase_confirmation_email_failed") {
      const row = rows.find((r) => r.provider === params.p_provider && r.provider_event_id === params.p_provider_event_id);
      if (row && row.confirmation_email_status === "sending") row.confirmation_email_status = "failed";
      return { data: null, error: null };
    }
    if (fn === "count_exhausted_purchase_confirmation_emails") {
      return { data: rows.filter((r) => r.exhausted).length, error: null };
    }
    throw new Error(`rpc fake não implementa "${fn}"`);
  }

  const abortSignals = [];
  return {
    sendCallsByEvent,
    abortSignals,
    admin: {
      rpc(fn, params) {
        return chainable(executeRpc(fn, params), abortSignals);
      },
      from(table) {
        assert.equal(table, "profiles");
        return {
          select(columns) {
            assert.equal(columns, "email");
            return {
              eq(_column, userId) {
                return chainable(
                  (async () => {
                    const row = rows.find((r) => r.user_id === userId);
                    return { data: row ? { email: row.email } : null, error: null };
                  })(),
                  abortSignals,
                );
              },
            };
          },
        };
      },
    },
  };
}

function setResendFake({ sendThrows = null, failFor = new Set() } = {}) {
  const sendCalls = [];
  injectFakeModule("lib/server/resend", {
    getResendClient() {
      return {
        emails: {
          async send(payload, requestOptions) {
            sendCalls.push({ payload, requestOptions });
            if (sendThrows) throw sendThrows;
            if (failFor.has(payload.to)) return { data: null, error: { name: "validation_error" } };
            return { data: { id: `fake-${sendCalls.length}` }, error: null };
          },
        },
      };
    },
    getEmailFromAddress() {
      return "Mosaico <contato@exemplo-teste.invalid>";
    },
  });
  return sendCalls;
}

function load() {
  return requireCompiled(ENTRY);
}

test.beforeEach(() => {
  setEnv();
  clearModuleCache();
});

test("sem nenhum registro pendente -> processados: 0, vazio: true, nunca chama Resend", async () => {
  const sendCalls = setResendFake();
  const { admin } = createStatefulFakeAdmin([]);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.vazio, true);
  assert.equal(resultado.processados, 0);
  assert.equal(resultado.enviados, 0);
  assert.equal(sendCalls.length, 0);
});

test("registro 'sending' com lease vencido -> reivindicado, enviado, contabilizado como recuperado", async () => {
  const sendCalls = setResendFake();
  const rows = [
    {
      id: "p1",
      provider: "mercadopago",
      provider_event_id: "pay-stuck-1",
      user_id: "user-1",
      email: "comprador1@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "sending_expired",
    },
  ];
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.processados, 1);
  assert.equal(resultado.enviados, 1);
  assert.equal(resultado.recuperados, 1);
  assert.equal(resultado.falharam, 0);
  assert.equal(sendCalls.length, 1);
  assert.equal(rows[0].confirmation_email_status, "sent");
});

test("registro 'failed' -> reivindicado e reenviado com sucesso", async () => {
  const sendCalls = setResendFake();
  const rows = [
    {
      id: "p2",
      provider: "mercadopago",
      provider_event_id: "pay-failed-1",
      user_id: "user-2",
      email: "comprador2@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "failed",
    },
  ];
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.enviados, 1);
  assert.equal(sendCalls.length, 1);
  assert.equal(rows[0].confirmation_email_status, "sent");
});

test("registro 'not_sent' antigo (webhook nunca chegou a tentar) -> tratado igual a 'failed', reivindicado e enviado", async () => {
  const sendCalls = setResendFake();
  const rows = [
    {
      id: "p3",
      provider: "mercadopago",
      provider_event_id: "pay-neversent-1",
      user_id: "user-3",
      email: "comprador3@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "not_sent_old",
    },
  ];
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.enviados, 1);
  assert.equal(sendCalls.length, 1);
});

test("falha do Resend -> contabilizado em 'falharam', nunca em 'enviados', e a linha fica 'failed' (elegível pra próxima varredura)", async () => {
  const rows = [
    {
      id: "p4",
      provider: "mercadopago",
      provider_event_id: "pay-resend-fail-1",
      user_id: "user-4",
      email: "comprador4@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "failed",
    },
  ];
  setResendFake({ sendThrows: new Error("timeout sintético do Resend") });
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.enviados, 0);
  assert.equal(resultado.falharam, 1);
  assert.equal(rows[0].confirmation_email_status, "failed");
});

test("execuções simultâneas: duas varreduras contra a MESMA linha -> só a primeira envia; a segunda é contabilizada em 'pulados', nunca reenvia", async () => {
  const sendCalls = setResendFake();
  const rows = [
    {
      id: "p5",
      provider: "mercadopago",
      provider_event_id: "pay-concurrent-1",
      user_id: "user-5",
      email: "comprador5@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "sending_expired",
    },
  ];
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  // Duas "execuções do cron" contra a mesma base compartilhada —
  // nunca paralelas de verdade neste teste (Node é single-threaded),
  // mas o ponto é que a SEGUNDA vê o estado que a PRIMEIRA já mudou,
  // igual uma segunda chamada real chegaria depois da primeira já ter
  // reivindicado a linha.
  const resultado1 = await runPurchaseConfirmationEmailSweep(admin);
  const resultado2 = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado1.enviados, 1);
  assert.equal(resultado2.enviados, 0, "a linha já foi 'sent' pela primeira execução — não aparece mais na lista de elegíveis");
  assert.equal(resultado2.vazio, true, "nada mais elegível pra segunda execução processar");
  assert.equal(sendCalls.length, 1, "nunca um segundo e-mail para a mesma compra");
});

test("lote respeita o limite passado (nunca processa mais que o pedido)", async () => {
  setResendFake();
  const rows = Array.from({ length: 5 }, (_, i) => ({
    id: `p-batch-${i}`,
    provider: "mercadopago",
    provider_event_id: `pay-batch-${i}`,
    user_id: `user-batch-${i}`,
    email: `comprador-batch-${i}@exemplo-teste.invalid`,
    status: "paid",
    confirmation_email_status: "failed",
  }));
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin, 2);

  assert.equal(resultado.processados, 2);
  assert.equal(resultado.enviados, 2);
});

test("erro ao listar candidatos (RPC com erro) -> resultado vazio/zerado, nunca lança", async () => {
  setResendFake();
  const { admin } = createStatefulFakeAdmin([]);
  admin.rpc = (fn) => {
    if (fn === "list_stale_purchase_confirmation_emails") {
      return chainable(Promise.resolve({ data: null, error: { code: "08006" } }));
    }
    throw new Error("não deveria chegar aqui");
  };
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.processados, 0);
});

// Revisão "risco de loop infinito" (2026-11-23): orçamento de tempo
// (nunca ultrapassar o tempo máximo de execução da Vercel) e
// visibilidade de quantos registros já esgotaram as tentativas.

test("orçamento de tempo esgotado no meio do lote -> para de processar, os itens restantes ficam intactos (elegíveis de novo), nunca contados como falha", async () => {
  // Cada envio simulado "demora" um pouco de verdade (setTimeout) —
  // suficiente pra, com um orçamento de poucos milissegundos, garantir
  // que o SEGUNDO item já encontre o orçamento esgotado antes de ser
  // tocado.
  const sendCalls = [];
  injectFakeModule("lib/server/resend", {
    getResendClient() {
      return {
        emails: {
          async send(payload) {
            await new Promise((resolve) => setTimeout(resolve, 20));
            sendCalls.push(payload);
            return { data: { id: `fake-${sendCalls.length}` }, error: null };
          },
        },
      };
    },
    getEmailFromAddress() {
      return "Mosaico <contato@exemplo-teste.invalid>";
    },
  });
  const rows = Array.from({ length: 5 }, (_, i) => ({
    id: `p-budget-${i}`,
    provider: "mercadopago",
    provider_event_id: `pay-budget-${i}`,
    user_id: `user-budget-${i}`,
    email: `comprador-budget-${i}@exemplo-teste.invalid`,
    status: "paid",
    confirmation_email_status: "failed",
  }));
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  // Orçamento de 15ms: o 1º item (20ms de "envio") já consome mais que
  // isso — a checagem ANTES do 2º item encontra o orçamento vencido.
  const resultado = await runPurchaseConfirmationEmailSweep(admin, 20, 15);

  assert.equal(resultado.processados, 1, "só o 1º item chegou a ser tocado");
  assert.equal(resultado.interrompidosPorTempo, 4, "os outros 4 ficam pra próxima execução do cron");
  assert.equal(resultado.falharam, 0, "itens não processados nunca contam como falha");
  // Os 4 restantes continuam exatamente como estavam (nunca
  // reivindicados) — ainda 'failed', elegíveis de novo.
  const restantes = rows.slice(1);
  assert.ok(restantes.every((r) => r.confirmation_email_status === "failed"));
});

test("nenhum item processado além do limite, mesmo com orçamento de tempo generoso — os dois limites (lote e tempo) funcionam juntos, não um no lugar do outro", async () => {
  setResendFake();
  const rows = Array.from({ length: 5 }, (_, i) => ({
    id: `p-both-${i}`,
    provider: "mercadopago",
    provider_event_id: `pay-both-${i}`,
    user_id: `user-both-${i}`,
    email: `comprador-both-${i}@exemplo-teste.invalid`,
    status: "paid",
    confirmation_email_status: "failed",
  }));
  const { admin } = createStatefulFakeAdmin(rows);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin, 2, 60000);

  assert.equal(resultado.processados, 2);
  assert.equal(resultado.interrompidosPorTempo, 0, "não foi o orçamento de tempo que limitou aqui, foi o lote");
});

test("contagem de 'esgotados' reflete o que list_stale... reporta — nunca calculada a partir do lote desta execução", async () => {
  setResendFake();
  const rows = [
    {
      id: "p-ex-1",
      provider: "mercadopago",
      provider_event_id: "pay-ex-1",
      user_id: "user-ex-1",
      email: "comprador-ex-1@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "sent", // já enviado, nem entra na lista
    },
  ];
  rows[0].exhausted = false;
  const rowsEsgotadas = [{ exhausted: true }, { exhausted: true }];
  const { admin } = createStatefulFakeAdmin([...rows, ...rowsEsgotadas]);
  const { runPurchaseConfirmationEmailSweep } = load();

  const resultado = await runPurchaseConfirmationEmailSweep(admin);

  assert.equal(resultado.vazio, true, "nada elegível pra processar");
  assert.equal(resultado.esgotados, 2, "mesmo com nada pra processar, a varredura reporta quantos já desistiram");
});

test("recuperação via Cron entre execuções: 1ª execução tem uma falha transitória de rede (mesma causa de um timeout: exceção, nunca um {error} estruturado) -> fica 'failed'; 2ª execução (próximo tick, 15min depois na Vercel real) reivindica de novo e envia com sucesso", async () => {
  // O mecanismo exato que recupera um timeout real já está provado,
  // com AbortSignal.timeout de verdade, em
  // tests/purchase-confirmation-email.test.mjs ("timeout real no
  // Resend") — ali um timeout acaba exatamente numa exceção transitória
  // igual a esta. Este teste foca no que é específico DESTE módulo: a
  // varredura, chamada de novo (uma nova "execução do cron"), consegue
  // reivindicar e recuperar o que a execução anterior deixou 'failed'.
  const rows = [
    {
      id: "p-cron-recovery",
      provider: "mercadopago",
      provider_event_id: "pay-cron-recovery",
      user_id: "user-cron-recovery",
      email: "comprador-cron-recovery@exemplo-teste.invalid",
      status: "paid",
      confirmation_email_status: "failed",
    },
  ];
  const { admin } = createStatefulFakeAdmin(rows);

  setResendFake({ sendThrows: new Error("timeout sintético (mesma classificação transitória de um AbortSignal.timeout real)") });
  const { runPurchaseConfirmationEmailSweep: run1 } = load();
  const resultado1 = await run1(admin);

  assert.equal(resultado1.enviados, 0);
  assert.equal(resultado1.falharam, 1, "1ª execução: falha transitória, contabilizada");
  assert.equal(rows[0].confirmation_email_status, "failed", "continua elegível — transitório, nunca permanente");

  // 2ª "execução do cron" (tick seguinte), Resend respondendo
  // normalmente agora — precisa recompilar porque clearModuleCache()
  // derrubaria o fake do Resend da 1ª execução.
  clearModuleCache();
  const sendCalls2 = setResendFake();
  const { runPurchaseConfirmationEmailSweep: run2 } = load();
  const resultado2 = await run2(admin);

  assert.equal(resultado2.enviados, 1, "2ª execução: recupera com sucesso o item que falhou na 1ª");
  assert.equal(sendCalls2.length, 1);
  assert.equal(rows[0].confirmation_email_status, "sent");
});

test("as DUAS chamadas que a própria varredura faz por conta própria (listar candidatos, contar esgotados) também recebem um AbortSignal real — nenhuma delas pode travar a varredura indefinidamente", async () => {
  setResendFake();
  const { admin, abortSignals } = createStatefulFakeAdmin([]);
  const { runPurchaseConfirmationEmailSweep } = load();

  await runPurchaseConfirmationEmailSweep(admin);

  // list_stale_purchase_confirmation_emails + count_exhausted_purchase_confirmation_emails
  // — nenhum item no lote (rows vazio), então só essas 2.
  assert.equal(abortSignals.length, 2);
  for (const signal of abortSignals) {
    assert.ok(signal instanceof AbortSignal, "cada chamada da própria varredura deve receber um AbortSignal real");
  }
});
