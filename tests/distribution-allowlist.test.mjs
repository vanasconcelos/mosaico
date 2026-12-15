// Testa src/lib/server/distribution-allowlist.ts isoladamente — fonte
// única de verdade de QUAIS templates podem ser distribuídos (download/
// edição), nunca de quais podem APARECER publicamente (essa separação é
// o objeto da correção de 2026-11-24, "Correção Autorizada do
// Catálogo" — ver tests/catalog-resolver.test.mjs para os testes de
// visibilidade pública).
//
// Sem nenhum fake aqui de propósito: o objetivo é travar o estado REAL
// do arquivo, não um comportamento simulado.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

const ENTRY = "src/lib/server/distribution-allowlist.ts";
compile([ENTRY, "src/lib/templates.ts"]);

const { isDistributionAllowed, getDistributionAllowlistSlugs } = requireCompiled(ENTRY);
const { getAllTemplates: getAllTemplatesStatic } = requireCompiled("src/lib/templates.ts");

// Revisão de 2026-12-15 ("Preparação final das correções para
// aprovação"): a allowlist deixou de ser vazia por decisão explícita —
// os 323 slugs reais dos seis kits comercializados foram conferidos
// direto no banco (Supabase), sem duplicidade, todos com
// `canva_editable_url` e arquivo real no bucket, e validados contra
// docs/declaracao-licenciamento-323-templates.json via
// scripts/validate-distribution-allowlist.mjs (323 válidos, 0
// inválidos). Este teste agora trava esse estado — nenhum template
// real fica fora, e nenhum slug a mais (inventado ou de um dos cinco
// kits futuros) entra.
test("a allowlist de distribuição contém exatamente os 323 templates reais — nenhum a mais, nenhum a menos", () => {
  const templates = getAllTemplatesStatic();
  assert.ok(templates.length > 0, "pré-condição: precisa haver templates reais pra este teste fazer sentido");

  for (const template of templates) {
    assert.equal(
      isDistributionAllowed(template.slug),
      true,
      `esperava '${template.slug}' dentro da allowlist — é um template real dos seis kits comercializados`,
    );
  }

  const allowlistSlugs = getDistributionAllowlistSlugs();
  const realSlugs = new Set(templates.map((t) => t.slug));
  assert.equal(allowlistSlugs.length, templates.length, "a allowlist não deve ter nenhum slug a mais nem a menos que o catálogo real");
  for (const slug of allowlistSlugs) {
    assert.ok(realSlugs.has(slug), `'${slug}' está na allowlist mas não corresponde a nenhum template real`);
  }
});

test("isDistributionAllowed: nunca true por ausência de proibição — slug inventado/plausível continua bloqueado", () => {
  assert.equal(isDistributionAllowed("slug-que-nao-existe-em-lugar-nenhum"), false);
  assert.equal(isDistributionAllowed(""), false);
});

test("isDistributionAllowed: função pura, sem efeito colateral — duas chamadas com o mesmo slug sempre concordam", () => {
  const slug = "template01";
  assert.equal(isDistributionAllowed(slug), isDistributionAllowed(slug));
});
