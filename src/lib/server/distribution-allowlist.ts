/**
 * Fonte única de verdade de quais templates estão autorizados a
 * distribuição comercial — download (`.zip`,
 * `/api/templates/[slug]/download`), galeria completa
 * (`/templates/[slug]`) **e** edição no Canva
 * (`/api/templates/[slug]/edit-link`). Unificado em 2026-12-07
 * (correção de segurança): até então, a edição no Canva era o único
 * dos 3 caminhos que ignorava esta lista — qualquer comprador com
 * `has_paid_access` conseguia o link real de edição de qualquer um
 * dos 323 templates (todos já têm `canva_editable_url` preenchido no
 * banco), mesmo sem nenhuma classificação ou aprovação de
 * licenciamento. Os 3 caminhos agora consultam exatamente a mesma
 * função abaixo, antes de qualquer custo de I/O ou de criar o client
 * admin.
 *
 * Deliberadamente vazia até que a inspeção visual individual (protocolo
 * em docs/canva-protocolo-auditoria-manual.md, feita só pela Ana) aprove
 * um slug — nunca presumir aprovação, nunca usar um fallback permissivo.
 *
 * Alterar esta lista é a ÚNICA ação esperada pra liberar um template:
 * adicionar o slug aqui só depois de ele estar classificado como
 * "Aprovado" ou "Aprovado com restrições" em
 * docs/canva-licenciamento-inventario.csv — nunca antes.
 *
 * `node scripts/validate-distribution-allowlist.mjs` (rodado a cada
 * `npm run build`) é uma camada extra de defesa sobre esta mesma regra:
 * confere, para qualquer slug que já esteja aqui, se existe evidência
 * completa registrada nos CSVs de licenciamento (classificação
 * concluída, aprovação explícita, evidência/data/responsável
 * preenchidos) — comportamento restritivo (falha) se os CSVs estiverem
 * ausentes ou malformados. Hoje, com a lista vazia, não há nenhum slug
 * para validar.
 */
const DISTRIBUTION_ALLOWLIST: ReadonlySet<string> = new Set([
  // Vazio de propósito — nenhum dos 323 templates foi aprovado ainda.
]);

/**
 * `true` só se o slug estiver explicitamente no conjunto acima. Nunca
 * `true` por ausência de proibição, nunca por semelhança com outro slug
 * já liberado — cada entrada é uma decisão individual.
 */
export function isDistributionAllowed(slug: string): boolean {
  return DISTRIBUTION_ALLOWLIST.has(slug);
}

/**
 * Enumera os slugs já presentes — só para ferramentas de validação
 * (`scripts/validate-distribution-allowlist.mjs`, testes) conferirem
 * evidência contra os CSVs. Nunca usada por nenhuma rota/página da
 * aplicação, nunca concede nenhuma capacidade por si só — é só
 * leitura/introspecção, não uma segunda forma de autorização.
 */
export function getDistributionAllowlistSlugs(): string[] {
  return [...DISTRIBUTION_ALLOWLIST];
}
