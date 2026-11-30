// Achado da revisão visual/acessibilidade desta fase (2026-11-30):
// `/kits/[slug]/apresentacoes` e `/kits/[slug]/conteudo-juridico` eram as
// únicas 2 rotas do site sem landmark `<main>` (todas as outras já
// tinham, por auditoria anterior — ver comentários em
// src/app/kits/page.tsx e src/app/templates/[slug]/page.tsx). Corrigido
// trocando `<section>` pelo `<main>` de topo, mesmo padrão do resto do
// site. Este teste trava a correção, sem precisar de DOM/renderer —
// um elemento React é só `{ type, props }`, e o elemento de topo
// devolvido pela página é literalmente o `<main>` ou `<section>`.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, injectFakeModule, clearModuleCache, requireCompiled } from "./helpers/compile.mjs";

const APRESENTACOES_ENTRY = "src/app/kits/[slug]/apresentacoes/page.tsx";
const CONTEUDO_JURIDICO_ENTRY = "src/app/kits/[slug]/conteudo-juridico/page.tsx";

compile([APRESENTACOES_ENTRY, CONTEUDO_JURIDICO_ENTRY]);

const KIT = { id: "k1", slug: "advogados", title: "Institucional Advocacia", description: "x", status: "draft" };

function fakeCatalog(templates) {
  clearModuleCache();
  injectFakeModule("lib/catalog", {
    async getKitBySlug(slug) {
      return slug === KIT.slug ? KIT : undefined;
    },
    async getAllTemplates() {
      return templates;
    },
  });
}

test("/kits/[slug]/apresentacoes: elemento de topo é <main>, nunca <section> (landmark de acessibilidade)", async () => {
  fakeCatalog([{ id: "t1", slug: "apresentacao-x", kitSlug: "advogados", category: "Apresentação", title: "Apresentação X" }]);
  const { default: ApresentacoesPage } = requireCompiled(APRESENTACOES_ENTRY);
  const element = await ApresentacoesPage({ params: Promise.resolve({ slug: "advogados" }) });
  assert.equal(element.type, "main");
});

test("/kits/[slug]/conteudo-juridico: elemento de topo é <main>, nunca <section> (landmark de acessibilidade)", async () => {
  fakeCatalog([{ id: "t1", slug: "doc-x", kitSlug: "advogados", category: "Conteúdo Jurídico", title: "Documento X" }]);
  const { default: ConteudoJuridicoPage } = requireCompiled(CONTEUDO_JURIDICO_ENTRY);
  const element = await ConteudoJuridicoPage({ params: Promise.resolve({ slug: "advogados" }) });
  assert.equal(element.type, "main");
});
