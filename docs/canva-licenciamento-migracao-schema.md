# Migração de esquema dos CSVs de licenciamento — 2026-12-08

Documenta a extensão de esquema aplicada por `scripts/reconcile-visual-approval-schema.mjs` aos 5 arquivos `docs/canva-licenciamento-*.csv`. Nenhuma decisão de licenciamento ou de aprovação comercial foi alterada por esta migração — só a estrutura das colunas e a reconciliação da aprovação visual já decidida.

## Por quê

O esquema anterior (15 colunas, já padronizado por `scripts/reconcile-licensing-csv.mjs`) misturava, no mesmo campo `Link verificado / revisão visual (Ana)`, duas coisas distintas: "o link abre e mostra o design certo" (aprovação **visual**) e qualquer sinal de aprovação de **licenciamento/distribuição**. Isso impedia registrar a aprovação visual dos 9 templates de Conteúdo Jurídico sem risco de confundi-la com aprovação comercial.

## Mapeamento de colunas (antigo → novo)

| Coluna antiga (15 colunas) | Coluna nova (21 colunas) | O que mudou |
|---|---|---|
| `Kit` | `Kit` | sem mudança |
| `Nome do template` | `Nome do template` | sem mudança |
| `Slug` | `Slug` | sem mudança |
| `Categoria` | `Categoria` | sem mudança |
| `Link editável do Canva` | `Link editável do Canva` | sem mudança |
| `Quantidade de páginas` | `Quantidade de páginas` | sem mudança |
| `Link verificado / revisão visual (Ana)` | `Link verificado` + `Data e responsável pela verificação do link` + `Evidência documental (verificação do link)` | dividido em 3 — status, data/responsável extraídos do texto livre quando presente, evidência (texto original) preservada literalmente |
| `Elementos Pro identificados?` | `Elementos Pro identificados?` | sem mudança |
| `Elementos gratuitos identificados?` | `Elementos gratuitos identificados?` | sem mudança |
| `Elementos próprios/externos?` | `Elementos próprios/externos?` | sem mudança |
| `Classificação final` | `Situação da verificação de licenciamento` | renomeada, valor idêntico |
| `Evidência ou observação` | `Evidência que fundamenta cada decisão` | renomeada, valor idêntico |
| `Data da conferência` | `Data da decisão` | renomeada, valor idêntico |
| `Conferido por` | `Responsável pela decisão` | renomeada, valor idêntico |
| `Aprovado para distribuição (allowlist)` | `Situação da aprovação comercial` | renomeada, valor idêntico |
| — | `Aprovação visual` | nova — "Aprovada"/"Pendente", nunca inferida por categoria/kit, só pelos 9 slugs reconciliados abaixo |
| — | `Referência da decisão de aprovação visual` | nova — aponta para a fonte da evidência original |
| — | `Histórico de alterações` | nova — registra esta migração e, para os 9 slugs, a reconciliação |
| — | `Observações e pendências` | nova, vazia — livre para uso futuro |

## Reconciliação da aprovação visual dos 9 slugs de Conteúdo Jurídico

Decisão confirmada por Ana nesta conversa (2026-12-08): os 9 templates de Conteúdo Jurídico foram aprovados visualmente em etapa anterior. A evidência documental dessa aprovação já existia nos próprios CSVs, no campo antigo `Link verificado / revisão visual (Ana)`, para exatamente estes 9 slugs — todos com o texto `"Link correto, abre o design esperado; sem alteração necessária no design (conferido 2026-11-23)"`:

1. `checklist-atendimento-juridico`
2. `confidencialidade-nda`
3. `contrato-honorarios-advocaticios`
4. `notificacao-extrajudicial`
5. `prestacao-de-servicos`
6. `procuracao-judicial-extrajudicial`
7. `rescisao-contratual`
8. `termo-acordo-extrajudicial`
9. `termo-de-prestacao-de-servicos-de-personal-trainer`

Para estes 9, e **somente** estes 9, `scripts/reconcile-visual-approval-schema.mjs` marcou `Aprovação visual = "Aprovada"` e preencheu `Referência da decisão de aprovação visual` apontando para essa evidência original (campo, arquivo e data). O script aborta sem escrever nada se o conjunto real de slugs com evidência não for exatamente este (ver `assertVisualApprovalSetMatches`) — nunca aprova por semelhança de categoria/kit.

**Isso não altera, e nunca deveria alterar:** `Situação da verificação de licenciamento` (continua "Pendente de verificação" para os 9, igual a todos os outros 314) e `Situação da aprovação comercial` (continua "Pendente de aprovação" para os 323, sem exceção). Aprovação visual é uma constatação sobre o design abrir corretamente — não uma decisão de licenciamento nem de distribuição comercial.

## Compatibilidade com as ferramentas existentes

`scripts/licensing-report.mjs` e `scripts/validate-distribution-allowlist.mjs` foram ajustados para ler tanto o nome novo quanto o antigo de cada coluna renomeada (função `field()`, em `licensing-report.mjs`) — continuam funcionando tanto contra os CSVs já migrados quanto contra fixtures de teste que ainda simulam o esquema antigo.

## Garantias de segurança desta migração

- Nenhum valor de nenhuma das 15 colunas antigas foi alterado — só copiado/renomeado (`assertOldValuesPreserved`, que aborta a execução inteira e não escreve nada se detectar qualquer divergência).
- Nenhum link do Canva, nenhuma contagem de página, nenhuma classificação de elementos Pro/gratuito foi tocada.
- `Situação da aprovação comercial` permanece `"Pendente de aprovação"` para os 323 templates, sem exceção — confirmado antes e depois da migração.
- A allowlist técnica (`src/lib/server/distribution-allowlist.ts`) não foi tocada por esta migração.
