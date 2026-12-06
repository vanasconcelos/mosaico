import type { Template } from "@/types/template";

/**
 * Ordenação de exibição dos templates — achado desta fase (2026-11-30,
 * revisão comercial): a leitura real do catálogo vem do Supabase
 * (`src/lib/server/catalog-db.ts`, `templates_preview`, sem nenhum
 * `ORDER BY`) desde que o banco foi semeado — e o Postgres NUNCA garante
 * uma ordem sem `ORDER BY` explícito. Confirmado por consulta direta:
 * o Kit Institucional Advocacia devolvia "#13" antes de "#01"..."#12".
 * O array estático (`src/lib/templates.ts`) já estava na ordem certa
 * (nunca foi o problema) — o banco é que não tinha garantia nenhuma.
 *
 * Em vez de depender de uma coluna de ordem no schema (mudança de banco,
 * fora do escopo autorizado agora) ou de um `ORDER BY` só dentro de
 * `catalog-db.ts` (deixaria o fallback estático sem a mesma garantia
 * explícita), a ordenação é centralizada aqui e aplicada sempre, nas DUAS
 * fontes, no único lugar que todas as páginas já leem
 * (`src/lib/catalog.ts`).
 *
 * A chave de ordenação é extraída do próprio título real, nunca
 * inventada: o número já embutido (`"...#07"`, da padronização de
 * títulos — commit `fa2c516`) ou "Documento N" (Conteúdo Jurídico, já
 * existente). Comparação NUMÉRICA (`7 < 10`), nunca textual (`"10" <
 * "7"` alfabeticamente). Templates sem nenhum número identificável
 * (ex.: os nomeados por tema, como "Apresentação de Resultados") nunca
 * são renumerados — ficam depois dos numerados, em ordem alfabética
 * estável só entre si, nunca misturados com os números reais.
 */

const TRAILING_NUMBER_RE = /#(\d+)\s*$/;
const DOCUMENTO_NUMBER_RE = /^Documento\s+(\d+)$/i;

/** `null` quando o título não tem nenhum número identificável — nunca
 * um valor inventado. */
export function extractDisplayOrderNumber(title: string): number | null {
  const trailing = title.match(TRAILING_NUMBER_RE);
  if (trailing) return parseInt(trailing[1], 10);

  const documento = title.trim().match(DOCUMENTO_NUMBER_RE);
  if (documento) return parseInt(documento[1], 10);

  return null;
}

/**
 * Ordena por número natural crescente (1, 2, 3 … 10, 11, 12 — nunca
 * 1, 10, 11, 12, 2, 3). Estável: templates com o mesmo número (não
 * deveria acontecer dentro do mesmo kit/categoria, mas nunca lança se
 * acontecer) preservam a ordem relativa de entrada. Templates sem
 * número identificável vão todos para o final, ordenados por título
 * (fallback determinístico, nunca uma posição inventada).
 */
export function sortTemplatesForDisplay<T extends Pick<Template, "title">>(templates: T[]): T[] {
  return templates
    .map((template, index) => ({ template, index, order: extractDisplayOrderNumber(template.title) }))
    .sort((a, b) => {
      if (a.order !== null && b.order !== null) {
        if (a.order !== b.order) return a.order - b.order;
        return a.index - b.index;
      }
      if (a.order !== null) return -1;
      if (b.order !== null) return 1;
      const titleCompare = a.template.title.localeCompare(b.template.title, "pt-BR");
      return titleCompare !== 0 ? titleCompare : a.index - b.index;
    })
    .map((entry) => entry.template);
}
