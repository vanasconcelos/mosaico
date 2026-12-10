#!/usr/bin/env node
// Validação de evidência da allowlist de distribuição — reescrita em
// 2026-12-08 (docs/distribuicao-323-templates-proposta-tecnica.md),
// implementando a decisão comercial encerrada pela responsável em
// 2026-12-07 (docs/canva-content-license-parecer-comercial.md, seção 6-B):
// os 323 templates não exigem mais evidência de licenciamento preenchida
// individualmente, linha a linha, nos 5 CSVs — uma declaração única, em
// nível de projeto, datada e atribuída, passa a ser a evidência aceita.
//
// Versão anterior (até 2026-12-08): exigia, por slug, que a linha
// correspondente nos CSVs tivesse Classificação final concluída +
// Aprovado para distribuição = "Aprovado" + evidência/data/responsável
// preenchidos. Essa versão nunca releu os CSVs linha a linha para decidir
// se um slug pode entrar na allowlist — a auditoria individual
// (`docs/canva-licenciamento-*.csv`) continua existindo e sendo honesta
// sobre o que não foi verificado (ver `scripts/licensing-report.mjs`),
// só deixou de ser REQUISITO BLOQUEANTE para a allowlist.
//
// Comportamento restritivo, preservado (mesmo princípio da versão
// anterior): se a declaração estiver ausente, malformada ou incompleta,
// NENHUM slug da allowlist é considerado válido. Isso nunca grava nem
// altera nada — só lê e relata.
//
// Nenhuma exceção por slug: todo slug precisa (a) corresponder a um
// template real do catálogo e (b) pertencer a um kit dentro do escopo
// declarado — nunca aprovado por omissão, nunca um slug inventado.
//
// Uso: node scripts/validate-distribution-allowlist.mjs
// Saída: código de saída 0 só se TODOS os slugs da allowlist (hoje,
// nenhum) estiverem dentro do escopo da declaração; 1 caso contrário.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, requireCompiled } from "../tests/helpers/compile.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT, "docs");
export const DEFAULT_DECLARATION_PATH = path.join(DOCS_DIR, "declaracao-licenciamento-323-templates.json");

/**
 * Lê e valida a estrutura da declaração de licenciamento em nível de
 * projeto. Nunca lança — devolve `{ ok: false, error }` pra qualquer
 * ausência, JSON inválido ou campo obrigatório faltando, pra quem chama
 * poder aplicar o comportamento restritivo sem precisar de try/catch
 * próprio. Nunca aceita uma declaração sem responsável, data, escopo
 * (com pelo menos 1 kit) ou pelo menos 1 item em "declaracoes".
 */
export function loadDeclarationOrError(declarationPath) {
  if (!existsSync(declarationPath)) {
    return { ok: false, error: `arquivo de declaração ausente: ${declarationPath}` };
  }
  let raw;
  try {
    raw = readFileSync(declarationPath, "utf8");
  } catch (err) {
    return { ok: false, error: `falha ao ler declaração: ${err.message}` };
  }
  let json;
  try {
    json = JSON.parse(raw);
  } catch (err) {
    return { ok: false, error: `declaração não é JSON válido: ${err.message}` };
  }
  for (const key of ["responsavel", "data", "escopo", "declaracoes", "referencia"]) {
    if (!json[key]) {
      return { ok: false, error: `campo obrigatório ausente na declaração: "${key}"` };
    }
  }
  if (!json.escopo.descricao || !Array.isArray(json.escopo.kits) || json.escopo.kits.length === 0) {
    return { ok: false, error: `escopo da declaração incompleto (precisa de "descricao" e ao menos 1 item em "kits")` };
  }
  // Achado 2 da auditoria independente de 2026-12-10: um array não-vazio
  // não é, por si só, evidência de conteúdo real — `[""]` passava antes
  // disto. Cada item precisa ser string e ter conteúdo além de espaços;
  // qualquer item inválido reprova a declaração INTEIRA (nunca filtra os
  // válidos e segue com o resto em silêncio).
  if (!Array.isArray(json.declaracoes) || json.declaracoes.length === 0) {
    return { ok: false, error: `declaração sem nenhum item em "declaracoes"` };
  }
  const itemInvalido = json.declaracoes.find((item) => typeof item !== "string" || item.trim() === "");
  if (itemInvalido !== undefined) {
    return { ok: false, error: `"declaracoes" contém um item inválido (precisa ser string não vazia): ${JSON.stringify(itemInvalido)}` };
  }
  return { ok: true, declaration: json };
}

/**
 * Valida 1 slug contra a declaração já carregada — nunca por inferência,
 * cada condição é checada e nomeada separadamente. Um slug só passa se
 * (a) corresponder a um template REAL do catálogo (`src/lib/templates.ts`,
 * nunca inventado) e (b) o kit desse template estiver dentro de
 * `escopo.kits` da declaração — isso é o que impede, por desenho, que um
 * dos cinco kits futuros (sem templates reais ainda) ou um slug digitado
 * errado entre pela allowlist.
 */
export function validateSlugAgainstDeclaration(slug, template, declaration) {
  const reasons = [];
  if (!template) {
    reasons.push("slug não corresponde a nenhum template real do catálogo");
    return { ok: false, reasons };
  }
  if (!template.kitSlug || !declaration.escopo.kits.includes(template.kitSlug)) {
    reasons.push(`kit "${template.kitSlug ?? "(nenhum)"}" fora do escopo declarado (${declaration.escopo.kits.join(", ")})`);
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Valida TODOS os slugs já presentes na allowlist contra a declaração.
 * Comportamento restritivo: se a declaração não puder ser lida/validada,
 * TODOS os slugs recebidos são marcados inválidos — nunca "sem erro,
 * então deve estar certo".
 */
export function validateAllowlistEvidence(allowlistSlugs, { declarationPath = DEFAULT_DECLARATION_PATH, realTemplates }) {
  const loaded = loadDeclarationOrError(declarationPath);
  if (!loaded.ok) {
    return {
      ok: allowlistSlugs.length === 0,
      declarationError: loaded.error,
      valid: [],
      invalid: allowlistSlugs.map((slug) => ({ slug, reasons: [`Declaração de licenciamento indisponível: ${loaded.error}`] })),
    };
  }

  const templatesBySlug = new Map(realTemplates.map((t) => [t.slug, t]));
  const valid = [];
  const invalid = [];
  for (const slug of allowlistSlugs) {
    const result = validateSlugAgainstDeclaration(slug, templatesBySlug.get(slug), loaded.declaration);
    if (result.ok) valid.push(slug);
    else invalid.push({ slug, reasons: result.reasons });
  }
  return { ok: invalid.length === 0, valid, invalid, declaration: loaded.declaration };
}

function main() {
  compile(["src/lib/server/distribution-allowlist.ts", "src/lib/templates.ts"]);
  const { getDistributionAllowlistSlugs } = requireCompiled("src/lib/server/distribution-allowlist.ts");
  const { getAllTemplates } = requireCompiled("src/lib/templates.ts");
  const allowlistSlugs = getDistributionAllowlistSlugs();

  console.log(`Slugs na allowlist de distribuição: ${allowlistSlugs.length}`);

  const result = validateAllowlistEvidence(allowlistSlugs, { realTemplates: getAllTemplates() });

  if (result.declarationError) {
    console.error(`BLOQUEADO — declaração de licenciamento indisponível: ${result.declarationError}`);
    console.error("Comportamento restritivo: nenhum slug pode ser considerado válido enquanto isso não for corrigido.");
  }

  console.log(`Válidos (dentro do escopo declarado): ${result.valid.length}`);
  console.log(`Inválidos: ${result.invalid.length}`);
  for (const item of result.invalid) {
    console.log(`  [INVÁLIDO] ${item.slug}: ${item.reasons.join("; ")}`);
  }

  if (!result.ok) {
    console.error("\nFALHOU — existem slugs na allowlist fora do escopo declarado, ou a declaração não pôde ser lida.");
    process.exitCode = 1;
  } else {
    console.log("\nOK — todos os slugs da allowlist (se houver algum) estão dentro do escopo declarado.");
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
