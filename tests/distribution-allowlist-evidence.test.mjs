// Testa scripts/validate-distribution-allowlist.mjs — a validação de
// evidência exigida pela proposta aprovada em 2026-11-30 ("proteção
// gradual e consistente dos 323 templates"). Usa diretórios de CSV
// sintéticos (nunca os reais de docs/) para exercitar os cenários de
// risco: evidência completa, campo faltando, CSV ausente/malformado
// (comportamento restritivo), e ausência de qualquer exceção para os
// 9 templates do lote-piloto.

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  CSV_FILES,
  loadCsvSourcesOrError,
  validateSlugEvidence,
  validateAllowlistEvidence,
} from "../scripts/validate-distribution-allowlist.mjs";

const HEADER =
  "Kit,Nome do template,Slug,Categoria,Link editável do Canva,Quantidade de páginas,Link verificado / revisão visual (Ana),Elementos Pro identificados?,Elementos gratuitos identificados?,Elementos próprios/externos?,Classificação final,Evidência ou observação,Data da conferência,Conferido por,Aprovado para distribuição (allowlist)";

function rowComEvidenciaCompleta(slug) {
  return `X,Y,${slug},Feed,https://canva.link/x,1,Link correto,Gratuito confirmado,Gratuito confirmado,Gratuito confirmado,Gratuito confirmado,"Verificado elemento a elemento",2026-11-30,Ana,Aprovado`;
}

function rowSemEvidencia(slug) {
  return `X,Y,${slug},Feed,https://canva.link/x,1,Pendente,Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,,Pendente de aprovação`;
}

/** Cria um diretório temporário com os 5 CSVs — 1 linha (dada) no
 * primeiro arquivo (`canva-licenciamento-inventario.csv`), os outros 4
 * só com cabeçalho (nenhum template real neles neste teste). */
function makeDocsDir(rows) {
  const dir = mkdtempSync(path.join(tmpdir(), "mosaico-allowlist-evidence-"));
  for (const fileName of CSV_FILES) {
    const isMaster = fileName === "canva-licenciamento-inventario.csv";
    const content = isMaster ? [HEADER, ...rows].join("\n") + "\n" : HEADER + "\n";
    writeFileSync(path.join(dir, fileName), content, "utf8");
  }
  return dir;
}

test("validateSlugEvidence: evidência completa -> ok", () => {
  const record = {
    "Classificação final": "Gratuito confirmado",
    "Aprovado para distribuição (allowlist)": "Aprovado",
    "Evidência ou observação": "Verificado elemento a elemento",
    "Data da conferência": "2026-11-30",
    "Conferido por": "Ana",
  };
  assert.deepEqual(validateSlugEvidence(record), { ok: true, reasons: [] });
});

test("validateSlugEvidence: classificação ainda pendente -> inválido, motivo nomeado", () => {
  const record = {
    "Classificação final": "Pendente de verificação",
    "Aprovado para distribuição (allowlist)": "Aprovado",
    "Evidência ou observação": "x",
    "Data da conferência": "2026-11-30",
    "Conferido por": "Ana",
  };
  const result = validateSlugEvidence(record);
  assert.equal(result.ok, false);
  assert.ok(result.reasons.some((r) => r.includes("Classificação final não concluída")));
});

test("validateSlugEvidence: classificação concluída mas decisão de aprovação ainda 'Pendente de aprovação' -> inválido", () => {
  const record = {
    "Classificação final": "Gratuito confirmado",
    "Aprovado para distribuição (allowlist)": "Pendente de aprovação",
    "Evidência ou observação": "x",
    "Data da conferência": "2026-11-30",
    "Conferido por": "Ana",
  };
  const result = validateSlugEvidence(record);
  assert.equal(result.ok, false);
  assert.ok(result.reasons.some((r) => r.includes('não é "Aprovado"')));
});

test("validateSlugEvidence: falta Evidência/Data/Conferido por -> inválido, cada ausência nomeada", () => {
  const record = {
    "Classificação final": "Gratuito confirmado",
    "Aprovado para distribuição (allowlist)": "Aprovado",
    "Evidência ou observação": "",
    "Data da conferência": "",
    "Conferido por": "",
  };
  const result = validateSlugEvidence(record);
  assert.equal(result.ok, false);
  assert.equal(result.reasons.length, 3);
});

test("validateSlugEvidence: nenhum registro encontrado -> inválido, nunca aprovado por omissão", () => {
  assert.deepEqual(validateSlugEvidence(undefined), {
    ok: false,
    reasons: ["nenhum registro de licenciamento encontrado para este slug"],
  });
});

test("validateAllowlistEvidence: slug com evidência completa -> válido", () => {
  const dir = makeDocsDir([rowComEvidenciaCompleta("slug-aprovado")]);
  try {
    const result = validateAllowlistEvidence(["slug-aprovado"], dir);
    assert.equal(result.ok, true);
    assert.deepEqual(result.valid, ["slug-aprovado"]);
    assert.equal(result.invalid.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateAllowlistEvidence: slug sem evidência -> inválido, allowlist inteira reprovada", () => {
  const dir = makeDocsDir([rowSemEvidencia("slug-pendente")]);
  try {
    const result = validateAllowlistEvidence(["slug-pendente"], dir);
    assert.equal(result.ok, false);
    assert.equal(result.valid.length, 0);
    assert.equal(result.invalid[0].slug, "slug-pendente");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateAllowlistEvidence: comportamento restritivo quando um CSV está AUSENTE — toda a allowlist é reprovada, nunca 'sem erro, deve estar ok'", () => {
  const dir = makeDocsDir([rowComEvidenciaCompleta("slug-aprovado")]);
  try {
    rmSync(path.join(dir, "canva-licenciamento-feed.csv"));
    const result = validateAllowlistEvidence(["slug-aprovado"], dir);
    assert.equal(result.ok, false);
    assert.ok(result.csvError.includes("ausente"));
    assert.equal(result.valid.length, 0);
    assert.equal(result.invalid[0].slug, "slug-aprovado");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateAllowlistEvidence: comportamento restritivo quando falta uma coluna esperada (CSV desatualizado/malformado)", () => {
  const dir = makeDocsDir([rowComEvidenciaCompleta("slug-aprovado")]);
  try {
    const headerSemColuna = HEADER.replace(",Aprovado para distribuição (allowlist)", "");
    writeFileSync(
      path.join(dir, "canva-licenciamento-inventario.csv"),
      `${headerSemColuna}\n`,
      "utf8",
    );
    const result = loadCsvSourcesOrError(dir);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("Aprovado para distribuição"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateAllowlistEvidence: allowlist vazia -> sempre ok, mesmo com CSV ausente (nada para validar, nada bloqueado)", () => {
  const dir = makeDocsDir([]);
  try {
    rmSync(path.join(dir, "canva-licenciamento-carrossel.csv"));
    const result = validateAllowlistEvidence([], dir);
    assert.equal(result.ok, true);
    assert.equal(result.valid.length, 0);
    assert.equal(result.invalid.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sem exceção para o lote-piloto: um slug de 'Documento N' (lote-piloto) sem evidência completa é reprovado exatamente como qualquer outro", () => {
  // "Link verificado" preenchido (conferência de IDENTIDADE, já
  // concluída para os 9) não é evidência de LICENCIAMENTO — o teste
  // confirma que isso, por si só, nunca aprova o slug.
  const rows = [
    `Institucional Advocacia,Documento 1,contrato-honorarios-advocaticios,Conteúdo Jurídico,https://canva.link/x,3,"Link correto, conferido",Pendente de verificação,Pendente de verificação,Pendente de verificação,Pendente de verificação,,,,Pendente de aprovação`,
  ];
  const dir = makeDocsDir(rows);
  try {
    const result = validateAllowlistEvidence(["contrato-honorarios-advocaticios"], dir);
    assert.equal(result.ok, false);
    assert.equal(result.invalid[0].slug, "contrato-honorarios-advocaticios");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- Ponta a ponta contra os CSVs reais e a allowlist real ---

/**
 * Hoje os 5 CSVs reais em `docs/` ainda não têm a coluna "Aprovado
 * para distribuição (allowlist)" (ela nasce junto da auditoria de
 * licenciamento, uma frente de trabalho separada, em andamento) — o
 * comportamento restritivo do validador marca isso como `csvError`,
 * nunca como "sem erro, deve estar tudo bem". Mesmo assim, com a
 * allowlist vazia (nenhum slug pra validar), o resultado continua `ok:
 * true` — é exatamente esse par (erro real registrado + build nunca
 * bloqueado por um catálogo vazio) que este teste trava contra os
 * arquivos reais, não um estado hipotético.
 */
test("ponta a ponta: contra os CSVs reais em docs/ e a allowlist real (hoje vazia) -> ok trivialmente, mesmo com os CSVs ainda sem a coluna da auditoria de licenciamento (frente separada, em andamento)", async () => {
  const { compile, requireCompiled } = await import("./helpers/compile.mjs");
  compile(["src/lib/server/distribution-allowlist.ts"]);
  const { getDistributionAllowlistSlugs } = requireCompiled("src/lib/server/distribution-allowlist.ts");
  const realDocsDir = path.join(path.dirname(path.dirname(new URL(import.meta.url).pathname)), "docs");

  const allowlistSlugs = getDistributionAllowlistSlugs();
  assert.equal(allowlistSlugs.length, 0, "achado real: a allowlist continua vazia — nenhum dos 323 templates foi aprovado ainda");

  const result = validateAllowlistEvidence(allowlistSlugs, realDocsDir);
  assert.equal(result.ok, true, "lista vazia nunca bloqueia o build, mesmo com os CSVs reportando erro");
  assert.ok(
    typeof result.csvError === "string" && result.csvError.includes("Aprovado para distribuição (allowlist)"),
    "achado real de hoje: os 5 CSVs ainda não têm essa coluna (auditoria de licenciamento em andamento, frente separada) — registrado aqui pra este teste falhar sozinho, nunca silenciosamente, no dia em que a coluna existir e a mensagem puder ser simplificada",
  );
});
