// Testa a comunicação comercial do preço — revisão de 2026-11-30.
// Achado real: /conta prometia "editar e baixar qualquer template",
// mas o download (.zip) depende da allowlist de distribuição, hoje
// vazia para os 323 templates — só a edição no Canva funciona de
// ponta a ponta hoje. Este arquivo trava essa correção e confirma que
// nenhum texto comercial promete parcelas/condições inventadas.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled, injectFakeModule, clearModuleCache } from "./helpers/compile.mjs";

compile(["src/lib/pricing.ts"]);
const { formatMosaicoPrice, MOSAICO_ACCESS_SUMMARY, MOSAICO_INSTALLMENTS_NOTE } = requireCompiled("src/lib/pricing.ts");

test("formatMosaicoPrice: continua formatando R$ 147,90 com espaço comum (regressão da correção do regex NBSP)", () => {
  assert.equal(formatMosaicoPrice(), "R$ 147,90");
  assert.ok(!formatMosaicoPrice().includes(" "), "nunca deve conter NBSP depois de formatado");
});

test("MOSAICO_ACCESS_SUMMARY: nunca promete 'baixar' (download depende da allowlist, hoje vazia)", () => {
  assert.ok(!/baixar/i.test(MOSAICO_ACCESS_SUMMARY));
  assert.ok(/edição no Canva|editar/i.test(MOSAICO_ACCESS_SUMMARY), "deve descrever o que de fato funciona hoje");
});

test("MOSAICO_INSTALLMENTS_NOTE: nunca declara quantidade de parcelas nem ausência de juros", () => {
  assert.ok(!/\d+x\b/.test(MOSAICO_INSTALLMENTS_NOTE), "nunca um número de parcelas específico");
  assert.ok(!/sem juros/i.test(MOSAICO_INSTALLMENTS_NOTE), "nunca afirma ausência de juros sem confirmação real");
  assert.ok(/Mercado Pago/.test(MOSAICO_INSTALLMENTS_NOTE), "deve atribuir a condição real ao provedor, nunca ao Mosaico");
});

// --- Achado real corrigido: /conta não promete mais "baixar" ---

test("/conta: página de compra não promete mais 'baixar' — só o que funciona hoje (edição no Canva)", async () => {
  compile(["src/app/conta/page.tsx"]);
  clearModuleCache();
  injectFakeModule("lib/supabase/server", {
    async createClient() {
      return {
        auth: {
          async getClaims() {
            return { data: { claims: { sub: "user-1" } }, error: null };
          },
        },
        from() {
          return {
            select() {
              return this;
            },
            eq() {
              return this;
            },
            async maybeSingle() {
              return { data: { has_paid_access: false }, error: null };
            },
          };
        },
      };
    },
  });
  injectFakeModule("lib/catalog", {
    async getKitsWithRealContent() {
      return [];
    },
  });
  injectFakeModule("components/conta/ComprarAcessoButton", {
    ComprarAcessoButton() {
      return { type: "ComprarAcessoButton-stub", props: {} };
    },
  });

  const { default: ContaPage } = requireCompiled("src/app/conta/page.tsx");
  const element = await ContaPage({ searchParams: Promise.resolve({}) });

  const serialized = JSON.stringify(element);
  assert.ok(!/baixar/i.test(serialized), "a página de compra não deve prometer download enquanto a allowlist estiver vazia");
  assert.ok(/editar no Canva/i.test(serialized), "deve descrever o que de fato funciona hoje");
});
