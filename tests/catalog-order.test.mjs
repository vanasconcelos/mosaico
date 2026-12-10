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

test("sortTemplatesForDisplay: números duplicados dentro do mesmo grupo (não deveria acontecer nos dados reais, mas nunca lança nem produz ordem indefinida) -> ordem estável pela posição de entrada", () => {
  const input = [
    { title: "Carrossel — X #5" },
    { title: "Carrossel — X #3", slug: "primeiro-3" },
    { title: "Carrossel — X #3", slug: "segundo-3" },
    { title: "Carrossel — X #1" },
  ];
  const result = sortTemplatesForDisplay(input).map((t) => t.title + (t.slug ? `(${t.slug})` : ""));
  assert.deepEqual(result, [
    "Carrossel — X #1",
    "Carrossel — X #3(primeiro-3)",
    "Carrossel — X #3(segundo-3)",
    "Carrossel — X #5",
  ]);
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

/**
 * Auditoria individual, kit por kit (pedido explícito de 2026-12-06:
 * "não basta uma função de ordenação isolada" — verificar cada um dos
 * 11 kits, não só uma amostra). Para cada kit com conteúdo real, o
 * grupo "outros materiais" (Carrossel+Feed combinados — mesma fonte
 * de numeração, confirmado por consulta real ao Supabase) precisa ter
 * números SEM lacuna e SEM duplicata, de 1 até a contagem do grupo —
 * nunca "1, 2, 4" (lacuna) nem "1, 2, 2, 4" (duplicata). Isso audita
 * os DADOS reais (`src/lib/templates.ts`, espelho do Supabase — ver
 * src/lib/catalog-order.ts), não só o algoritmo de ordenação.
 */
test("auditoria individual: cada um dos 6 kits publicados tem sua sequência numerada (Carrossel+Feed) completa, de 1 até N, sem lacunas nem duplicatas", async () => {
  compile(["src/lib/templates.ts", "src/lib/kits.ts"]);
  const { getAllTemplates: getAllTemplatesStatic } = requireCompiled("src/lib/templates.ts");
  const { getAllKits: getAllKitsStatic } = requireCompiled("src/lib/kits.ts");

  const templates = getAllTemplatesStatic();
  const kits = getAllKitsStatic();

  const kitsComConteudo = kits.filter((kit) => templates.some((t) => t.kitSlug === kit.slug));
  // Achado real (consulta ao Supabase, 2026-12-06): exatamente 6 kits
  // publicados têm templates reais hoje — os outros 5 estão "em
  // preparação", sem nenhum template (nunca inventado aqui).
  assert.equal(kitsComConteudo.length, 6, "esperava exatamente 6 kits com conteúdo real hoje");

  for (const kit of kitsComConteudo) {
    const outros = templates.filter(
      (t) => t.kitSlug === kit.slug && t.category !== "Apresentação" && t.category !== "Conteúdo Jurídico",
    );
    const numeros = outros.map((t) => extractDisplayOrderNumber(t.title)).filter((n) => n !== null);
    assert.equal(numeros.length, outros.length, `kit ${kit.slug}: todo template do grid denso deveria ter número identificável`);

    const ordenados = [...numeros].sort((a, b) => a - b);
    const esperado = Array.from({ length: ordenados.length }, (_, i) => i + 1);
    assert.deepEqual(ordenados, esperado, `kit ${kit.slug}: esperava a sequência 1..${ordenados.length} sem lacunas/duplicatas, achou ${JSON.stringify(ordenados)}`);
  }
});

test("auditoria individual: os 5 kits em preparação não têm nenhum template real — nunca inventado para preencher a tabela", async () => {
  compile(["src/lib/templates.ts", "src/lib/kits.ts"]);
  const { getAllTemplates: getAllTemplatesStatic } = requireCompiled("src/lib/templates.ts");
  const { getAllKits: getAllKitsStatic } = requireCompiled("src/lib/kits.ts");

  const templates = getAllTemplatesStatic();
  const kits = getAllKitsStatic();
  const kitsSemConteudo = kits.filter((kit) => !templates.some((t) => t.kitSlug === kit.slug));

  assert.deepEqual(
    kitsSemConteudo.map((k) => k.slug).sort(),
    ["aesthetic", "biomedicina-estetica", "hof", "maquiadoras", "psicologia"],
  );
});

/**
 * "Diferenças entre Supabase e fallback" (pedido explícito de
 * 2026-12-06): os MESMOS dados reais, vindos pelos dois caminhos
 * (banco com `status: "ok"` vs fallback estático com `status:
 * "empty"`), precisam produzir EXATAMENTE a mesma ordem final — nunca
 * uma ordem diferente dependendo de qual fonte respondeu. Simula o
 * banco com uma ordem embaralhada diferente da anterior (shuffle
 * determinístico, não um reverse simples) para não repetir o mesmo
 * caso já testado acima.
 */
test("consistência Supabase vs. fallback: a mesma base de dados real, embaralhada de forma diferente vindo do banco, produz a MESMA ordem final do fallback estático", async () => {
  compile(["src/lib/catalog.ts", "src/lib/templates.ts", "src/lib/kits.ts"]);
  const { clearModuleCache, injectFakeModule } = await import("./helpers/compile.mjs");

  compile(["src/lib/templates.ts", "src/lib/kits.ts"]);
  const staticTemplates = requireCompiled("src/lib/templates.ts").getAllTemplates();
  const staticKits = requireCompiled("src/lib/kits.ts").getAllKits();

  // Shuffle determinístico (Fisher-Yates com seed fixa) — embaralha de
  // verdade, mas de forma reproduzível, nunca dependendo de Math.random
  // num teste.
  function shuffleComSeed(array, seed) {
    const result = [...array];
    let s = seed;
    const nextRandom = () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  const embaralhadosDiferente = shuffleComSeed(staticTemplates, 42);
  // Garante que o shuffle de fato embaralhou (não é um no-op por
  // coincidência) — senão o teste não provaria nada.
  assert.notDeepEqual(embaralhadosDiferente.map((t) => t.slug), staticTemplates.map((t) => t.slug));

  clearModuleCache();
  injectFakeModule("lib/server/catalog-db", {
    async getAllTemplatesFromDb() {
      return { status: "ok", data: embaralhadosDiferente };
    },
    async getAllKitsFromDb() {
      return { status: "ok", data: staticKits };
    },
    async getTemplateBySlugFromDb() {
      return { status: "empty", data: [] };
    },
  });
  const { getAllTemplates: getAllTemplatesViaBanco } = requireCompiled("src/lib/catalog.ts");
  const viaBanco = await getAllTemplatesViaBanco();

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
  const { getAllTemplates: getAllTemplatesViaFallback } = requireCompiled("src/lib/catalog.ts");
  const viaFallback = await getAllTemplatesViaFallback();

  // Compara POR KIT **E POR AGRUPAMENTO DE CATEGORIA** (grid denso /
  // Apresentação / Conteúdo Jurídico — os mesmos 3 grupos que
  // `assertKitGroupsInOrder` usa, exatamente o que as páginas reais
  // renderizam separadamente). Achado deste teste (debugado em
  // 2026-12-06): comparar o kit INTEIRO, sem separar por categoria,
  // falha por um motivo que não é um defeito — "Documento 1"
  // (Conteúdo Jurídico) e "Carrossel #01" (grid denso) do MESMO kit
  // compartilham o número extraído 1, então o desempate por posição de
  // entrada (`a.index - b.index`) legitimamente varia entre as duas
  // chamadas (ordem de entrada diferente). Isso nunca aparece pra
  // nenhum usuário real porque toda página já separa esses grupos
  // antes de renderizar — nenhuma página mistura Conteúdo Jurídico com
  // o grid denso. Dentro do MESMO grupo, porém, os números já são
  // únicos (confirmado por consulta real ao Supabase), então o
  // desempate nunca é alcançado e a ordem é 100% determinada pelo
  // número — por isso é essa comparação, por kit e por grupo, que
  // precisa ser idêntica.
  for (const kit of staticKits) {
    const grupos = (lista) => ({
      "outros materiais": lista.filter((t) => t.category !== "Apresentação" && t.category !== "Conteúdo Jurídico"),
      "Apresentação": lista.filter((t) => t.category === "Apresentação"),
      "Conteúdo Jurídico": lista.filter((t) => t.category === "Conteúdo Jurídico"),
    });
    const gruposBanco = grupos(viaBanco.filter((t) => t.kitSlug === kit.slug));
    const gruposFallback = grupos(viaFallback.filter((t) => t.kitSlug === kit.slug));
    for (const grupoNome of Object.keys(gruposBanco)) {
      assert.deepEqual(
        gruposBanco[grupoNome].map((t) => t.slug),
        gruposFallback[grupoNome].map((t) => t.slug),
        `kit ${kit.slug} (${grupoNome}): a ordem deveria ser idêntica entre o caminho do banco (embaralhado) e o fallback estático`,
      );
    }
  }
});
