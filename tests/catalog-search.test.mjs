// Testa src/lib/catalog-search.ts — a busca por texto do catálogo
// (/kits). Lógica pura, sem DOM: o componente cliente (CatalogSearchBox)
// só chama estas funções, então a cobertura real fica aqui.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

compile(["src/lib/catalog-search.ts"]);
const { normalizeSearchText, buildCatalogSearchIndex, filterCatalogSearchIndex } =
  requireCompiled("src/lib/catalog-search.ts");

test("normalizeSearchText: remove acentos e põe em minúsculo", () => {
  assert.equal(normalizeSearchText("Nutrição Esportiva"), "nutricao esportiva");
  assert.equal(normalizeSearchText("  Advocacia  "), "advocacia");
});

const KITS = [
  { id: "k1", slug: "advogados", title: "Institucional Advocacia", description: "Comunicação séria para escritórios." },
  { id: "k2", slug: "nutricao-esportiva", title: "Nutrição Esportiva", description: "Performance e resultado." },
  { id: "k3", slug: "hof", title: "HOF", description: "Harmonização orofacial." },
];

const TEMPLATES = [
  { slug: "t1", kitSlug: "advogados", title: "Contrato de Honorários", category: "Conteúdo Jurídico" },
  { slug: "t2", kitSlug: "advogados", title: "Carrossel — Institucional Advocacia #01", category: "Carrossel" },
  { slug: "t3", kitSlug: "nutricao-esportiva", title: "Ficha de Anamnese Nutricional", category: "Apresentação" },
];

test("buildCatalogSearchIndex: 1 entrada por kit, mesmo um kit sem nenhum template real (HOF)", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  assert.equal(index.length, 3);
  assert.ok(index.some((e) => e.slug === "hof"));
});

test("buildCatalogSearchIndex: haystack inclui título/categoria dos templates do kit, não só o nome do kit", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  const advogados = index.find((e) => e.slug === "advogados");
  assert.ok(advogados.haystack.includes("contrato"));
  assert.ok(advogados.haystack.includes("juridico"));
});

test("filterCatalogSearchIndex: query vazia devolve todos os slugs (estado inicial)", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  const result = filterCatalogSearchIndex(index, "   ");
  assert.equal(result.size, 3);
});

test("filterCatalogSearchIndex: encontra um kit pelo nome de um template, mesmo sem a palavra aparecer no nome/descrição do kit", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  const result = filterCatalogSearchIndex(index, "contrato");
  assert.deepEqual([...result], ["advogados"]);
});

test("filterCatalogSearchIndex: busca por categoria ('carrossel') encontra o kit certo", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  const result = filterCatalogSearchIndex(index, "carrossel");
  assert.deepEqual([...result], ["advogados"]);
});

test("filterCatalogSearchIndex: busca sem acento encontra texto acentuado, e vice-versa", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  assert.deepEqual([...filterCatalogSearchIndex(index, "nutricao")], ["nutricao-esportiva"]);
  assert.deepEqual([...filterCatalogSearchIndex(index, "harmonizacao")], ["hof"]);
});

test("filterCatalogSearchIndex: termo sem nenhuma correspondência devolve conjunto vazio, nunca todos por engano", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  const result = filterCatalogSearchIndex(index, "zzzznadaaqui");
  assert.equal(result.size, 0);
});

test("filterCatalogSearchIndex: kit sem nenhum template real (HOF) ainda é encontrável pelo próprio nome/descrição", () => {
  const index = buildCatalogSearchIndex(KITS, TEMPLATES);
  assert.deepEqual([...filterCatalogSearchIndex(index, "orofacial")], ["hof"]);
});

// --- Ponta a ponta contra o catálogo real ---

test("ponta a ponta: contra os 11 kits e 323 templates reais, o índice tem 11 entradas e busca por uma categoria real devolve pelo menos 1 kit", async () => {
  compile(["src/lib/templates.ts", "src/lib/kits.ts"]);
  const { getAllTemplates } = requireCompiled("src/lib/templates.ts");
  const { getAllKits } = requireCompiled("src/lib/kits.ts");

  const index = buildCatalogSearchIndex(getAllKits(), getAllTemplates());
  assert.equal(index.length, 11);

  const result = filterCatalogSearchIndex(index, "advocacia");
  assert.ok(result.has("advogados"));
});
