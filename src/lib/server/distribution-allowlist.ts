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
 * Deliberadamente vazia — nenhum dos 323 templates foi liberado ainda.
 * Populá-la é uma ação técnica própria, distinta da decisão comercial já
 * tomada (ver docs/canva-content-license-parecer-comercial.md, seção
 * 6-B) — a decisão de vender não enche esta lista sozinha.
 *
 * Regra reescrita em 2026-12-08 (docs/distribuicao-323-templates-
 * proposta-tecnica.md): até então, exigia-se evidência de licenciamento
 * preenchida linha a linha, por slug, nos 5 CSVs
 * (docs/canva-licenciamento-*.csv). Isso deixou de ser requisito
 * bloqueante — a responsável encerrou essa exigência em 2026-12-07,
 * substituindo-a por uma declaração única em nível de projeto
 * (docs/declaracao-licenciamento-323-templates.json), cobrindo os 323
 * templates dos seis kits existentes. Os CSVs continuam existindo e
 * sendo honestos sobre o que nunca foi verificado individualmente (ver
 * `scripts/licensing-report.mjs`) — só não são mais o que libera um slug
 * aqui.
 *
 * `node scripts/validate-distribution-allowlist.mjs` (rodado a cada
 * `npm run build`) é a camada de defesa sobre esta lista: para qualquer
 * slug já presente aqui, confere que ele corresponde a um template real
 * do catálogo E que o kit desse template está dentro do escopo da
 * declaração — comportamento restritivo (falha) se a declaração estiver
 * ausente, malformada ou incompleta. Hoje, com a lista vazia, não há
 * nenhum slug para validar.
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
