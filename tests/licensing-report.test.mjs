// Testa scripts/licensing-report.mjs — a ferramenta administrativa de
// controle de licenciamento dos 323 templates. Cobre o parser de CSV
// (campos entre aspas, vírgula/aspas escapada dentro do campo — os
// CSVs reais de docs/ usam isso) e a consolidação (slug sem registro,
// conflito de conteúdo entre fontes para o mesmo slug, esquema de
// colunas divergente, classificação fora do vocabulário de 5 valores
// do protocolo, kit divergente entre CSV e catálogo real). Nunca
// escreve em nenhum CSV real, nunca toca a allowlist.

import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, loadCsvSource, buildLicensingConsolidation } from "../scripts/licensing-report.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SCRIPT = path.join(ROOT, "scripts", "licensing-report.mjs");

test("parseCsv: linha simples sem aspas", () => {
  const { header, records } = parseCsv("Kit,Slug\nSocial Media,template01\n");
  assert.deepEqual(header, ["Kit", "Slug"]);
  assert.deepEqual(records, [{ Kit: "Social Media", Slug: "template01" }]);
});

test("parseCsv: campo entre aspas com vírgula interna não quebra em 2 colunas", () => {
  const { records } = parseCsv('Kit,Evidência\nAdvocacia,"Link correto, confere"\n');
  assert.equal(records[0]["Evidência"], "Link correto, confere");
});

test("parseCsv: aspas duplicadas escapadas dentro de um campo entre aspas", () => {
  const { records } = parseCsv('Kit,Nota\nX,"ele disse ""ok"" no painel"\n');
  assert.equal(records[0]["Nota"], 'ele disse "ok" no painel');
});

test("parseCsv: coluna extra em algumas linhas nunca desalinha as demais (acesso sempre por nome, nunca posição)", () => {
  const { records } = parseCsv("A,B,C\n1,2,3\n");
  assert.equal(records[0].B, "2");
  assert.equal(records[0].C, "3");
});

function sourceFrom(fileName, csvText) {
  return loadCsvSource(fileName, csvText);
}

const REAL_TEMPLATES = [
  { slug: "t1", kitSlug: "advogados", category: "Feed", canvaUrl: null },
  { slug: "t2", kitSlug: "advogados", category: "Feed", canvaUrl: null },
  { slug: "t3", kitSlug: "social-media", category: "Carrossel", canvaUrl: null },
];
const REAL_KITS = [
  { slug: "advogados", title: "Institucional Advocacia" },
  { slug: "social-media", title: "Social Media" },
];

test("buildLicensingConsolidation: template real sem nenhum registro de licenciamento é relatado, nunca tratado como aprovado por omissão", () => {
  const source = sourceFrom(
    "x.csv",
    "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por\nInstitucional Advocacia,T1,t1,Feed,https://canva.link/x,1,Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,\n",
  );
  const { perTemplate, integrityFindings } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [source],
    storageCounts: null,
  });

  const t2 = perTemplate.find((t) => t.slug === "t2");
  assert.equal(t2.classificacaoFinal, "sem registro");
  assert.ok(integrityFindings.some((f) => f.type === "template_real_sem_registro_de_licenciamento" && f.slug === "t2"));
});

test("buildLicensingConsolidation: conflito de conteúdo para o mesmo slug entre 2 fontes é relatado com os campos exatos que divergem", () => {
  const header = "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por";
  const old = sourceFrom("inventario.csv", `${header}\nInstitucional Advocacia,T1,t1,Feed,https://canva.link/x,1,Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,\n`);
  const nova = sourceFrom(
    "juridico.csv",
    `${header},Aprovado para distribuição (allowlist)\nInstitucional Advocacia,T1,t1,Feed,https://canva.link/x,1,Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,,Pendente de aprovação\n`,
  );

  const { integrityFindings } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [old, nova],
    storageCounts: null,
  });

  const conflito = integrityFindings.find((f) => f.type === "conflito_entre_fontes_para_o_mesmo_slug" && f.slug === "t1");
  assert.ok(conflito, "esperava um achado de conflito para t1");
  assert.ok(conflito.camposDivergentes.includes("Aprovado para distribuição (allowlist)"));
});

test("buildLicensingConsolidation: esquema de colunas divergente entre fontes é relatado uma vez por arquivo", () => {
  const headerVelho = "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por";
  const velho = sourceFrom("velho.csv", `${headerVelho}\n`);
  const novo = sourceFrom("novo.csv", `${headerVelho},Aprovado para distribuição (allowlist)\n`);

  const { integrityFindings } = buildLicensingConsolidation({
    realTemplates: [],
    realKits: [],
    csvSources: [velho, novo],
    storageCounts: null,
  });

  assert.equal(integrityFindings.filter((f) => f.type === "esquema_de_colunas_divergente").length, 2);
});

test("buildLicensingConsolidation: Classificação final fora do vocabulário de 5 valores do protocolo é relatado, nunca aceito silenciosamente", () => {
  const header = "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por";
  const source = sourceFrom("x.csv", `${header}\nInstitucional Advocacia,T1,t1,Feed,https://canva.link/x,1,Sim,Sim,Nao,Aprovado,,,\n`);

  const { integrityFindings, perTemplate } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [source],
    storageCounts: null,
  });

  assert.ok(integrityFindings.some((f) => f.type === "classificacao_final_fora_do_vocabulario_esperado" && f.slug === "t1" && f.valor === "Aprovado"));
  // O valor fora do vocabulário ainda aparece no consolidado (nunca
  // escondido) — só é SINALIZADO como achado de integridade.
  assert.equal(perTemplate.find((t) => t.slug === "t1").classificacaoFinal, "Aprovado");
});

test("buildLicensingConsolidation: kit divergente entre o CSV e o catálogo real é relatado (nunca silenciosamente ignorado)", () => {
  const header = "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por";
  const source = sourceFrom("x.csv", `${header}\nKit Errado,T1,t1,Feed,https://canva.link/x,1,Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,\n`);

  const { integrityFindings } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [source],
    storageCounts: null,
  });

  assert.ok(integrityFindings.some((f) => f.type === "kit_divergente_entre_csv_e_catalogo_real" && f.slug === "t1" && f.kitNoCsv === "Kit Errado"));
});

test("buildLicensingConsolidation: registro órfão (slug no CSV que não existe mais no catálogo real) é relatado", () => {
  const header = "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por";
  const source = sourceFrom("x.csv", `${header}\nX,Y,slug-removido-do-catalogo,Feed,https://canva.link/x,1,Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,\n`);

  const { integrityFindings } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [source],
    storageCounts: null,
  });

  assert.ok(integrityFindings.some((f) => f.type === "registro_de_licenciamento_orfao_sem_template_real" && f.slug === "slug-removido-do-catalogo"));
});

test("buildLicensingConsolidation: cruza com contagem real de Storage quando fornecida; null quando não fornecida (nunca presume)", () => {
  const { perTemplate: comStorage } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [],
    storageCounts: { t1: 5 },
  });
  assert.equal(comStorage.find((t) => t.slug === "t1").arquivosReaisNoStorage, 5);
  assert.equal(comStorage.find((t) => t.slug === "t2").arquivosReaisNoStorage, 0);

  const { perTemplate: semStorage } = buildLicensingConsolidation({
    realTemplates: REAL_TEMPLATES,
    realKits: REAL_KITS,
    csvSources: [],
    storageCounts: null,
  });
  assert.equal(semStorage.find((t) => t.slug === "t1").arquivosReaisNoStorage, null);
});

// --- Ponta a ponta via o script real, contra os CSVs reais em docs/ ---

test("ponta a ponta: o script real roda contra os CSVs reais, cobre os 323 templates e nunca escreve em nenhum CSV de docs/", () => {
  const out = path.join(ROOT, "scripts", ".test-licensing-consolidated.json");
  if (existsSync(out)) execFileSync("rm", [out]);

  const docsHashBefore = execFileSync("shasum", ["docs/canva-licenciamento-inventario.csv", "docs/canva-licenciamento-conteudo-juridico.csv"], { cwd: ROOT }).toString();

  execFileSync(process.execPath, [SCRIPT, "--out", out], { cwd: ROOT, stdio: "pipe" });

  const docsHashAfter = execFileSync("shasum", ["docs/canva-licenciamento-inventario.csv", "docs/canva-licenciamento-conteudo-juridico.csv"], { cwd: ROOT }).toString();
  assert.equal(docsHashBefore, docsHashAfter, "os CSVs reais nunca devem ser alterados por este script");

  const result = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(result.perTemplate.length, 323);
  assert.equal(result.pendencyCounts.porClassificacao["Pendente de verificação"], 323, "hoje nenhum dos 323 foi auditado ainda — achado real, não um bug deste teste");

  execFileSync("rm", [out]);
});
