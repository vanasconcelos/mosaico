// Testes isolados de POST /api/checkout. Usa a lógica REAL de preço e
// de resolução de ambiente (@/lib/pricing, @/lib/server/mercadopago) —
// só a sessão (@/lib/supabase/server) e o método de rede do SDK
// (Preference.prototype.create) são substituídos. Nenhuma credencial
// real, nenhuma chamada de rede, nenhum valor do .env.local é lido ou
// usado — as variáveis de ambiente usadas aqui são sintéticas e
// existem só no processo deste teste.

import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  compile,
  injectFakeModule,
  clearModuleCache,
  requireCompiled,
} from "./helpers/compile.mjs";

const require = createRequire(import.meta.url);
const ROUTE_ENTRY = "src/app/api/checkout/route.ts";

// Variáveis sintéticas, só neste processo de teste — nunca gravadas em
// arquivo, nunca lidas de .env.local.
//
// `restoreEnv` (achado da revisão de 2026-12-06): antes, restaurava
// pro que estivesse ambiente no processo QUANDO O ARQUIVO CARREGOU
// (`{ ...process.env }`), o que só produz "nenhuma variável do
// Mercado Pago configurada" quando o processo que roda o teste já não
// tinha essas variáveis — verdade numa máquina local, falso no build
// da Vercel (onde `MERCADOPAGO_ACCESS_TOKEN`/`MERCADOPAGO_ENV`/
// `NEXT_PUBLIC_SITE_URL` são segredos/config REAIS do ambiente Preview,
// sempre presentes durante `npm run build`). O teste "sem variáveis
// configuradas" (abaixo) então herdava essas variáveis reais de volta
// e passava a receber 200 em vez do 501 esperado — não por um bug na
// rota, só por este teste nunca ter forçado de verdade a ausência.
// Agora `restoreEnv` APAGA explicitamente só as variáveis que esta
// rota lê (nunca restaura "o que havia antes") — determinístico em
// qualquer ambiente, local ou Vercel.
function setSyntheticEnv() {
  process.env.MERCADOPAGO_ACCESS_TOKEN = "TEST-synthetic-unit-test-token";
  process.env.MERCADOPAGO_ENV = "test";
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
}
function restoreEnv() {
  delete process.env.MERCADOPAGO_ACCESS_TOKEN;
  delete process.env.MERCADOPAGO_ENV;
  delete process.env.NEXT_PUBLIC_SITE_URL;
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
}

test.after(() => restoreEnv());

compile([ROUTE_ENTRY, "src/lib/server/mercadopago.ts", "src/lib/pricing.ts"]);

function loadRouteWith({ claims, createImpl, profile = { has_paid_access: false }, profileError = null }) {
  clearModuleCache();

  injectFakeModule("lib/supabase/server", {
    async createClient() {
      return {
        auth: {
          async getClaims() {
            if (!claims) return { data: null, error: { message: "no session" } };
            return { data: { claims }, error: null };
          },
        },
        from(table) {
          if (table !== "profiles") throw new Error(`fake não implementa from("${table}")`);
          return {
            select(columns) {
              if (columns !== "has_paid_access") throw new Error(`fake não implementa select("${columns}")`);
              return {
                eq() {
                  return {
                    async maybeSingle() {
                      return { data: profile, error: profileError };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  });

  const mercadopago = require("mercadopago");
  const originalCreate = mercadopago.Preference.prototype.create;
  let capturedArgs = null;
  mercadopago.Preference.prototype.create = async function (args) {
    capturedArgs = args;
    if (createImpl) return createImpl(args);
    return { init_point: "https://example-test.invalid/checkout/synthetic" };
  };

  const mod = requireCompiled(ROUTE_ENTRY);
  return {
    mod,
    getCapturedArgs: () => capturedArgs,
    restoreSdk: () => {
      mercadopago.Preference.prototype.create = originalCreate;
    },
  };
}

async function callRoute(mod) {
  const res = await mod.POST();
  const body = await res.json();
  return { status: res.status, body };
}

test("sem variáveis do Mercado Pago configuradas -> 501, nunca finge sucesso", async () => {
  restoreEnv(); // garante que MERCADOPAGO_ACCESS_TOKEN etc. não estão setadas
  const { mod, restoreSdk } = loadRouteWith({ claims: { sub: "user-1" } });
  const { status, body } = await callRoute(mod);
  assert.equal(status, 501);
  assert.equal(body.error, "checkout_not_configured");
  restoreSdk();
});

test("sem sessão -> 401, mesmo com Mercado Pago configurado, e nunca chega a criar a Preference", async () => {
  setSyntheticEnv();
  const { mod, getCapturedArgs, restoreSdk } = loadRouteWith({ claims: null });
  const { status, body } = await callRoute(mod);
  assert.equal(status, 401);
  assert.equal(body.error, "unauthenticated");
  assert.equal(
    getCapturedArgs(),
    null,
    "sem sessão, a rota nunca deve chegar a chamar Preference.create (nenhuma Preference deve ser criada)",
  );
  restoreSdk();
});

test("preço enviado à Preference é sempre o valor canônico do servidor", async () => {
  setSyntheticEnv();
  const { formatMosaicoPrice } = requireCompiled("src/lib/pricing.ts");
  assert.equal(formatMosaicoPrice(), "R$ 147,90", "preço canônico esperado (147,90) não mudou");

  const { mod, getCapturedArgs, restoreSdk } = loadRouteWith({ claims: { sub: "user-42" } });
  const { status, body } = await callRoute(mod);
  assert.equal(status, 200);
  assert.equal(body.init_point, "https://example-test.invalid/checkout/synthetic");

  const args = getCapturedArgs();
  assert.equal(args.body.items.length, 1);
  assert.equal(args.body.items[0].unit_price, 147.9, "preço deve bater com MOSAICO_PRICE_CENTS/100, nunca um valor arbitrário");
  assert.equal(args.body.items[0].currency_id, "BRL");
  assert.equal(
    args.body.external_reference,
    "user-42",
    "external_reference deve ser o id da própria sessão, nunca algo vindo de fora",
  );
  assert.ok(args.body.back_urls.success.startsWith("http://localhost:3000"));
  restoreSdk();
});

test("usuário que já tem acesso global -> 409, NUNCA cria uma Preference nova (evita cobrar de novo quem já comprou)", async () => {
  setSyntheticEnv();
  const { mod, getCapturedArgs, restoreSdk } = loadRouteWith({
    claims: { sub: "user-already-paid" },
    profile: { has_paid_access: true },
  });
  const { status, body } = await callRoute(mod);
  assert.equal(status, 409);
  assert.equal(body.error, "already_has_access");
  assert.equal(getCapturedArgs(), null, "nunca deve chegar a chamar Preference.create para quem já tem acesso");
  restoreSdk();
});

test("falha ao consultar has_paid_access -> fail-OPEN de propósito, segue o checkout normalmente (nunca bloqueia uma compra legítima por uma falha transitória de leitura)", async () => {
  setSyntheticEnv();
  const { mod, getCapturedArgs, restoreSdk } = loadRouteWith({
    claims: { sub: "user-1" },
    profile: null,
    profileError: { code: "08006" },
  });
  const { status } = await callRoute(mod);
  assert.equal(status, 200);
  assert.ok(getCapturedArgs(), "deve ter criado a Preference mesmo com a consulta de perfil falhando");
  restoreSdk();
});

test("revisita: chamar a rota de novo, mais de uma vez, pra quem já tem acesso -> sempre 409, nunca cria Preference em nenhuma das vezes", async () => {
  setSyntheticEnv();
  const { mod, getCapturedArgs, restoreSdk } = loadRouteWith({
    claims: { sub: "user-already-paid" },
    profile: { has_paid_access: true },
  });
  const primeira = await callRoute(mod);
  const segunda = await callRoute(mod);
  assert.equal(primeira.status, 409);
  assert.equal(segunda.status, 409);
  assert.equal(getCapturedArgs(), null);
  restoreSdk();
});

test(
  "CARACTERIZAÇÃO (limitação conhecida, não corrigida nesta revisão pontual): duas requisições " +
    "verdadeiramente CONCORRENTES de quem ainda NÃO tem acesso passam as duas pela checagem antes de " +
    "qualquer uma virar 'paga' — cada uma cria sua própria Preference. Isso nunca cobra duas vezes por " +
    "si só (cobra só se o usuário realmente pagar as duas); fechar esse intervalo exigiria uma " +
    "idempotencyKey determinística na própria chamada ao Mercado Pago (Preference.create aceita " +
    "requestOptions.idempotencyKey) — mudança de comportamento fora do escopo desta revisão, que tratou " +
    "só do caso 'já pago'.",
  async () => {
    setSyntheticEnv();
    const { mod, restoreSdk } = loadRouteWith({
      claims: { sub: "user-not-yet-paid" },
      profile: { has_paid_access: false },
    });
    const [a, b] = await Promise.all([callRoute(mod), callRoute(mod)]);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    restoreSdk();
  },
);

test("falha da API do Mercado Pago -> 502, nunca 200 nem 500 genérico", async () => {
  setSyntheticEnv();
  const { MercadoPagoError } = require("mercadopago");
  const { mod, restoreSdk } = loadRouteWith({
    claims: { sub: "user-1" },
    createImpl: () => {
      throw new MercadoPagoError({ message: "falha sintética de teste", status: 400 });
    },
  });
  const { status, body } = await callRoute(mod);
  assert.equal(status, 502);
  assert.equal(body.error, "checkout_failed");
  restoreSdk();
});
