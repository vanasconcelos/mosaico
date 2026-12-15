// Testes de GET /api/cron/retry-purchase-confirmation-emails — só a
// autenticação, a configuração e o encaminhamento pro módulo de
// varredura (mockado aqui inteiro; o comportamento real dele tem seus
// próprios testes em tests/purchase-confirmation-email-sweep.test.mjs).
// Nenhuma chamada real ao Resend, nenhum Postgres real.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, injectFakeModule, clearModuleCache, requireCompiled } from "./helpers/compile.mjs";

const ROUTE_ENTRY = "src/app/api/cron/retry-purchase-confirmation-emails/route.ts";
compile([ROUTE_ENTRY]);

const ORIGINAL_ENV = { ...process.env };
function restoreEnv() {
  for (const k of Object.keys(process.env)) delete process.env[k];
  Object.assign(process.env, ORIGINAL_ENV);
}
test.after(() => restoreEnv());

function loadRouteWith({ secret, adminAvailable = true, sweepResult, sweepThrows = null } = {}) {
  clearModuleCache();
  restoreEnv();
  if (secret !== undefined) process.env.CRON_SECRET = secret;
  else delete process.env.CRON_SECRET;

  const sweepCalls = [];
  injectFakeModule("lib/server/supabase-admin", {
    createAdminClient() {
      return adminAvailable ? { marker: "fake-admin" } : null;
    },
  });
  injectFakeModule("lib/server/purchase-confirmation-email-sweep", {
    async runPurchaseConfirmationEmailSweep(admin, limit) {
      sweepCalls.push({ admin, limit });
      if (sweepThrows) throw sweepThrows;
      return (
        sweepResult ?? {
          processados: 0,
          enviados: 0,
          recuperados: 0,
          falharam: 0,
          pulados: 0,
          vazio: true,
          interrompidosPorTempo: 0,
          esgotados: 0,
        }
      );
    },
  });

  const mod = requireCompiled(ROUTE_ENTRY);
  return { mod, sweepCalls };
}

function makeRequest(authHeader) {
  const headers = {};
  if (authHeader !== undefined) headers["authorization"] = authHeader;
  return new Request("http://localhost/api/cron/retry-purchase-confirmation-emails", {
    method: "GET",
    headers,
  });
}

test("CRON_SECRET não configurada -> 501, nunca executa a varredura", async () => {
  const { mod, sweepCalls } = loadRouteWith({ secret: undefined });
  const res = await mod.GET(makeRequest("Bearer qualquer-coisa"));
  const body = await res.json();
  assert.equal(res.status, 501);
  assert.equal(body.error, "cron_not_configured");
  assert.equal(sweepCalls.length, 0);
});

test("sem cabeçalho Authorization -> 401, nunca executa a varredura", async () => {
  const { mod, sweepCalls } = loadRouteWith({ secret: "segredo-sintetico-de-teste" });
  const res = await mod.GET(makeRequest(undefined));
  const body = await res.json();
  assert.equal(res.status, 401);
  assert.equal(body.error, "unauthorized");
  assert.equal(sweepCalls.length, 0);
});

test("Authorization com segredo errado -> 401, nunca executa a varredura", async () => {
  const { mod, sweepCalls } = loadRouteWith({ secret: "segredo-sintetico-de-teste" });
  const res = await mod.GET(makeRequest("Bearer segredo-errado"));
  assert.equal(res.status, 401);
  assert.equal(sweepCalls.length, 0);
});

test("Authorization num formato diferente (sem 'Bearer ') -> 401, tratado normalmente, nunca uma exceção", async () => {
  const { mod, sweepCalls } = loadRouteWith({ secret: "segredo-sintetico-de-teste" });
  const res = await mod.GET(makeRequest("segredo-sintetico-de-teste"));
  assert.equal(res.status, 401);
  assert.equal(sweepCalls.length, 0);
});

test("Authorization correta -> 200, executa a varredura exatamente uma vez, devolve as contagens", async () => {
  const { mod, sweepCalls } = loadRouteWith({
    secret: "segredo-sintetico-de-teste",
    sweepResult: {
      processados: 3,
      enviados: 2,
      recuperados: 2,
      falharam: 1,
      pulados: 0,
      vazio: false,
      interrompidosPorTempo: 0,
      esgotados: 1,
    },
  });
  const res = await mod.GET(makeRequest("Bearer segredo-sintetico-de-teste"));
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.processados, 3);
  assert.equal(body.enviados, 2);
  assert.equal(sweepCalls.length, 1);
});

test("resposta nunca inclui e-mail, token ou dado de pagamento — só as contagens agregadas", async () => {
  const { mod } = loadRouteWith({
    secret: "segredo-sintetico-de-teste",
    sweepResult: {
      processados: 1,
      enviados: 1,
      recuperados: 1,
      falharam: 0,
      pulados: 0,
      vazio: false,
      interrompidosPorTempo: 0,
      esgotados: 0,
    },
  });
  const res = await mod.GET(makeRequest("Bearer segredo-sintetico-de-teste"));
  const body = await res.json();
  const chaves = Object.keys(body).sort();
  assert.deepEqual(chaves, [
    "enviados",
    "esgotados",
    "falharam",
    "interrompidosPorTempo",
    "ok",
    "processados",
    "pulados",
    "recuperados",
    "vazio",
  ]);
});

test("admin indisponível (sem service_role) -> 501, nunca executa a varredura, mesmo autenticado corretamente", async () => {
  const { mod, sweepCalls } = loadRouteWith({ secret: "segredo-sintetico-de-teste", adminAvailable: false });
  const res = await mod.GET(makeRequest("Bearer segredo-sintetico-de-teste"));
  const body = await res.json();
  assert.equal(res.status, 501);
  assert.equal(body.error, "admin_client_not_configured");
  assert.equal(sweepCalls.length, 0);
});

test("varredura lança de forma inesperada -> 500 controlado (JSON), nunca uma exceção não capturada escapando do handler", async () => {
  const { mod } = loadRouteWith({
    secret: "segredo-sintetico-de-teste",
    sweepThrows: new Error("falha sintética na varredura"),
  });
  const res = await mod.GET(makeRequest("Bearer segredo-sintetico-de-teste"));
  const body = await res.json();
  assert.equal(res.status, 500);
  assert.equal(body.error, "sweep_failed");
});

test("replay de uma chamada autenticada válida -> processa de novo normalmente (idempotência é responsabilidade da varredura/claim, não deste endpoint negar a repetição)", async () => {
  const { mod, sweepCalls } = loadRouteWith({
    secret: "segredo-sintetico-de-teste",
    sweepResult: {
      processados: 0,
      enviados: 0,
      recuperados: 0,
      falharam: 0,
      pulados: 0,
      vazio: true,
      interrompidosPorTempo: 0,
      esgotados: 0,
    },
  });
  await mod.GET(makeRequest("Bearer segredo-sintetico-de-teste"));
  await mod.GET(makeRequest("Bearer segredo-sintetico-de-teste"));
  assert.equal(sweepCalls.length, 2, "cada chamada autenticada dispara uma varredura — a segurança contra duplicidade vem do claim atômico, não de recusar a repetição aqui");
});
