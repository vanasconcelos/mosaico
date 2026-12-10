// Testa src/app/(auth)/atualizar-senha/page.tsx — a camada que decide
// se mostra o formulário de nova senha ou a orientação "link não é
// mais válido". Mesmo padrão de tests/templates-page.test.mjs: chama
// o Server Component exportado como função comum e inspeciona o
// elemento React devolvido (objeto simples { type, props }), sem
// precisar de nenhum renderer/DOM.
//
// Cobre o cenário "abertura direta da página de redefinição" (pedido
// explícito da auditoria de 2026-12-08) — nunca testado antes de
// forma automatizada, só verificado manualmente no navegador.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, injectFakeModule, clearModuleCache, requireCompiled } from "./helpers/compile.mjs";

const PAGE_ENTRY = "src/app/(auth)/atualizar-senha/page.tsx";

compile([PAGE_ENTRY]);

function loadPageWith({ claims } = {}) {
  clearModuleCache();
  injectFakeModule("lib/supabase/server", {
    async createClient() {
      return {
        auth: {
          async getClaims() {
            if (!claims) return { data: null, error: { message: "no session" } };
            return { data: { claims }, error: null };
          },
        },
      };
    },
  });
  return requireCompiled(PAGE_ENTRY).default;
}

/** Varre a árvore de um elemento React (objeto { type, props }) à
 * procura de algum texto que bata no padrão — nunca precisa montar um
 * DOM de verdade pra isso. */
function containsText(node, pattern) {
  if (node === null || node === undefined || typeof node === "boolean") return false;
  if (typeof node === "string") return pattern.test(node);
  if (Array.isArray(node)) return node.some((child) => containsText(child, pattern));
  if (typeof node === "object" && "props" in node) {
    // Nunca CHAMA o componente (seja Server ou Client Component) — só
    // percorre o que já está aninhado dentro dele na própria árvore
    // JSX, que já existe como dado simples independente de qualquer
    // render. Suficiente pra achar texto literal escrito na própria
    // página (ex.: a mensagem de link inválido), nunca o que um
    // componente de cliente (ex.: AtualizarSenhaForm) produziria por
    // conta própria.
    return containsText(node.props?.children, pattern);
  }
  return false;
}

function componentTypesIn(node) {
  const found = new Set();
  function walk(n) {
    if (n === null || n === undefined || typeof n === "boolean" || typeof n === "string") return;
    if (Array.isArray(n)) {
      n.forEach(walk);
      return;
    }
    if (typeof n === "object" && "type" in n) {
      if (typeof n.type === "function") found.add(n.type.name || "anonymous");
      walk(n.props?.children);
    }
  }
  walk(node);
  return found;
}

test("sem sessão (link expirado/já usado/token inválido/acesso direto) -> mostra 'link não é mais válido' e NUNCA o formulário", async () => {
  const AtualizarSenhaPage = loadPageWith({ claims: null });
  const element = await AtualizarSenhaPage({});

  assert.ok(
    containsText(element, /não é mais válido/i),
    "esperava a orientação de link inválido/expirado",
  );
  assert.ok(
    containsText(element, /pedir um novo link/i) || Array.from(componentTypesIn(element)).some((n) => /link/i.test(n)),
    "esperava alguma indicação de como pedir um novo link",
  );
  assert.ok(
    !componentTypesIn(element).has("AtualizarSenhaForm"),
    "sem sessão, o formulário de nova senha nunca deveria ser montado",
  );
});

test("com sessão válida (código/token processado com sucesso) -> monta o formulário de nova senha, nunca a mensagem de link inválido", async () => {
  const AtualizarSenhaPage = loadPageWith({ claims: { sub: "user-123" } });
  const element = await AtualizarSenhaPage({});

  assert.ok(
    componentTypesIn(element).has("AtualizarSenhaForm"),
    "com sessão válida, o formulário de nova senha deveria ser montado",
  );
  assert.ok(
    !containsText(element, /não é mais válido/i),
    "com sessão válida, nunca deveria mostrar a mensagem de link inválido",
  );
});
