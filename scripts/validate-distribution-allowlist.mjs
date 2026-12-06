#!/usr/bin/env node
// Validação de evidência da allowlist de distribuição — implementa a
// proposta técnica aprovada em 2026-11-30 ("proteção gradual e
// consistente dos 323 templates"). Nunca decide por conta própria se
// um template está aprovado — só verifica, para cada slug JÁ presente
// em `src/lib/server/distribution-allowlist.ts`, se existe evidência
// suficiente registrada nos CSVs de licenciamento (`docs/`) para
// justificar essa presença.
//
// Comportamento restritivo, de propósito (item 1 da proposta): se
// qualquer um dos 5 CSVs estiver ausente, sem a coluna esperada, ou
// malformado, NENHUM slug da allowlist é considerado válido — a falha
// de leitura nunca é tratada como "não encontrei problema, deve estar
// tudo bem". Isso nunca grava nem altera nada — só lê e relata.
//
// Nenhuma exceção para os 9 templates do lote-piloto: a mesma regra de
// evidência (classificação concluída + "Aprovado" + evidência/data/
// responsável preenchidos) vale para qualquer slug, sem lista especial.
//
// Uso: node scripts/validate-distribution-allowlist.mjs
// Saída: código de saída 0 só se TODOS os slugs da allowlist (hoje,
// nenhum) tiverem evidência completa; 1 caso contrário.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCsvSource } from "./licensing-report.mjs";
import { compile, requireCompiled } from "../tests/helpers/compile.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT, "docs");

export const CSV_FILES = [
  "canva-licenciamento-inventario.csv",
  "canva-licenciamento-apresentacoes.csv",
  "canva-licenciamento-carrossel.csv",
  "canva-licenciamento-feed.csv",
  "canva-licenciamento-conteudo-juridico.csv",
];

const REQUIRED_COLUMNS = [
  "Slug",
  "Classificação final",
  "Evidência ou observação",
  "Data da conferência",
  "Conferido por",
  "Aprovado para distribuição (allowlist)",
];

/** Único vocabulário aceito como "classificação concluída" — nunca
 * "Pendente de verificação" nem "Não verificável" (protocolo em
 * docs/canva-protocolo-auditoria-manual.md, seção 2). */
const CONCLUDED_CLASSIFICATIONS = new Set(["Pro confirmado", "Gratuito confirmado", "Misto"]);

/**
 * Lê os 5 CSVs a partir de um diretório (normalmente `docs/`, mas
 * injetável nos testes). Nunca lança — devolve `{ ok: false, error }`
 * pra qualquer ausência, coluna faltando ou falha de leitura, pra quem
 * chama poder aplicar o comportamento restritivo sem precisar de
 * try/catch próprio.
 */
export function loadCsvSourcesOrError(docsDir) {
  const sources = [];
  for (const fileName of CSV_FILES) {
    const filePath = path.join(docsDir, fileName);
    if (!existsSync(filePath)) {
      return { ok: false, error: `arquivo ausente: ${fileName}` };
    }
    let text;
    try {
      text = readFileSync(filePath, "utf8");
    } catch (err) {
      return { ok: false, error: `falha ao ler ${fileName}: ${err.message}` };
    }
    let source;
    try {
      source = loadCsvSource(fileName, text);
    } catch (err) {
      return { ok: false, error: `CSV inválido em ${fileName}: ${err.message}` };
    }
    for (const column of REQUIRED_COLUMNS) {
      if (!source.header.includes(column)) {
        return { ok: false, error: `coluna "${column}" ausente em ${fileName}` };
      }
    }
    sources.push(source);
  }
  return { ok: true, sources };
}

/** slug -> registro de licenciamento (o primeiro encontrado; a
 * reconciliação entre inventário mestre e arquivos de categoria já é
 * garantida por scripts/reconcile-licensing-csv.mjs — esta função não
 * reconfere isso, só consolida pra validação da allowlist). */
export function buildEvidenceBySlug(sources) {
  const map = new Map();
  for (const source of sources) {
    for (const record of source.records) {
      const slug = (record["Slug"] ?? "").trim();
      if (slug && !map.has(slug)) map.set(slug, record);
    }
  }
  return map;
}

/**
 * Valida 1 registro de licenciamento — nunca por inferência, cada
 * condição é checada e nomeada separadamente, pra um achado nunca ser
 * só "inválido" sem dizer exatamente o quê.
 */
export function validateSlugEvidence(record) {
  if (!record) {
    return { ok: false, reasons: ["nenhum registro de licenciamento encontrado para este slug"] };
  }
  const reasons = [];

  const classificacao = (record["Classificação final"] ?? "").trim();
  if (!CONCLUDED_CLASSIFICATIONS.has(classificacao)) {
    reasons.push(`Classificação final não concluída: "${classificacao || "(vazio)"}"`);
  }

  const aprovacao = (record["Aprovado para distribuição (allowlist)"] ?? "").trim();
  if (aprovacao !== "Aprovado") {
    reasons.push(`Aprovado para distribuição não é "Aprovado": "${aprovacao || "(vazio)"}"`);
  }

  if (!(record["Evidência ou observação"] ?? "").trim()) reasons.push("Evidência ou observação vazia");
  if (!(record["Data da conferência"] ?? "").trim()) reasons.push("Data da conferência vazia");
  if (!(record["Conferido por"] ?? "").trim()) reasons.push("Conferido por vazio");

  return { ok: reasons.length === 0, reasons };
}

/**
 * Valida TODOS os slugs já presentes na allowlist contra os CSVs.
 * Comportamento restritivo (item 1 da proposta): se os CSVs não
 * puderem ser lidos, TODOS os slugs recebidos são marcados inválidos —
 * nunca "sem erro, então deve estar certo".
 */
export function validateAllowlistEvidence(allowlistSlugs, docsDir) {
  const loaded = loadCsvSourcesOrError(docsDir);
  if (!loaded.ok) {
    return {
      ok: allowlistSlugs.length === 0,
      csvError: loaded.error,
      valid: [],
      invalid: allowlistSlugs.map((slug) => ({ slug, reasons: [`CSVs de licenciamento indisponíveis: ${loaded.error}`] })),
    };
  }

  const evidenceBySlug = buildEvidenceBySlug(loaded.sources);
  const valid = [];
  const invalid = [];
  for (const slug of allowlistSlugs) {
    const result = validateSlugEvidence(evidenceBySlug.get(slug));
    if (result.ok) valid.push(slug);
    else invalid.push({ slug, reasons: result.reasons });
  }
  return { ok: invalid.length === 0, valid, invalid };
}

function main() {
  compile(["src/lib/server/distribution-allowlist.ts"]);
  const { getDistributionAllowlistSlugs } = requireCompiled("src/lib/server/distribution-allowlist.ts");
  const allowlistSlugs = getDistributionAllowlistSlugs();

  console.log(`Slugs na allowlist de distribuição: ${allowlistSlugs.length}`);

  const result = validateAllowlistEvidence(allowlistSlugs, DOCS_DIR);

  if (result.csvError) {
    console.error(`BLOQUEADO — CSVs de licenciamento indisponíveis: ${result.csvError}`);
    console.error("Comportamento restritivo: nenhum slug pode ser considerado válido enquanto isso não for corrigido.");
  }

  console.log(`Válidos (evidência completa): ${result.valid.length}`);
  console.log(`Inválidos: ${result.invalid.length}`);
  for (const item of result.invalid) {
    console.log(`  [INVÁLIDO] ${item.slug}: ${item.reasons.join("; ")}`);
  }

  if (!result.ok) {
    console.error("\nFALHOU — existem slugs na allowlist sem evidência completa, ou os CSVs não puderam ser lidos.");
    process.exitCode = 1;
  } else {
    console.log("\nOK — todos os slugs da allowlist (se houver algum) têm evidência completa.");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
