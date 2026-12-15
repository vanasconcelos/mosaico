// Testes isolados de GET /auth/confirm-recovery
// (src/app/auth/confirm-recovery/route.ts) — callback DEDICADO de
// recuperação de senha, com destino fixo (/atualizar-senha), nunca
// decidido por `next` ou qualquer outro parâmetro da URL. Só
// @/lib/supabase/server é substituído por um fake; mesmo padrão de
// tests/auth-confirm.test.mjs.
//
// LIMITAÇÃO HONESTA: estes testes confirmam que a rota chama
// `exchangeCodeForSession` e redireciona para o destino certo em cada
// cenário — nunca que os cookies de sessão realmente persistem no
// navegador num fluxo real (isso depende de `next/headers`/`cookies()`,
// só observável numa requisição HTTP de verdade, não testável aqui) nem
// que o Supabase de fato preserva o `code` até este ponto num e-mail
// real (confirmado antes, por leitura direta de `auth.flow_state` no
// banco real — não repetido aqui).

import test from "node:test";
import assert from "node:assert/strict";
import {
  compile,
  injectFakeModule,
  clearModuleCache,
  requireCompiled,
} from "./helpers/compile.mjs";

const ROUTE_ENTRY = "src/app/auth/confirm-recovery/route.ts";

compile([ROUTE_ENTRY]);

function loadRouteWith({ exchangeCodeForSession, exchangeRejectsWith } = {}) {
  clearModuleCache();
  const calls = { exchangeCodeForSession: [] };

  injectFakeModule("lib/supabase/server", {
    async createClient() {
      return {
        auth: {
          async exchangeCodeForSession(code) {
            calls.exchangeCodeForSession.push(code);
            if (exchangeRejectsWith) throw exchangeRejectsWith;
            if (!exchangeCodeForSession) {
              throw new Error("exchangeCodeForSession não deveria ser chamado neste teste");
            }
            return exchangeCodeForSession(code);
          },
        },
      };
    },
  });

  return { mod: requireCompiled(ROUTE_ENTRY), calls };
}

function makeRequest(search) {
  return new Request(`http://localhost/auth/confirm-recovery${search}`);
}

async function callRoute(mod, search) {
  const res = await mod.GET(makeRequest(search));
  return { status: res.status, location: res.headers.get("location") };
}

test("código válido -> troca por sessão e redireciona para /atualizar-senha", async () => {
  const { mod, calls } = loadRouteWith({ exchangeCodeForSession: async () => ({ error: null }) });
  const { status, location } = await callRoute(mod, "?code=abc123");
  assert.equal(status, 307);
  assert.equal(location, "http://localhost/atualizar-senha");
  assert.deepEqual(calls.exchangeCodeForSession, ["abc123"]);
});

test("código ausente -> redireciona para /atualizar-senha (nunca para a home), nunca chama exchangeCodeForSession", async () => {
  const { mod, calls } = loadRouteWith({});
  const { status, location } = await callRoute(mod, "");
  assert.equal(status, 307);
  assert.equal(location, "http://localhost/atualizar-senha");
  assert.equal(calls.exchangeCodeForSession.length, 0);
});

test("código ausente, com os parâmetros de erro reais do Supabase (link expirado) -> /atualizar-senha, nunca trata como sucesso", async () => {
  const { mod, calls } = loadRouteWith({});
  const { status, location } = await callRoute(
    mod,
    "?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
  );
  assert.equal(status, 307);
  assert.equal(location, "http://localhost/atualizar-senha");
  assert.equal(calls.exchangeCodeForSession.length, 0, "sem code, nunca deve tentar trocar por sessão");
});

test("código inválido/expirado/já usado (erro na troca) -> /atualizar-senha, SEM sessão, nunca finge sucesso", async () => {
  const { mod } = loadRouteWith({
    exchangeCodeForSession: async () => ({ error: { code: "otp_expired", name: "AuthApiError" } }),
  });
  const { status, location } = await callRoute(mod, "?code=expirado");
  assert.equal(status, 307);
  assert.equal(location, "http://localhost/atualizar-senha");
});

test("exchangeCodeForSession rejeita inesperadamente (defesa em profundidade) -> nunca lança, redireciona para /atualizar-senha", async () => {
  const { mod } = loadRouteWith({
    exchangeRejectsWith: new Error("falha sintética: conexão perdida na troca"),
  });
  const { status, location } = await callRoute(mod, "?code=abc123");
  assert.equal(status, 307);
  assert.equal(location, "http://localhost/atualizar-senha");
});

test("parâmetro next/redirect arbitrário na URL é ignorado por completo — destino sempre fixo, nunca redirecionamento aberto", async () => {
  const { mod } = loadRouteWith({ exchangeCodeForSession: async () => ({ error: null }) });
  const { location } = await callRoute(
    mod,
    "?code=abc123&next=https%3A%2F%2Fevil.example.com&redirect=https%3A%2F%2Fevil.example.com",
  );
  assert.equal(location, "http://localhost/atualizar-senha", "esta rota nunca lê next/redirect — destino é sempre fixo");
});

test("mesmo com código ausente E um next/redirect malicioso -> ainda assim só /atualizar-senha", async () => {
  const { mod } = loadRouteWith({});
  const { location } = await callRoute(mod, "?next=https%3A%2F%2Fevil.example.com");
  assert.equal(location, "http://localhost/atualizar-senha");
});
