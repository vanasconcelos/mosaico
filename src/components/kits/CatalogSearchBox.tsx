"use client";

import { Children, isValidElement, useMemo, useState, type ReactNode } from "react";
import { filterCatalogSearchIndex, type CatalogSearchIndexEntry } from "@/lib/catalog-search";

interface CatalogSearchBoxProps {
  searchIndex: CatalogSearchIndexEntry[];
  /** Um `<div data-kit-slug={kit.slug}>` por kit, na mesma ordem do grid
   * — Server Components (ex.: `KitCatalogCard`, que busca capa/preço no
   * servidor) continuam renderizados inteiramente no servidor; este
   * componente cliente só decide QUAIS desses elementos já renderizados
   * aparecem, lendo `data-kit-slug` de cada um — nunca reimporta nem
   * tenta renderizar um Server Component no cliente. */
  children: ReactNode;
}

/**
 * Busca por texto no catálogo (`/kits`). Filtra no cliente, sem round-trip
 * ao servidor — o índice de busca (11 kits, texto já normalizado) é leve
 * o bastante para recalcular a cada tecla, sem debounce.
 */
export function CatalogSearchBox({ searchIndex, children }: CatalogSearchBoxProps) {
  const [query, setQuery] = useState("");

  const matchingSlugs = useMemo(
    () => filterCatalogSearchIndex(searchIndex, query),
    [searchIndex, query],
  );

  const visibleChildren = Children.toArray(children).filter((child) => {
    if (!isValidElement(child)) return true;
    const slug = (child.props as { "data-kit-slug"?: string })["data-kit-slug"];
    return slug === undefined || matchingSlugs.has(slug);
  });

  const isSearching = query.trim() !== "";

  return (
    <div>
      <div className="mx-auto max-w-md">
        <label htmlFor="catalog-search" className="sr-only">
          Buscar kits, categorias ou temas de template
        </label>
        <div className="relative">
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por profissão, categoria ou tema…"
            autoComplete="off"
            className="w-full rounded-full border border-mosaico-border/40 bg-mosaico-bg px-5 py-3 pr-10 font-sans text-sm text-mosaico-ink placeholder:text-mosaico-ink-soft/60 transition-colors focus:border-mosaico-accent-deep focus:outline-none"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpar busca"
              className="absolute inset-y-0 right-3 flex items-center font-sans text-base text-mosaico-ink-soft hover:text-mosaico-ink"
            >
              ×
            </button>
          )}
        </div>

        {isSearching && (
          <p role="status" className="mt-3 text-center font-sans text-xs text-mosaico-ink-soft">
            {visibleChildren.length === 0
              ? `Nenhum kit encontrado para "${query}".`
              : `${visibleChildren.length} de ${searchIndex.length} kit(s) encontrado(s) para "${query}".`}
          </p>
        )}
      </div>

      {visibleChildren.length > 0 ? (
        <div className="mt-16 grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {visibleChildren}
        </div>
      ) : (
        <p className="mt-16 text-center font-sans text-sm text-mosaico-ink-soft">
          Tente outro termo — o nome de uma profissão (ex.: &ldquo;advocacia&rdquo;) ou de uma
          categoria de template (ex.: &ldquo;carrossel&rdquo;, &ldquo;contrato&rdquo;).
        </p>
      )}
    </div>
  );
}
