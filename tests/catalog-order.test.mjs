// Testa src/lib/catalog-order.ts — achado da revisão comercial
// (2026-11-30): a leitura real do catálogo vem do Supabase sem nenhum
// `ORDER BY`, e Postgres nunca garante ordem sem ele (confirmado com
// uma consulta real ao banco devolvendo "#13" antes de "#01" para o
// Kit Institucional Advocacia). Este arquivo prova que a ordenação
// aplicada em src/lib/catalog.ts corrige isso de forma numérica
// natural (1, 2, 3 … 10, 11, 12 — nunca 1, 10, 11, 12, 2, 3), sem
// inventar posição para nenhum template.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

compile(["src/lib/catalog-order.ts"]);
const { extractDisplayOrderNumber, sortTemplatesForDisplay } = requireCompiled("src/lib/catalog-order.ts");

test("extractDisplayOrderNumber: extrai o número de '...#NN' no fim do título", () => {
  assert.equal(extractDisplayOrderNumber("Carrossel — Social Media #07"), 7);
  assert.equal(extractDisplayOrderNumber("Feed — Institucional Advocacia #20"), 20);
});

test("extractDisplayOrderNumber: extrai o número de 'Documento N'", () => {
  assert.equal(extractDisplayOrderNumber("Documento 1"), 1);
  assert.equal(extractDisplayOrderNumber("Documento 8"), 8);
});

test("extractDisplayOrderNumber: null quando o título não tem nenhum número identificável — nunca inventa um", () => {
  assert.equal(extractDisplayOrderNumber("Apresentação de Resultados"), null);
  assert.equal(extractDisplayOrderNumber("Ficha de Anamnese Nutricional Esportiva"), null);
});

test("sortTemplatesForDisplay: ordem numérica NATURAL — 1,2,3...10,11,12, nunca alfabética (1,10,11,12,2,3)", () => {
  const input = [
    { title: "Carrossel — X #10" },
    { title: "Carrossel — X #2" },
    { title: "Carrossel — X #1" },
    { title: "Carrossel — X #12" },
    { title: "Carrossel — X #11" },
    { title: "Carrossel — X #3" },
  ];
  const result = sortTemplatesForDisplay(input).map((t) => t.title);
  assert.deepEqual(result, [
    "Carrossel — X #1",
    "Carrossel — X #2",
    "Carrossel — X #3",
    "Carrossel — X #10",
    "Carrossel — X #11",
    "Carrossel — X #12",
  ]);
});

test("sortTemplatesForDisplay: reproduz exatamente o achado real — banco devolvendo #13 antes de #01..#12 é corrigido", () => {
  const dbOrderReal = ["#13", "#01", "#02", "#03", "#04", "#05", "#06", "#07", "#08", "#09", "#10", "#11", "#12", "#14", "#15"].map(
    (n) => ({ title: `Carrossel — Institucional Advocacia ${n}` }),
  );
  const result = sortTemplatesForDisplay(dbOrderReal).map((t) => t.title.slice(-3));
  assert.deepEqual(result, ["#01", "#02", "#03", "#04", "#05", "#06", "#07", "#08", "#09", "#10", "#11", "#12", "#13", "#14", "#15"]);
});

test("sortTemplatesForDisplay: templates sem número ficam depois dos numerados, nunca misturados", () => {
  const input = [
    { title: "Apresentação de Resultados" },
    { title: "Carrossel — X #2" },
    { title: "Carrossel — X #1" },
    { title: "Briefing de Cliente" },
  ];
  const result = sortTemplatesForDisplay(input).map((t) => t.title);
  // Os 2 numerados sempre primeiro, em ordem numérica; os 2 sem número
  // depois, em ordem alfabética entre si (fallback estável, nunca
  // misturado com os números reais) — "Apresentação" < "Briefing".
  assert.deepEqual(result, ["Carrossel — X #1", "Carrossel — X #2", "Apresentação de Resultados", "Briefing de Cliente"]);
});

test("sortTemplatesForDisplay: nunca perde nem duplica nenhum template — mesma contagem e mesmo conjunto de títulos", () => {
  const input = [
    { title: "Carrossel — X #5" },
    { title: "Carrossel — X #1" },
    { title: "Apresentação Z" },
    { title: "Documento 2" },
    { title: "Documento 1" },
  ];
  const result = sortTemplatesForDisplay(input);
  assert.equal(result.length, input.length);
  assert.deepEqual(
    [...result.map((t) => t.title)].sort(),
    [...input.map((t) => t.title)].sort(),
  );
});

test("sortTemplatesForDisplay: preserva todos os outros campos do template, nunca só o título", () => {
  const input = [
    { title: "Carrossel — X #2", slug: "b", canvaUrl: "https://canva.link/b", category: "Carrossel" },
    { title: "Carrossel — X #1", slug: "a", canvaUrl: "https://canva.link/a", category: "Carrossel" },
  ];
  const result = sortTemplatesForDisplay(input);
  assert.deepEqual(result[0], { title: "Carrossel — X #1", slug: "a", canvaUrl: "https://canva.link/a", category: "Carrossel" });
  assert.deepEqual(result[1], { title: "Carrossel — X #2", slug: "b", canvaUrl: "https://canva.link/b", category: "Carrossel" });
});

// --- Ponta a ponta contra o catálogo real ---

/** Checa, para cada kit, que os números extraídos de cada agrupamento
 * (o grid denso "outros materiais", a pasta "Apresentação" e a pasta
 * "Conteúdo Jurídico" — as 3 camadas reais que `src/app/kits/[slug]/
 * page.tsx` e suas 2 sub-rotas renderizam) aparecem em ordem numérica
 * estritamente crescente. Mesmo agrupamento usado pelas páginas reais,
 * nunca um agrupamento inventado só para o teste. */
function assertKitGroupsInOrder(templates, kits) {
  for (const kit of kits) {
    const kitTemplates = templates.filter((t) => t.kitSlug === kit.slug);
    const grupos = {
      "outros materiais": kitTemplates.filter(
        (t) => t.category !== "Apresentação" && t.category !== "Conteúdo Jurídico",
      ),
      "Apresentação": kitTemplates.filter((t) => t.category === "Apresentação"),
      "Conteúdo Jurídico": kitTemplates.filter((t) => t.category === "Conteúdo Jurídico"),
    };
    for (const [grupoNome, lista] of Object.entries(grupos)) {
      const numbers = lista.map((t) => extractDisplayOrderNumber(t.title)).filter((n) => n !== null);
      for (let i = 1; i < numbers.length; i++) {
        assert.ok(
          numbers[i] > numbers[i - 1],
          `kit ${kit.slug} (${grupoNome}): esperava ${numbers[i]} > ${numbers[i - 1]} (template fora de ordem)`,
        );
      }
    }
  }
}

test("ponta a ponta (fallback estático): aplicado em src/lib/catalog.ts, getAllTemplates() devolve cada kit com seus templates numerados em ordem crescente — no grid denso, em Apresentação e em Conteúdo Jurídico", async () => {
  compile(["src/lib/catalog.ts", "src/lib/templates.ts", "src/lib/kits.ts"]);
  const { clearModuleCache, injectFakeModule } = await import("./helpers/compile.mjs");
  clearModuleCache();
  injectFakeModule("lib/server/catalog-db", {
    async getAllTemplatesFromDb() {
      return { status: "empty", data: [] };
    },
    async getAllKitsFromDb() {
      return { status: "empty", data: [] };
    },
    async getTemplateBySlugFromDb() {
      return { status: "empty", data: [] };
    },
  });
  const { getAllTemplates } = requireCompiled("src/lib/catalog.ts");
  const { getAllKits } = requireCompiled("src/lib/kits.ts");

  const templates = await getAllTemplates();
  const kits = await getAllKits();
  assertKitGroupsInOrder(templates, kits);
});

test("ponta a ponta (banco real, SEM ORDER BY): reproduz o achado de 2026-11-30 — o Supabase devolvendo os 323 templates numa ordem arbitrária (aqui, invertida) é corrigido pela mesma ordenação em src/lib/catalog.ts, nos 3 agrupamentos reais", async () => {
  compile(["src/lib/catalog.ts", "src/lib/templates.ts", "src/lib/kits.ts"]);
  const { clearModuleCache, injectFakeModule } = await import("./helpers/compile.mjs");
  clearModuleCache();

  // Catálogo real (estático) como base de dados — nunca inventado —,
  // só embaralhado (invertido) para simular exatamente o que o
  // Postgres sem ORDER BY devolveu de verdade (consulta real: "#13"
  // antes de "#01"). `status: "ok"` força o caminho do banco (nunca o
  // fallback estático), que é o caminho que serve o site hoje (323
  // templates já estão no Supabase remoto).
  compile(["src/lib/templates.ts", "src/lib/kits.ts"]);
  const staticTemplates = requireCompiled("src/lib/templates.ts").getAllTemplates();
  const staticKits = requireCompiled("src/lib/kits.ts").getAllKits();
  const embaralhados = [...staticTemplates].reverse();

  injectFakeModule("lib/server/catalog-db", {
    async getAllTemplatesFromDb() {
      return { status: "ok", data: embaralhados };
    },
    async getAllKitsFromDb() {
      return { status: "ok", data: staticKits };
    },
    async getTemplateBySlugFromDb() {
      return { status: "empty", data: [] };
    },
  });
  const { getAllTemplates, getAllKits } = requireCompiled("src/lib/catalog.ts");

  const templates = await getAllTemplates();
  const kits = await getAllKits();
  assert.equal(templates.length, staticTemplates.length);
  assertKitGroupsInOrder(templates, kits);
});
