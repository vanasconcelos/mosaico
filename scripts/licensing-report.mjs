#!/usr/bin/env node
// Ferramenta administrativa de SOMENTE LEITURA sobre o controle de
// licenciamento dos 323 templates reais. Nunca conecta a nenhum banco,
// nunca escreve em nenhum dos CSVs de auditoria
// (docs/canva-licenciamento-*.csv), nunca toca a allowlist de
// distribuição (src/lib/server/distribution-allowlist.ts) e nunca
// classifica ou aprova nada por conta própria — cada campo exibido é
// lido literalmente do que já está registrado pela Ana nos CSVs; um
// slug sem registro aparece como "sem registro", nunca como aprovado
// por omissão.
//
// O que este script FAZ:
//   1. Carrega os 323 templates reais (src/lib/templates.ts) e os 11
//      kits reais (src/lib/kits.ts) — a mesma fonte usada pelo site.
//   2. Carrega todos os CSVs de licenciamento em docs/ (o inventário
//      mestre de 323 linhas + os 4 arquivos de trabalho por categoria),
//      com um parser de CSV genérico por nome de coluna — nunca por
//      posição fixa — para não quebrar quando uma coluna nova aparece
//      (ex.: "Aprovado para distribuição (allowlist)", hoje presente só
//      em canva-licenciamento-conteudo-juridico.csv).
//   3. Cruza cada um dos 323 slugs reais com seu(s) registro(s) de
//      licenciamento, e relata PRECISAMENTE qualquer problema de
//      integridade (slug sem registro, registro duplicado/conflitante
//      entre o inventário mestre e o arquivo de trabalho da categoria,
//      esquema de colunas divergente entre arquivos).
//   4. Opcionalmente cruza com uma contagem real de arquivos no
//      Supabase Storage (--storage-counts <arquivo.json>, formato
//      { slug: contagem }) — nunca presume essa contagem quando não
//      fornecida.
//   5. Gera um relatório de pendências por classificação e por decisão
//      de aprovação, e um JSON consolidado (--out, default
//      scripts/licensing-consolidated.json, git-ignorado) para uso
//      posterior por uma tela administrativa.
//
// O que este script NUNCA faz: aprovar, classificar, inferir
// licenciamento, alterar qualquer CSV, alterar a allowlist, inventar
// evidência.
//
// Uso: node scripts/licensing-report.mjs [--storage-counts arq.json] [--out arq.json]

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, requireCompiled } from "../tests/helpers/compile.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT, "docs");
const DEFAULT_OUT = path.join(__dirname, "licensing-consolidated.json");

const CSV_FILES = [
  "canva-licenciamento-inventario.csv",
  "canva-licenciamento-apresentacoes.csv",
  "canva-licenciamento-carrossel.csv",
  "canva-licenciamento-feed.csv",
  "canva-licenciamento-conteudo-juridico.csv",
];

const VALID_CLASSIFICACOES = new Set([
  "Pendente de verificação",
  "Pro confirmado",
  "Gratuito confirmado",
  "Misto",
  "Não verificável",
]);

/**
 * Parser de CSV genérico por nome de coluna (suporta campos entre
 * aspas com vírgula/aspas escapada interna, formato RFC4180 — os CSVs
 * reais de docs/ usam aspas em pelo menos 1 dos 5 arquivos). Nunca
 * assume posição fixa de coluna: cada linha é devolvida como um objeto
 * `{ [cabeçalho]: valor }`, então uma coluna nova (ex.: "Aprovado para
 * distribuição") simplesmente aparece nas linhas do arquivo que já a
 * tem, e fica `undefined` nas linhas de arquivos que ainda não têm —
 * nunca desalinha as demais colunas.
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
      continue;
    }
    if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      pushField();
    } else if (c === "\n") {
      if (field.endsWith("\r")) field = field.slice(0, -1);
      pushRow();
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) pushRow();

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0] === ""));
  if (nonEmptyRows.length === 0) return { header: [], records: [] };

  const header = nonEmptyRows[0];
  const records = nonEmptyRows.slice(1).map((r) => {
    const obj = {};
    header.forEach((col, idx) => {
      obj[col] = r[idx] ?? "";
    });
    return obj;
  });
  return { header, records };
}

/**
 * Carrega e identifica cada registro pelo campo "Slug" — nunca por
 * posição na linha. `sourceFile` fica anexado a cada registro para que
 * qualquer conflito entre arquivos possa ser relatado apontando
 * exatamente onde cada versão divergente vive.
 */
export function loadCsvSource(fileName, text) {
  const { header, records } = parseCsv(text);
  return {
    fileName,
    header,
    hasApprovalColumn: header.includes("Aprovado para distribuição (allowlist)"),
    records: records.map((r) => ({ ...r, __sourceFile: fileName })),
  };
}

/**
 * Consolida os 323 templates reais com os registros de licenciamento
 * carregados de todas as fontes CSV, cruza com a contagem real de
 * arquivos no Storage (quando fornecida) e produz: 1 linha por
 * template real (`perTemplate`), uma contagem de pendências por
 * classificação/decisão (`pendencyCounts`), e uma lista de achados de
 * integridade (`integrityFindings`) — nunca uma conclusão de
 * licenciamento, só fatos observáveis nos dados.
 */
export function buildLicensingConsolidation({ realTemplates, realKits, csvSources, storageCounts }) {
  const kitTitleBySlug = new Map(realKits.map((k) => [k.slug, k.title]));
  const integrityFindings = [];

  // slug -> [ {fileName, record} ]
  const recordsBySlug = new Map();
  for (const source of csvSources) {
    for (const record of source.records) {
      const slug = (record["Slug"] ?? "").trim();
      if (!slug) {
        integrityFindings.push({
          type: "linha_sem_slug",
          fonte: source.fileName,
          detail: JSON.stringify(record),
        });
        continue;
      }
      if (!recordsBySlug.has(slug)) recordsBySlug.set(slug, []);
      recordsBySlug.get(slug).push({ fileName: source.fileName, record });
    }
  }

  // Esquema divergente entre arquivos — relatado uma vez por arquivo,
  // não por linha.
  const schemaByFile = new Map(csvSources.map((s) => [s.fileName, s.header.join("|")]));
  const distinctSchemas = new Set(schemaByFile.values());
  if (distinctSchemas.size > 1) {
    for (const source of csvSources) {
      integrityFindings.push({
        type: "esquema_de_colunas_divergente",
        fonte: source.fileName,
        detail: source.hasApprovalColumn
          ? "colunas novas presentes (inclui 'Aprovado para distribuição')"
          : "esquema antigo — sem coluna de decisão de aprovação ainda",
      });
    }
  }

  const realSlugs = new Set(realTemplates.map((t) => t.slug));

  const perTemplate = realTemplates.map((template) => {
    const entries = recordsBySlug.get(template.slug) ?? [];
    if (entries.length === 0) {
      integrityFindings.push({ type: "template_real_sem_registro_de_licenciamento", slug: template.slug });
    }

    // Prefere a entrada com o esquema mais novo (tem a coluna de
    // decisão de aprovação) como "efetiva" quando há mais de uma —
    // nunca silenciosamente: toda divergência de conteúdo entre
    // entradas é reportada como achado, mesmo quando uma é escolhida
    // como efetiva.
    let effective = entries[0] ?? null;
    for (const e of entries) {
      const sourceHasApproval = CSV_FILES.includes(e.fileName) && e.record["Aprovado para distribuição (allowlist)"] !== undefined;
      if (sourceHasApproval) effective = e;
    }

    if (entries.length > 1) {
      // Compara todo campo presente em pelo menos uma das entradas
      // (nunca só Classificação final/Páginas) — foi exatamente uma
      // divergência num campo "secundário" (Evidência/Data/Conferido
      // por preenchidos no arquivo de trabalho da categoria, ainda em
      // branco no inventário mestre) que motivou ampliar esta
      // verificação: comparar só 2 campos deixaria passar em silêncio
      // um inventário mestre defasado em relação ao arquivo de
      // trabalho real.
      const camposComparaveis = new Set();
      for (const e of entries) {
        for (const campo of Object.keys(e.record)) {
          if (campo !== "__sourceFile") camposComparaveis.add(campo);
        }
      }
      const camposDivergentes = [...camposComparaveis].filter((campo) => {
        const valores = new Set(entries.map((e) => (e.record[campo] ?? "").trim()));
        return valores.size > 1;
      });
      if (camposDivergentes.length > 0) {
        integrityFindings.push({
          type: "conflito_entre_fontes_para_o_mesmo_slug",
          slug: template.slug,
          fontes: entries.map((e) => e.fileName),
          camposDivergentes,
        });
      }
    }

    const record = effective?.record ?? null;
    const classificacaoFinal = record?.["Classificação final"]?.trim() || null;
    if (classificacaoFinal && !VALID_CLASSIFICACOES.has(classificacaoFinal)) {
      integrityFindings.push({
        type: "classificacao_final_fora_do_vocabulario_esperado",
        slug: template.slug,
        valor: classificacaoFinal,
      });
    }

    const kitTituloReal = template.kitSlug ? kitTitleBySlug.get(template.kitSlug) ?? null : null;
    if (record && kitTituloReal && record["Kit"] && record["Kit"].trim() !== kitTituloReal) {
      integrityFindings.push({
        type: "kit_divergente_entre_csv_e_catalogo_real",
        slug: template.slug,
        kitNoCsv: record["Kit"],
        kitReal: kitTituloReal,
      });
    }

    const arquivosReaisNoStorage = storageCounts ? storageCounts[template.slug] ?? 0 : null;

    return {
      slug: template.slug,
      kitSlug: template.kitSlug,
      kitTitulo: kitTituloReal,
      categoria: template.category,
      canvaUrl: template.canvaUrl,
      paginasDeclaradasNoCsv: record?.["Quantidade de páginas"]?.trim() || null,
      arquivosReaisNoStorage,
      classificacaoFinal: classificacaoFinal ?? "sem registro",
      decisaoDeAprovacao: record?.["Aprovado para distribuição (allowlist)"]?.trim() || "esquema desta fonte ainda não tem esta coluna",
      evidenciaOuObservacao: record?.["Evidência ou observação"]?.trim() || null,
      linkVerificado: record?.["Link verificado / revisão visual (Ana)"]?.trim() || null,
      dataDaConferencia: record?.["Data da conferência"]?.trim() || null,
      conferidoPor: record?.["Conferido por"]?.trim() || null,
      fontesEncontradas: entries.map((e) => e.fileName),
    };
  });

  // Slugs que aparecem em algum CSV mas não existem mais no catálogo
  // real — útil para detectar registros órfãos (template removido,
  // slug renomeado, etc.).
  for (const slug of recordsBySlug.keys()) {
    if (!realSlugs.has(slug)) {
      integrityFindings.push({ type: "registro_de_licenciamento_orfao_sem_template_real", slug });
    }
  }

  const pendencyCounts = { porClassificacao: {}, porDecisao: {} };
  for (const t of perTemplate) {
    pendencyCounts.porClassificacao[t.classificacaoFinal] = (pendencyCounts.porClassificacao[t.classificacaoFinal] ?? 0) + 1;
    pendencyCounts.porDecisao[t.decisaoDeAprovacao] = (pendencyCounts.porDecisao[t.decisaoDeAprovacao] ?? 0) + 1;
  }

  return { perTemplate, pendencyCounts, integrityFindings };
}

function main() {
  const args = process.argv.slice(2);
  const storageCountsIdx = args.indexOf("--storage-counts");
  const outIdx = args.indexOf("--out");
  const storageCountsPath = storageCountsIdx >= 0 ? args[storageCountsIdx + 1] : null;
  const outPath = outIdx >= 0 ? path.resolve(args[outIdx + 1]) : DEFAULT_OUT;

  compile(["src/lib/templates.ts", "src/lib/kits.ts"]);
  const { getAllTemplates } = requireCompiled("src/lib/templates.ts");
  const { getAllKits } = requireCompiled("src/lib/kits.ts");

  const csvSources = CSV_FILES.filter((f) => existsSync(path.join(DOCS_DIR, f))).map((f) =>
    loadCsvSource(f, readFileSync(path.join(DOCS_DIR, f), "utf8")),
  );

  let storageCounts = null;
  if (storageCountsPath) {
    if (!existsSync(storageCountsPath)) {
      console.error(`Arquivo de contagem de Storage não encontrado: ${storageCountsPath}. Rodando sem cruzamento de Storage.`);
    } else {
      storageCounts = JSON.parse(readFileSync(storageCountsPath, "utf8"));
    }
  }

  const { perTemplate, pendencyCounts, integrityFindings } = buildLicensingConsolidation({
    realTemplates: getAllTemplates(),
    realKits: getAllKits(),
    csvSources,
    storageCounts,
  });

  console.log(`Templates reais: ${perTemplate.length} | Fontes CSV carregadas: ${csvSources.length}`);
  console.log("\n=== Pendências por classificação (elementos Pro/gratuito/próprio) ===");
  console.table(pendencyCounts.porClassificacao);
  console.log("\n=== Pendências por decisão de aprovação para distribuição ===");
  console.table(pendencyCounts.porDecisao);

  console.log(`\n=== Achados de integridade: ${integrityFindings.length} ===`);
  const byType = {};
  for (const f of integrityFindings) byType[f.type] = (byType[f.type] ?? 0) + 1;
  console.table(byType);
  for (const f of integrityFindings.slice(0, 50)) {
    console.log(`  [${f.type}]`, JSON.stringify(f));
  }
  if (integrityFindings.length > 50) {
    console.log(`  ... e mais ${integrityFindings.length - 50} achado(s) (ver JSON completo em ${path.relative(ROOT, outPath)})`);
  }

  writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), perTemplate, pendencyCounts, integrityFindings }, null, 2), "utf8");
  console.log(`\nConsolidado completo salvo em: ${path.relative(ROOT, outPath)}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
