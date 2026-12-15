// Testes de src/lib/server/purchase-confirmation-email.ts — o
// orquestrador do e-mail de confirmação de compra (Resend).
//
// Mocka TUDO que faria I/O real: o client administrativo do Supabase
// (admin.rpc/.from(), fake em memória — nunca um Postgres de verdade
// aqui) e o módulo @/lib/server/resend (nunca o SDK real do Resend,
// nunca uma chamada de rede). A máquina de estados em si
// (claim_purchase_confirmation_email/mark_*, migration 0010) já foi
// validada contra PostgreSQL 17 real, fora deste arquivo — aqui o fake
// de `admin.rpc` só confirma que ESTE módulo chama essas funções com
// os parâmetros certos, na ordem certa, e nunca lança.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, injectFakeModule, clearModuleCache, requireCompiled } from "./helpers/compile.mjs";

const ENTRY = "src/lib/server/purchase-confirmation-email.ts";
compile([
  ENTRY,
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
 * Builder falso mínimo que imita o formato real do postgrest-js só no
 * que importa aqui: encadeável (`.abortSignal(signal)` devolve o
 * próprio objeto, igual ao SDK real) e "thenable" (pode ser `await`ado
 * depois de encadeado). Grava o último `AbortSignal` recebido em
 * `signals` (array compartilhado) — é o que prova que o código de
 * produção está passando um timeout real, não só que a chamada
 * "funciona" independente disso.
 */
function awaitableBuilder(resultPromise, signals) {
  return {
    abortSignal(signal) {
      signals.push(signal);
      return this;
    },
    // Mesma forma do postgrest-js real: `.maybeSingle()` só marca a
    // intenção e devolve o próprio builder (ainda encadeável/thenable)
    // — nunca um objeto novo. Sem isto, `.eq(...).abortSignal(...).maybeSingle()`
    // (ordem real usada em purchase-confirmation-email.ts) lançaria
    // "maybeSingle is not a function", capturado pelo try/catch mais
    // externo da função — mascarando o teste como "Resend nunca
    // chamado" em vez do erro real.
    maybeSingle() {
      return this;
    },
    then(onFulfilled, onRejected) {
      return resultPromise.then(onFulfilled, onRejected);
    },
  };
}

/** Fake do client administrativo — `rpc` grava cada chamada (nome +
 * parâmetros) numa lista inspecionável; `from("profiles")` devolve o
 * perfil configurado por teste. Nunca implementa nenhum outro método —
 * se o código de produção chamar algo além disso, o teste quebra com
 * um erro claro (TypeError), nunca silenciosamente. */
function fakeAdmin({ rpcResults = {}, rpcThrows = {}, profile, profileError = null } = {}) {
  const rpcCalls = [];
  const abortSignals = [];
  return {
    rpcCalls,
    abortSignals,
    admin: {
      rpc(fn, params) {
        rpcCalls.push({ fn, params });
        const resultado = (async () => {
          if (rpcThrows[fn]) throw rpcThrows[fn];
          if (fn in rpcResults) return rpcResults[fn];
          return { data: null, error: null };
        })();
        return awaitableBuilder(resultado, abortSignals);
      },
      from(table) {
        assert.equal(table, "profiles", "este módulo só deveria ler a tabela 'profiles'");
        return {
          select(columns) {
            assert.equal(columns, "email");
            return {
              eq(column) {
                assert.equal(column, "id");
                return awaitableBuilder(
                  Promise.resolve({ data: profile ?? null, error: profileError }),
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

/** Fake do módulo @/lib/server/resend — nunca o SDK real.
 *
 * IMPORTANTE sobre ordem: `clearModuleCache()` apaga TODO o cache sob
 * CACHE_DIR, inclusive qualquer fake já injetado — por isso precisa
 * rodar ANTES de injectFakeModule, nunca depois (ver `load()` abaixo,
 * que nunca limpa o cache por conta própria; cada teste limpa uma vez,
 * no início, antes de qualquer injectFakeModule). */
function setResendFake({ configured = true, sendResult = { data: { id: "email-fake-1" }, error: null }, sendThrows = null } = {}) {
  const sendCalls = [];
  injectFakeModule("lib/server/resend", {
    getResendClient() {
      if (!configured) return null;
      return {
        emails: {
          async send(payload, requestOptions) {
            sendCalls.push({ payload, requestOptions });
            if (sendThrows) throw sendThrows;
            return sendResult;
          },
        },
      };
    },
    getEmailFromAddress() {
      return configured ? "Mosaico <contato@exemplo-teste.invalid>" : null;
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

test("caminho feliz: reivindica, acha e-mail válido, Resend configurado e envia -> marca como 'sent'", async () => {
  const sendCalls = setResendFake();
  const { admin, rpcCalls, abortSignals } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "purchase-id-1", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({
    admin,
    userId: "user-1",
    provider: "mercadopago",
    providerEventId: "pay-1",
    payerFirstName: "Marina",
  });

  assert.equal(sendCalls.length, 1, "deve chamar resend.emails.send exatamente uma vez");
  assert.equal(sendCalls[0].payload.to, "comprador@exemplo-teste.invalid");
  assert.match(sendCalls[0].payload.html, /Marina/);
  assert.equal(
    sendCalls[0].requestOptions?.idempotencyKey,
    "confirmation-email:mercadopago:pay-1",
    "chave de idempotência determinística, derivada só de provider+provider_event_id",
  );

  assert.equal(rpcCalls[0].fn, "claim_purchase_confirmation_email");
  assert.deepEqual(rpcCalls[0].params, { p_provider: "mercadopago", p_provider_event_id: "pay-1" });
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_sent");
  assert.deepEqual(rpcCalls.at(-1).params, { p_provider: "mercadopago", p_provider_event_id: "pay-1" });

  // Verificação final do timeout (2026-11-23): confirma que um
  // AbortSignal real (nunca `undefined`, nunca um valor qualquer) é
  // passado em TODAS as chamadas externas desta execução — claim,
  // leitura de perfil, mark_sent — e que o Resend recebe o seu próprio
  // via `requestOptions.signal`. Sem isso, nada impede uma conexão
  // presa de travar a chamada indefinidamente.
  assert.equal(abortSignals.length, 3, "claim + leitura de perfil + mark_sent, cada uma com seu próprio AbortSignal");
  for (const signal of abortSignals) {
    assert.ok(signal instanceof AbortSignal, "cada chamada ao Postgres deve receber um AbortSignal real");
  }
  assert.ok(
    sendCalls[0].requestOptions?.signal instanceof AbortSignal,
    "a chamada ao Resend também deve receber um AbortSignal real",
  );
});

test("claim não reivindicado (já enviado/em andamento por outra chamada) -> nunca consulta perfil nem chama Resend", async () => {
  const sendCalls = setResendFake();
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: null, error: null } },
  });
  // from("profiles") nunca deveria ser chamado aqui — faz o fake
  // lançar se for (ver fakeAdmin: assert.equal de "profiles" não
  // impede uma chamada indevida a outra tabela, então reforça aqui
  // com um espião próprio).
  let fromCalled = false;
  admin.from = () => {
    fromCalled = true;
    throw new Error("não deveria consultar perfil sem ter reivindicado o claim antes");
  };
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({
    admin,
    userId: "user-2",
    provider: "mercadopago",
    providerEventId: "pay-2",
  });

  assert.equal(sendCalls.length, 0);
  assert.equal(fromCalled, false);
  assert.equal(rpcCalls.length, 1, "nunca chama mark_sent/mark_failed sem ter reivindicado");
});

test("claim retorna erro -> registra e retorna, nunca consulta perfil nem chama Resend", async () => {
  const sendCalls = setResendFake();
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: null, error: { code: "40001" } } },
  });
  admin.from = () => {
    throw new Error("não deveria chegar aqui");
  };
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-3", provider: "mercadopago", providerEventId: "pay-3" });

  assert.equal(sendCalls.length, 0);
  assert.equal(rpcCalls.length, 1);
});

test("perfil sem e-mail válido (null) -> marca como 'failed', nunca chama Resend", async () => {
  const sendCalls = setResendFake();
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-x", error: null } },
    profile: { email: null },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-4", provider: "mercadopago", providerEventId: "pay-4" });

  assert.equal(sendCalls.length, 0, "usuário sem e-mail válido -> tratamento seguro, nunca tenta enviar");
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
  assert.equal(
    rpcCalls.at(-1).params.p_permanent,
    true,
    "e-mail inválido é PERMANENTE — profiles.email não tem fluxo de edição, nenhum retry corrige isso (risco de loop infinito, revisão 2026-11-23)",
  );
});

test("e-mail do perfil malformado (sem '@') -> tratado como inválido, marca 'failed'", async () => {
  const sendCalls = setResendFake();
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-y", error: null } },
    profile: { email: "não-é-um-email" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-5", provider: "mercadopago", providerEventId: "pay-5" });

  assert.equal(sendCalls.length, 0);
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
  assert.equal(rpcCalls.at(-1).params.p_permanent, true, "e-mail malformado também é PERMANENTE");
});

test("falha ao consultar o perfil (erro do Postgres) -> marca 'failed', nunca chama Resend", async () => {
  const sendCalls = setResendFake();
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-z", error: null } },
    profileError: { code: "08006" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-6", provider: "mercadopago", providerEventId: "pay-6" });

  assert.equal(sendCalls.length, 0);
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
  assert.equal(rpcCalls.at(-1).params.p_permanent, false, "erro de leitura do Postgres é TRANSITÓRIO — vale tentar de novo");
});

test("Resend não configurado (sem RESEND_API_KEY/EMAIL_FROM) -> marca 'failed' de forma explícita (TRANSITÓRIO — nunca permanente, para não travar pra sempre uma compra feita antes da configuração existir), nunca lança", async () => {
  setResendFake({ configured: false });
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-w", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await assert.doesNotReject(
    sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-7", provider: "mercadopago", providerEventId: "pay-7" }),
  );
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
  assert.equal(rpcCalls.at(-1).params.p_permanent, false);
});

test("Resend lança (falha de rede) -> capturado, marca 'failed' (TRANSITÓRIO — exceção de rede/transporte, nunca permanente), nunca propaga a exceção", async () => {
  const sendCalls = setResendFake({ sendThrows: new Error("falha sintética de rede") });
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-v", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await assert.doesNotReject(
    sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-8", provider: "mercadopago", providerEventId: "pay-8" }),
  );
  assert.equal(sendCalls.length, 1, "tentou enviar");
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
  assert.equal(rpcCalls.at(-1).params.p_permanent, false);
});

test("Resend responde com {error} PERMANENTE (ex.: 'validation_error', 'invalid_from_address') -> marca 'failed' com p_permanent: true, nunca gasta o orçamento de retries", async () => {
  for (const nomePermanente of ["validation_error", "invalid_from_address", "invalid_api_key", "missing_required_field"]) {
    clearModuleCache();
    const sendCalls = setResendFake({ sendResult: { data: null, error: { name: nomePermanente } } });
    const { admin, rpcCalls } = fakeAdmin({
      rpcResults: { claim_purchase_confirmation_email: { data: "id-u", error: null } },
      profile: { email: "comprador@exemplo-teste.invalid" },
    });
    const { sendPurchaseConfirmationEmailIfNeeded } = load();

    await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-9", provider: "mercadopago", providerEventId: `pay-permanent-${nomePermanente}` });

    assert.equal(sendCalls.length, 1);
    assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
    assert.equal(rpcCalls.at(-1).params.p_permanent, true, `"${nomePermanente}" deveria ser classificado como permanente`);
  }
});

test("Resend responde com {error} TRANSITÓRIO (ex.: 'rate_limit_exceeded', 'internal_server_error') -> marca 'failed' com p_permanent: false, continua elegível pro backoff normal", async () => {
  for (const nomeTransitorio of ["rate_limit_exceeded", "internal_server_error", "application_error", "concurrent_idempotent_requests"]) {
    clearModuleCache();
    const sendCalls = setResendFake({ sendResult: { data: null, error: { name: nomeTransitorio } } });
    const { admin, rpcCalls } = fakeAdmin({
      rpcResults: { claim_purchase_confirmation_email: { data: "id-u", error: null } },
      profile: { email: "comprador@exemplo-teste.invalid" },
    });
    const { sendPurchaseConfirmationEmailIfNeeded } = load();

    await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-9", provider: "mercadopago", providerEventId: `pay-transient-${nomeTransitorio}` });

    assert.equal(sendCalls.length, 1);
    assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
    assert.equal(rpcCalls.at(-1).params.p_permanent, false, `"${nomeTransitorio}" deveria ser classificado como transitório`);
  }
});

test("código de erro do Resend desconhecido (ainda não visto) -> classificado como TRANSITÓRIO por padrão, nunca desiste precocemente de um caso potencialmente recuperável", async () => {
  const sendCalls = setResendFake({ sendResult: { data: null, error: { name: "um_codigo_que_nao_existe_ainda" } } });
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-u", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-9", provider: "mercadopago", providerEventId: "pay-unknown-code" });

  assert.equal(sendCalls.length, 1);
  assert.equal(rpcCalls.at(-1).params.p_permanent, false);
});

test("mark_sent falha silenciosamente (erro do RPC) -> registrado, mas a função não lança", async () => {
  setResendFake();
  const { admin } = fakeAdmin({
    rpcResults: {
      claim_purchase_confirmation_email: { data: "id-t", error: null },
      mark_purchase_confirmation_email_sent: { data: null, error: { code: "08006" } },
    },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await assert.doesNotReject(
    sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-10", provider: "mercadopago", providerEventId: "pay-10" }),
  );
});

test("defesa em profundidade: admin.rpc rejeitando de forma inesperada no meio do fluxo nunca escapa da função", async () => {
  setResendFake();
  const { admin } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-s", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  admin.rpc = async (fn) => {
    if (fn === "claim_purchase_confirmation_email") return { data: "id-s", error: null };
    throw new Error("falha sintética inesperada no rpc");
  };
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await assert.doesNotReject(
    sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-11", provider: "mercadopago", providerEventId: "pay-11" }),
  );
});

// Revisão de segurança (2026-11-23) — recuperação de um 'sending' preso
// (migration 0010 corrigida com lease de 5 minutos) e a chamada ao
// Resend com idempotencyKey. A máquina de estados do lease em si
// (reclaim negado dentro do lease, aceito depois de vencido, nunca
// depois de 'sent', corrida real entre 20 reivindicações concorrentes)
// é validada contra Postgres de verdade em
// scripts/validate-purchase-confirmation-email-postgres.sh — os testes
// abaixo cobrem só o que é responsabilidade DESTE módulo: usar sempre a
// MESMA idempotencyKey, em qualquer tentativa, pro Resend poder
// deduplicar um reenvio causado por essa recuperação.

test("recuperação de 'sending' preso (claim reivindicado de novo pelo lease vencido) -> a função trata exatamente como um claim normal, envia e marca 'sent'", async () => {
  // Do ponto de vista deste módulo, uma reivindicação por lease vencido
  // (migration 0010) é indistinguível de uma primeira reivindicação —
  // ambas chegam aqui como `{ data: <id>, error: null }`. Este teste
  // existe pra deixar essa equivalência explícita, não só implícita.
  const sendCalls = setResendFake();
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "purchase-id-recovered", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  await sendPurchaseConfirmationEmailIfNeeded({
    admin,
    userId: "user-recovered",
    provider: "mercadopago",
    providerEventId: "pay-recovered",
  });

  assert.equal(sendCalls.length, 1);
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_sent");
});

test("idempotencyKey é DETERMINÍSTICA: a mesma (provider, providerEventId) produz a mesma chave em tentativas diferentes — é o que torna um reenvio por lease vencido seguro contra duplicidade no Resend", async () => {
  // 1ª tentativa: Resend lança (timeout sintético) -> marca 'failed'.
  const sendCallsAttempt1 = setResendFake({ sendThrows: new Error("timeout sintético") });
  const { admin: admin1 } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-retry", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded: send1 } = load();
  await send1({ admin: admin1, userId: "user-retry", provider: "mercadopago", providerEventId: "pay-retry-1" });
  const chave1 = sendCallsAttempt1[0].requestOptions?.idempotencyKey;
  assert.ok(chave1, "a 1ª tentativa deve ter enviado com uma idempotencyKey");

  // 2ª tentativa, para O MESMO (provider, providerEventId) — simula a
  // SQL function tendo reivindicado de novo (lease vencido ou reenvio
  // controlado depois de 'failed'); precisa recompilar o módulo porque
  // clearModuleCache() derrubaria o fake do Resend da 1ª tentativa.
  clearModuleCache();
  const sendCallsAttempt2 = setResendFake();
  const { admin: admin2 } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-retry", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded: send2 } = load();
  await send2({ admin: admin2, userId: "user-retry", provider: "mercadopago", providerEventId: "pay-retry-1" });
  const chave2 = sendCallsAttempt2[0].requestOptions?.idempotencyKey;

  assert.equal(chave2, chave1, "a chave deve ser IDÊNTICA entre tentativas — nunca aleatória por chamada");
});

test("idempotencyKey varia entre eventos DIFERENTES (nunca a mesma chave pra duas compras distintas)", async () => {
  const sendCalls = setResendFake();
  const { admin } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "id-a", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();
  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-a", provider: "mercadopago", providerEventId: "pay-a" });
  await sendPurchaseConfirmationEmailIfNeeded({ admin, userId: "user-b", provider: "mercadopago", providerEventId: "pay-b" });

  assert.equal(sendCalls.length, 2);
  assert.notEqual(sendCalls[0].requestOptions?.idempotencyKey, sendCalls[1].requestOptions?.idempotencyKey);
});

// Verificação final do timeout (2026-11-23) — o orçamento de 8s da
// varredura (purchase-confirmation-email-sweep.ts) só é checado ENTRE
// itens; sem um timeout real em CADA chamada externa, uma única
// chamada presa travaria indefinidamente DENTRO de um item. Os testes
// abaixo usam `externalCallTimeoutMs` (parâmetro só de teste — produção
// nunca passa isto, usa sempre o padrão de 5s) com um valor de poucos
// milissegundos, e uma chamada fake que demora de verdade (setTimeout)
// mais que isso — provando que o `AbortSignal.timeout()` REAL (nunca
// simulado) interrompe a espera, correndo contra o trabalho "lento" de
// verdade, exatamente como o fetch faria contra uma conexão presa.

/**
 * Builder falso que RESPEITA o AbortSignal recebido — quando o sinal
 * dispara antes do trabalho simulado terminar, a Promise RESOLVE com
 * `{ data: null, error: {...} }`, nunca rejeita. Confirmado por
 * leitura do código-fonte instalado de `@supabase/postgrest-js`
 * (PostgrestBuilder.ts, `then()`): com `shouldThrowOnError` falso (o
 * padrão, já auditado nesta rota), qualquer erro de fetch — abort
 * incluso — é capturado internamente e devolvido como `{error}`,
 * nunca propagado como exceção. `workMs` é o tempo que a operação
 * "leva" de verdade (setTimeout real) — maior que o timeout testado
 * prova que É o AbortSignal, e não a operação terminando por conta
 * própria, que interrompe a espera.
 */
function slowAwaitableBuilder(workMs, resultIfNotAborted) {
  let signal;
  const builder = {
    abortSignal(s) {
      signal = s;
      return builder;
    },
    then(onFulfilled, onRejected) {
      const raced = new Promise((resolve) => {
        const timer = setTimeout(() => resolve(resultIfNotAborted), workMs);
        if (signal) {
          if (signal.aborted) {
            clearTimeout(timer);
            resolve({ data: null, error: { code: "ETIMEDOUT", message: "abortado por timeout" } });
            return;
          }
          signal.addEventListener(
            "abort",
            () => {
              clearTimeout(timer);
              resolve({ data: null, error: { code: "ETIMEDOUT", message: "abortado por timeout" } });
            },
            { once: true },
          );
        }
      });
      return raced.then(onFulfilled, onRejected);
    },
    maybeSingle() {
      return builder;
    },
  };
  return builder;
}

test("timeout real no claim: chamada presa por mais tempo que o orçamento -> AbortSignal interrompe, tratado como falha transitória, nunca trava a função", async () => {
  setResendFake();
  const rpcCalls = [];
  const admin = {
    rpc(fn, params) {
      rpcCalls.push({ fn, params });
      // "trava" por 50ms — bem mais que o timeout de 5ms testado abaixo.
      return slowAwaitableBuilder(50, { data: "nunca deveria chegar aqui", error: null });
    },
    from() {
      throw new Error("não deveria chegar à leitura de perfil — o claim nunca respondeu");
    },
  };
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  const inicio = Date.now();
  const resultado = await sendPurchaseConfirmationEmailIfNeeded({
    admin,
    userId: "user-timeout-1",
    provider: "mercadopago",
    providerEventId: "pay-timeout-claim",
    externalCallTimeoutMs: 5,
  });
  const duracao = Date.now() - inicio;

  assert.equal(resultado.outcome, "failed");
  assert.equal(resultado.reason, "claim_error");
  assert.ok(duracao < 40, `deveria ter sido interrompida perto dos 5ms do timeout, não esperado os 50ms da chamada presa (durou ${duracao}ms)`);
});

test("timeout real na leitura do perfil: chamada presa -> AbortSignal interrompe, marca 'failed' como transitório, nunca chama Resend", async () => {
  const sendCalls = setResendFake();
  const markFailedCalls = [];
  const admin = {
    rpc(fn, params) {
      if (fn === "claim_purchase_confirmation_email") {
        return slowAwaitableBuilder(0, { data: "purchase-id-x", error: null });
      }
      if (fn === "mark_purchase_confirmation_email_failed") {
        markFailedCalls.push(params);
        return slowAwaitableBuilder(0, { data: null, error: null });
      }
      throw new Error(`rpc inesperado: ${fn}`);
    },
    from(table) {
      assert.equal(table, "profiles");
      return {
        select() {
          return {
            eq() {
              // "trava" por 50ms — bem mais que o timeout de 5ms testado.
              return slowAwaitableBuilder(50, { data: { email: "nunca deveria chegar" }, error: null });
            },
          };
        },
      };
    },
  };
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  const inicio = Date.now();
  const resultado = await sendPurchaseConfirmationEmailIfNeeded({
    admin,
    userId: "user-timeout-2",
    provider: "mercadopago",
    providerEventId: "pay-timeout-profile",
    externalCallTimeoutMs: 5,
  });
  const duracao = Date.now() - inicio;

  assert.equal(resultado.outcome, "failed");
  assert.equal(resultado.reason, "profile_error");
  assert.equal(sendCalls.length, 0, "nunca deveria chegar a chamar o Resend");
  assert.ok(duracao < 40, `deveria ter sido interrompida perto dos 5ms (durou ${duracao}ms)`);
  assert.equal(markFailedCalls.length, 1);
  assert.equal(markFailedCalls[0].p_permanent, false, "timeout de rede é transitório, nunca permanente");
});

test("timeout real no Resend: envio preso -> AbortSignal interrompe a chamada, tratado como falha transitória (nunca permanente), nunca trava a função", async () => {
  injectFakeModule("lib/server/resend", {
    getResendClient() {
      return {
        emails: {
          send(payload, requestOptions) {
            // Simula o fetch interno do SDK do Resend: a Promise só
            // resolve depois de "workMs" — mas respeita o signal
            // recebido, exatamente como fetch(url, { signal }) faria.
            return new Promise((resolve, reject) => {
              const timer = setTimeout(() => resolve({ data: { id: "nunca deveria chegar" }, error: null }), 50);
              const signal = requestOptions?.signal;
              if (signal) {
                if (signal.aborted) {
                  clearTimeout(timer);
                  reject(signal.reason);
                  return;
                }
                signal.addEventListener(
                  "abort",
                  () => {
                    clearTimeout(timer);
                    reject(signal.reason);
                  },
                  { once: true },
                );
              }
            });
          },
        },
      };
    },
    getEmailFromAddress() {
      return "Mosaico <contato@exemplo-teste.invalid>";
    },
  });
  const { admin, rpcCalls } = fakeAdmin({
    rpcResults: { claim_purchase_confirmation_email: { data: "purchase-id-y", error: null } },
    profile: { email: "comprador@exemplo-teste.invalid" },
  });
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  const inicio = Date.now();
  const resultado = await sendPurchaseConfirmationEmailIfNeeded({
    admin,
    userId: "user-timeout-3",
    provider: "mercadopago",
    providerEventId: "pay-timeout-resend",
    externalCallTimeoutMs: 5,
  });
  const duracao = Date.now() - inicio;

  assert.equal(resultado.outcome, "failed");
  assert.equal(resultado.reason, "resend_error");
  assert.equal(rpcCalls.at(-1).fn, "mark_purchase_confirmation_email_failed");
  assert.equal(rpcCalls.at(-1).params.p_permanent, false, "timeout do Resend é transitório — nunca sabemos se o e-mail já saiu, mas nunca é um erro de configuração permanente");
  assert.ok(duracao < 40, `deveria ter sido interrompida perto dos 5ms (durou ${duracao}ms)`);
});

test("timeout real na finalização (mark_sent): presa -> AbortSignal interrompe; o e-mail JÁ FOI enviado de verdade, e isso nunca lança nem desfaz o envio", async () => {
  const sendCalls = setResendFake();
  const admin = {
    rpc(fn) {
      if (fn === "claim_purchase_confirmation_email") {
        return slowAwaitableBuilder(0, { data: "purchase-id-z", error: null });
      }
      if (fn === "mark_purchase_confirmation_email_sent") {
        // "trava" por 50ms — bem mais que o timeout de 5ms testado.
        return slowAwaitableBuilder(50, { data: null, error: null });
      }
      throw new Error(`rpc inesperado: ${fn}`);
    },
    from(table) {
      assert.equal(table, "profiles");
      return {
        select() {
          return { eq() { return slowAwaitableBuilder(0, { data: { email: "comprador@exemplo-teste.invalid" }, error: null }); } };
        },
      };
    },
  };
  const { sendPurchaseConfirmationEmailIfNeeded } = load();

  const inicio = Date.now();
  await assert.doesNotReject(
    sendPurchaseConfirmationEmailIfNeeded({
      admin,
      userId: "user-timeout-4",
      provider: "mercadopago",
      providerEventId: "pay-timeout-marksent",
      externalCallTimeoutMs: 5,
    }),
  );
  const duracao = Date.now() - inicio;

  // O e-mail JÁ FOI enviado com sucesso (sendCalls.length === 1) antes
  // da finalização travar — o outcome ainda é "sent" do ponto de vista
  // de quem chamou (o envio em si funcionou); só o registro de
  // "confirmation_email_status = sent" no banco pode ter ficado
  // pendente, igual a qualquer outra falha depois do envio real — o
  // mesmo cenário que o lease de 5 minutos (migration 0010) já
  // recupera com segurança via a idempotencyKey determinística.
  assert.equal(sendCalls.length, 1, "o e-mail foi mesmo enviado");
  assert.ok(duracao < 40, `deveria ter sido interrompida perto dos 5ms (durou ${duracao}ms)`);
});
