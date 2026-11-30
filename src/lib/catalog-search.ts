import type { Kit } from "@/types/kit";
import type { Template } from "@/types/template";

/**
 * Busca por texto no catálogo (`/kits`) — pedido explícito da proprietária
 * (fase "MISSÃO PRIORITÁRIA", 2026-11-30). Uma decisão anterior
 * (`docs/mosaico-plano-de-lancamento.md`, seção 8, 2026-11-23) recomendava
 * NÃO construir isso enquanto o catálogo público real tivesse só ~9
 * produtos em 2 kits — não é mais o cenário: os 11 kits e 323 templates já
 * existem no catálogo (ainda que a liberação comercial de cada um dependa
 * de licenciamento separado, ver `distribution-allowlist.ts`), então a
 * navegação por 11 cards sem nenhum filtro deixou de ser trivial.
 *
 * Lógica pura, sem DOM e sem `"use client"` — testável diretamente. O
 * componente de UI (`CatalogSearchBox`) só chama estas funções.
 */

export interface CatalogSearchIndexEntry {
  slug: string;
  /** Texto já normalizado (sem acento, minúsculo) de tudo que esse kit
   * deveria responder a uma busca: título/descrição do próprio kit, mais
   * título e categoria de cada template real associado a ele — permite
   * encontrar "Institucional Advocacia" buscando por "contrato", mesmo
   * que a palavra nunca apareça no título/descrição do kit em si. */
  haystack: string;
}

/** Minúsculo + sem diacríticos (NFD + remoção de marcas combinantes) —
 * "Nutrição" e "nutricao" devem casar com a mesma busca. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function buildCatalogSearchIndex(kits: Kit[], templates: Template[]): CatalogSearchIndexEntry[] {
  return kits.map((kit) => {
    const kitTemplates = templates.filter((t) => t.kitSlug === kit.slug);
    const parts = [
      kit.title,
      kit.description,
      ...kitTemplates.map((t) => t.title),
      ...kitTemplates.map((t) => t.category ?? ""),
    ];
    return { slug: kit.slug, haystack: normalizeSearchText(parts.join(" ")) };
  });
}

/** Devolve o conjunto de slugs de kit que casam com `query` — substring
 * simples sobre o haystack já normalizado. Query vazia (ou só espaços)
 * devolve TODOS os slugs (estado inicial = catálogo completo, nunca uma
 * lista vazia por padrão). */
export function filterCatalogSearchIndex(
  index: CatalogSearchIndexEntry[],
  query: string,
): Set<string> {
  const normalized = normalizeSearchText(query);
  if (normalized === "") return new Set(index.map((entry) => entry.slug));
  return new Set(
    index.filter((entry) => entry.haystack.includes(normalized)).map((entry) => entry.slug),
  );
}
