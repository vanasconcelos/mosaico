// Testa scripts/validate-distribution-allowlist.mjs — reescrito em
// 2026-12-08 junto com o próprio script (docs/distribuicao-323-templates-
// proposta-tecnica.md): a evidência aceita deixou de ser 323 linhas de
// CSV e passou a ser uma única declaração de projeto
// (docs/declaracao-licenciamento-323-templates.json). Usa declarações
// sintéticas (nunca a real de docs/) para exercitar os cenários de
// risco: declaração ausente/malformada (comportamento restritivo), slug
// fora do escopo declarado, slug que não corresponde a nenhum template
// real, e ausência de qualquer exceção especial por slug.

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  loadDeclarationOrError,
  validateSlugAgainstDeclaration,
  validateAllowlistEvidence,
  DEFAULT_DECLARATION_PATH,
} from "../scripts/validate-distribution-allowlist.mjs";

const REAL_TEMPLATES = [
  { slug: "t1", kitSlug: "social-media" },
  { slug: "t2", kitSlug: "advogados" },
  { slug: "t3", kitSlug: "hof" }, // kit futuro, sem conteúdo real — nunca deveria estar no escopo
];

function declaracaoValida(overrides = {}) {
  return {
    responsavel: "Ana",
    data: "2026-12-07",
    origem: "teste",
    escopo: { descricao: "seis kits existentes", kits: ["social-media", "advogados"] },
    declaracoes: ["os templates usam só elementos gratuitos"],
    referencia: "docs/canva-content-license-parecer-comercial.md",
    ...overrides,
  };
}

function writeDeclaracao(obj) {
  const dir = mkdtempSync(path.join(tmpdir(), "mosaico-declaracao-"));
  const filePath = path.join(dir, "declaracao.json");
  writeFileSync(filePath, typeof obj === "string" ? obj : JSON.stringify(obj), "utf8");
  return { dir, filePath };
}

test("loadDeclarationOrError: declaração completa -> ok", () => {
  const { dir, filePath } = writeDeclaracao(declaracaoValida());
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, true);
    assert.equal(result.declaration.responsavel, "Ana");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("loadDeclarationOrError: arquivo ausente -> erro nomeado", () => {
  const result = loadDeclarationOrError("/caminho/que/nao/existe.json");
  assert.equal(result.ok, false);
  assert.ok(result.error.includes("ausente"));
});

test("loadDeclarationOrError: JSON inválido -> erro nomeado", () => {
  const { dir, filePath } = writeDeclaracao("{ isso não é json");
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("JSON válido"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("loadDeclarationOrError: campo obrigatório ausente (responsavel) -> erro nomeado", () => {
  const sem = declaracaoValida();
  delete sem.responsavel;
  const { dir, filePath } = writeDeclaracao(sem);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"responsavel"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("loadDeclarationOrError: escopo sem nenhum kit -> erro nomeado", () => {
  const sem = declaracaoValida({ escopo: { descricao: "x", kits: [] } });
  const { dir, filePath } = writeDeclaracao(sem);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("escopo"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- Correção 1 (auditoria de 2026-12-10): "declaracoes" com item vazio/inválido ---

test('loadDeclarationOrError: "declaracoes" = [""] (string vazia) -> reprovado, nunca aceito só por ter 1 elemento', () => {
  const invalida = declaracaoValida({ declaracoes: [""] });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("declaracoes"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "declaracoes" com item só de espaços ("   ") -> reprovado', () => {
  const invalida = declaracaoValida({ declaracoes: ["texto legítimo", "   "] });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("declaracoes"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "declaracoes" com item que não é string (número) -> reprovado', () => {
  const invalida = declaracaoValida({ declaracoes: ["texto legítimo", 42] });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("declaracoes"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "declaracoes" só com strings não vazias (conteúdo legítimo preservado) -> ok', () => {
  const valida = declaracaoValida({ declaracoes: ["item um", "item dois"] });
  const { dir, filePath } = writeDeclaracao(valida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, true);
    assert.deepEqual(result.declaration.declaracoes, ["item um", "item dois"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- Correção 2 (auditoria de 2026-12-10): template real sem kitSlug ---
// Template SINTÉTICO, construído só para este teste — nunca lê nem altera
// src/lib/templates.ts nem nenhum template real.

test("validateSlugAgainstDeclaration: template real mas SEM kitSlug (null) -> reprovado, nenhum slug autorizado por esse caminho", () => {
  const templateSemKit = { slug: "template-orfao", kitSlug: null };
  const result = validateSlugAgainstDeclaration("template-orfao", templateSemKit, declaracaoValida());
  assert.equal(result.ok, false);
  assert.ok(result.reasons[0].includes("fora do escopo declarado"));
});

test("validateSlugAgainstDeclaration: template real com kitSlug undefined -> reprovado da mesma forma", () => {
  const templateSemKit = { slug: "template-orfao-2" };
  const result = validateSlugAgainstDeclaration("template-orfao-2", templateSemKit, declaracaoValida());
  assert.equal(result.ok, false);
});

test("validateAllowlistEvidence: template sem kitSlug na allowlist -> falha de forma segura (reprovado, nunca lança exceção)", () => {
  const { dir, filePath } = writeDeclaracao(declaracaoValida());
  try {
    const templatesComOrfao = [...REAL_TEMPLATES, { slug: "template-orfao", kitSlug: null }];
    assert.doesNotThrow(() => {
      const result = validateAllowlistEvidence(["t1", "template-orfao"], { declarationPath: filePath, realTemplates: templatesComOrfao });
      assert.equal(result.ok, false);
      assert.deepEqual(result.valid, ["t1"]);
      assert.equal(result.invalid[0].slug, "template-orfao");
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- Correção 3 (auditoria de 2026-12-10): cobertura individual dos 5 campos obrigatórios ---
// Cada campo: ausência própria + valor presente mas inválido/vazio.

test('loadDeclarationOrError: "data" ausente -> erro nomeado', () => {
  const sem = declaracaoValida();
  delete sem.data;
  const { dir, filePath } = writeDeclaracao(sem);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"data"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "data" presente mas vazia ("") -> erro nomeado', () => {
  const invalida = declaracaoValida({ data: "" });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"data"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "escopo" ausente -> erro nomeado', () => {
  const sem = declaracaoValida();
  delete sem.escopo;
  const { dir, filePath } = writeDeclaracao(sem);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"escopo"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "escopo" presente mas sem "descricao" -> erro nomeado', () => {
  const invalida = declaracaoValida({ escopo: { descricao: "", kits: ["social-media"] } });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes("escopo"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "declaracoes" ausente (campo inteiro, não só vazio) -> erro nomeado', () => {
  const sem = declaracaoValida();
  delete sem.declaracoes;
  const { dir, filePath } = writeDeclaracao(sem);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"declaracoes"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "referencia" ausente -> erro nomeado', () => {
  const sem = declaracaoValida();
  delete sem.referencia;
  const { dir, filePath } = writeDeclaracao(sem);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"referencia"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "referencia" presente mas vazia ("") -> erro nomeado', () => {
  const invalida = declaracaoValida({ referencia: "" });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"referencia"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadDeclarationOrError: "responsavel" presente mas vazio ("") -> erro nomeado (complementa o teste já existente de campo ausente)', () => {
  const invalida = declaracaoValida({ responsavel: "" });
  const { dir, filePath } = writeDeclaracao(invalida);
  try {
    const result = loadDeclarationOrError(filePath);
    assert.equal(result.ok, false);
    assert.ok(result.error.includes('"responsavel"'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateSlugAgainstDeclaration: slug real, kit dentro do escopo -> ok", () => {
  const result = validateSlugAgainstDeclaration("t1", REAL_TEMPLATES[0], declaracaoValida());
  assert.deepEqual(result, { ok: true, reasons: [] });
});

test("validateSlugAgainstDeclaration: slug que não existe no catálogo real -> inválido, nunca aprovado por omissão", () => {
  const result = validateSlugAgainstDeclaration("slug-inventado", undefined, declaracaoValida());
  assert.equal(result.ok, false);
  assert.ok(result.reasons[0].includes("não corresponde a nenhum template real"));
});

test("validateSlugAgainstDeclaration: slug real mas de kit FORA do escopo declarado (ex.: um dos 5 kits futuros) -> inválido", () => {
  const result = validateSlugAgainstDeclaration("t3", REAL_TEMPLATES[2], declaracaoValida());
  assert.equal(result.ok, false);
  assert.ok(result.reasons[0].includes("fora do escopo declarado"));
});

test("validateAllowlistEvidence: slugs reais dentro do escopo -> todos válidos", () => {
  const { dir, filePath } = writeDeclaracao(declaracaoValida());
  try {
    const result = validateAllowlistEvidence(["t1", "t2"], { declarationPath: filePath, realTemplates: REAL_TEMPLATES });
    assert.equal(result.ok, true);
    assert.deepEqual(result.valid.sort(), ["t1", "t2"]);
    assert.equal(result.invalid.length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateAllowlistEvidence: slug de kit futuro (hof) reprova mesmo com declaração válida -- nunca aprovado por omissão", () => {
  const { dir, filePath } = writeDeclaracao(declaracaoValida());
  try {
    const result = validateAllowlistEvidence(["t1", "t3"], { declarationPath: filePath, realTemplates: REAL_TEMPLATES });
    assert.equal(result.ok, false);
    assert.deepEqual(result.valid, ["t1"]);
    assert.equal(result.invalid[0].slug, "t3");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("validateAllowlistEvidence: comportamento restritivo quando a declaração está AUSENTE — toda a allowlist é reprovada", () => {
  const result = validateAllowlistEvidence(["t1"], { declarationPath: "/caminho/inexistente.json", realTemplates: REAL_TEMPLATES });
  assert.equal(result.ok, false);
  assert.ok(result.declarationError.includes("ausente"));
  assert.equal(result.valid.length, 0);
  assert.equal(result.invalid[0].slug, "t1");
});

test("validateAllowlistEvidence: allowlist vazia -> sempre ok, mesmo com declaração ausente (nada para validar, nada bloqueado)", () => {
  const result = validateAllowlistEvidence([], { declarationPath: "/caminho/inexistente.json", realTemplates: REAL_TEMPLATES });
  assert.equal(result.ok, true);
  assert.equal(result.valid.length, 0);
  assert.equal(result.invalid.length, 0);
});

test("sem exceção especial: um slug do lote-piloto (9 templates com aprovação visual) segue a MESMA regra de escopo que qualquer outro", () => {
  const piloto = { slug: "contrato-honorarios-advocaticios", kitSlug: "advogados" };
  const { dir, filePath } = writeDeclaracao(declaracaoValida());
  try {
    const result = validateAllowlistEvidence(["contrato-honorarios-advocaticios"], {
      declarationPath: filePath,
      realTemplates: [piloto],
    });
    assert.equal(result.ok, true, "válido pelo MESMO motivo que qualquer outro slug de 'advogados' — nunca por ser do lote-piloto");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- Ponta a ponta contra a declaração real e a allowlist real ---

test("ponta a ponta: contra a declaração real em docs/ e a allowlist real (populada em 2026-12-15 com os 323 templates) -> ok, todos dentro do escopo declarado", async () => {
  const { compile, requireCompiled } = await import("./helpers/compile.mjs");
  compile(["src/lib/server/distribution-allowlist.ts", "src/lib/templates.ts"]);
  const { getDistributionAllowlistSlugs } = requireCompiled("src/lib/server/distribution-allowlist.ts");
  const { getAllTemplates } = requireCompiled("src/lib/templates.ts");

  const allowlistSlugs = getDistributionAllowlistSlugs();
  const realTemplates = getAllTemplates();
  assert.equal(
    allowlistSlugs.length,
    realTemplates.length,
    "achado real: a allowlist foi populada com exatamente os templates do catálogo real — nenhum a mais, nenhum a menos",
  );

  const result = validateAllowlistEvidence(allowlistSlugs, { realTemplates });
  assert.equal(result.ok, true, "todos os 323 slugs precisam validar contra a declaração real — mesmo script usado em `npm run build`");
  assert.equal(result.invalid.length, 0);
  assert.equal(result.valid.length, allowlistSlugs.length);
});

test("ponta a ponta: a declaração real está bem formada e cobre os 323 templates reais dos 6 kits existentes", async () => {
  const { compile, requireCompiled } = await import("./helpers/compile.mjs");
  compile(["src/lib/templates.ts"]);
  const { getAllTemplates } = requireCompiled("src/lib/templates.ts");
  const realTemplates = getAllTemplates();

  const loaded = loadDeclarationOrError(DEFAULT_DECLARATION_PATH);
  assert.equal(loaded.ok, true, loaded.error);

  const todosOsSlugs = realTemplates.map((t) => t.slug);
  const result = validateAllowlistEvidence(todosOsSlugs, { realTemplates });
  assert.equal(result.valid.length, 323, "a declaração real deve cobrir os 323 templates reais, se eles estivessem todos na allowlist");
  assert.equal(result.invalid.length, 0);
});
