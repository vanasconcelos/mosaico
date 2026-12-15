// Pedido explícito de 2026-12-06 (histórico, enquanto a allowlist era
// vazia): "nenhum dos 323 templates pode ter seu link obtido enquanto a
// allowlist estiver vazia". Em 2026-12-15 ("Preparação final das
// correções para aprovação"), a allowlist passou a ser populada por
// decisão explícita da responsável, com os 323 slugs conferidos contra
// o banco real — ver src/lib/server/distribution-allowlist.ts. A
// garantia que este arquivo trava não é mais "vazio", e sim "exatamente
// o catálogo real, nem um slug a mais, nem um a menos" — ainda contra o
// CATÁLOGO REAL (src/lib/templates.ts, espelho do Supabase) e ainda
// usando `isDistributionAllowed`/`getDistributionAllowlistSlugs` REAIS,
// nunca um fake, nunca uma amostra.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

compile(["src/lib/server/distribution-allowlist.ts", "src/lib/templates.ts"]);
const { isDistributionAllowed, getDistributionAllowlistSlugs } = requireCompiled(
  "src/lib/server/distribution-allowlist.ts",
);
const { getAllTemplates } = requireCompiled("src/lib/templates.ts");

test("achado real: a allowlist contém exatamente os slugs do catálogo real, nenhum a mais", () => {
  const templates = getAllTemplates();
  const slugsReais = new Set(templates.map((t) => t.slug));
  const allowlistSlugs = getDistributionAllowlistSlugs();

  assert.equal(allowlistSlugs.length, templates.length, "a allowlist precisa ter o mesmo tamanho do catálogo real");
  const inventados = allowlistSlugs.filter((slug) => !slugsReais.has(slug));
  assert.deepEqual(inventados, [], `slugs na allowlist que não correspondem a nenhum template real: ${JSON.stringify(inventados)}`);
});

test("todos os 323 templates reais são autorizados por isDistributionAllowed() — decisão de 2026-12-15, nenhum ficou de fora", () => {
  const templates = getAllTemplates();
  assert.ok(templates.length >= 300, `esperava o catálogo real (323 templates), achou ${templates.length}`);

  const naoAutorizados = templates.filter((t) => !isDistributionAllowed(t.slug)).map((t) => t.slug);
  assert.deepEqual(
    naoAutorizados,
    [],
    `templates reais que deveriam estar na allowlist mas não estão: ${JSON.stringify(naoAutorizados)}`,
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
