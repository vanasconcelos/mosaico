// Pedido explícito de 2026-12-06: "nenhum dos 323 templates pode ter
// seu link obtido enquanto a allowlist estiver vazia" — não é só uma
// propriedade do algoritmo isolado (já coberta em
// tests/distribution-allowlist-evidence.test.mjs), é uma garantia
// contra o CATÁLOGO REAL: todo slug que hoje existe de verdade
// (src/lib/templates.ts, espelho do Supabase) precisa ser negado por
// `isDistributionAllowed` — a função REAL, nunca um fake, nunca uma
// amostra.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

compile(["src/lib/server/distribution-allowlist.ts", "src/lib/templates.ts"]);
const { isDistributionAllowed, getDistributionAllowlistSlugs } = requireCompiled(
  "src/lib/server/distribution-allowlist.ts",
);
const { getAllTemplates } = requireCompiled("src/lib/templates.ts");

test("achado real: a allowlist está vazia hoje — nenhum slug declarado", () => {
  assert.deepEqual(getDistributionAllowlistSlugs(), []);
});

test("nenhum dos 323 templates reais é autorizado por isDistributionAllowed() enquanto a allowlist estiver vazia — nem os 9 do lote-piloto, nem nenhum outro", () => {
  const templates = getAllTemplates();
  assert.ok(templates.length >= 300, `esperava o catálogo real (323 templates), achou ${templates.length}`);

  const autorizadosIndevidamente = templates.filter((t) => isDistributionAllowed(t.slug)).map((t) => t.slug);
  assert.deepEqual(
    autorizadosIndevidamente,
    [],
    `templates autorizados sem estar na allowlist (deveria ser zero): ${JSON.stringify(autorizadosIndevidamente)}`,
  );
});

test("nenhum slug inventado/arbitrário é autorizado por coincidência — amostra de slugs plausíveis, todos negados", () => {
  const amostra = [
    "carrossel-institucional-advocacia-01",
    "template-01",
    "documento-1",
    "", // string vazia — nunca deve ser tratada como "sem restrição"
    "qualquer-coisa",
  ];
  for (const slug of amostra) {
    assert.equal(isDistributionAllowed(slug), false, `slug "${slug}" não deveria estar autorizado`);
  }
});
