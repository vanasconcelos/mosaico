# Proposta técnica — liberação de distribuição dos 323 templates (6 kits existentes)

**Natureza deste documento:** proposta de engenharia, não implementada ainda. Não altera `src/lib/server/distribution-allowlist.ts`, `scripts/validate-distribution-allowlist.mjs`, nenhum CSV, nem nenhum mecanismo de produção. Parte da decisão comercial já encerrada (seção 6-B de `docs/canva-content-license-parecer-comercial.md`) — não reabre essa decisão, não exige nenhuma evidência individual nova por template.

---

## 1. O bloqueio técnico real, hoje

Não é a allowlist em si — é o **validador** (`scripts/validate-distribution-allowlist.mjs`), que roda em todo `npm run build`. Para cada slug presente na allowlist, ele exige, **por linha do CSV**:
- `Situação da verificação de licenciamento` ∈ {Pro confirmado, Gratuito confirmado, Misto};
- `Situação da aprovação comercial` = "Aprovado";
- `Evidência que fundamenta cada decisão`, `Data da decisão`, `Responsável pela decisão` todos preenchidos.

Isso pressupõe que a evidência vive **por template**. Já demonstramos (etapa anterior) que adicionar os 323 slugs hoje faz o validador rejeitar os 323 — não porque a allowlist esteja errada, mas porque o validador nunca foi desenhado para aceitar uma declaração em nível de projeto como a que já existe na seção 6-B do parecer.

## 2. Como funciona a autorização de acesso hoje — as 5 camadas, sem confundi-las

| Camada | O que significa | Onde mora | Independente das outras? |
|---|---|---|---|
| Aprovação comercial | Decisão da responsável de vender o produto | Seção 6-B do parecer (registro de decisão) | Sim — nunca grava nada em `purchases`/`profiles` |
| Pagamento confirmado | Mercado Pago informou `status: approved` | `purchases.status = 'paid'` | Sim — só o webhook escreve isso, após reconsultar a API |
| Acesso à conta | Cliente autenticado + `profiles.has_paid_access = true` | Calculado por `apply_purchase_event` (EXISTS de qualquer compra `paid`) | **Global, não por produto** — um único pagamento libera a conta inteira, por desenho de preço já estabelecido ("não é o preço só deste kit") |
| Direito de acesso ao produto | Hoje é o MESMO que "acesso à conta" — não existe um nível de permissão por kit/template separado | — | Não existe como conceito técnico distinto hoje |
| Autorização técnica de distribuição | `isDistributionAllowed(slug)` — a allowlist | `src/lib/server/distribution-allowlist.ts` | Sim — verificada independentemente de `has_paid_access`, nos 3 caminhos (download, galeria, edição) |

**Esclarecimento necessário, não uma reinterpretação silenciosa:** como o preço é de acesso à plataforma (não por kit), "acessar somente o produto adquirido" e "não acessar outro kit sem direito" **não se aplicam** na arquitetura atual — qualquer compra aprovada libera `has_paid_access` para todos os kits igualmente, por decisão comercial já tomada em etapas anteriores. A única segmentação real que existe é a allowlist, que atua igual para todos os clientes (nunca por comprador individual).

## 3. Proposta — evitar preenchimento manual de 323 registros

**Não presumo que a allowlist deva ser removida.** Ela continua sendo o mecanismo correto: um `Set` de slugs, consultado nos 3 caminhos de entrega, independente de `has_paid_access`. O que precisa mudar é **a fonte de evidência que o validador aceita**.

### Opção proposta: o validador passa a aceitar uma declaração em nível de projeto, não mais 323 linhas individuais

1. Criar um registro único e pequeno (ex.: `docs/declaracao-licenciamento-323-templates.json` ou uma seção com campos previsíveis dentro do próprio parecer) com exatamente os campos já formalizados na seção 6-B: responsável, data (07/12/2026), escopo ("os 323 templates dos 6 kits existentes"), e a declaração em si.
2. `scripts/validate-distribution-allowlist.mjs` passa a validar cada slug da allowlist assim:
   - o slug pertence a um dos 323 templates reais dos 6 kits com conteúdo (nunca um slug inventado ou de um dos 5 kits futuros);
   - **e** existe essa declaração de projeto, com data e responsável preenchidos.
   - Nunca mais lê `Situação da verificação de licenciamento`/`Situação da aprovação comercial` linha a linha nos CSVs para essa finalidade.
3. O relatório (`licensing-report.mjs`) e as fichas continuam mostrando, honestamente, que a verificação individual nunca ocorreu — a mudança não apaga isso, só deixa de ser **bloqueante** para a allowlist.

**O que esta proposta preserva:** rastreabilidade (a declaração tem data/responsável/escopo, auditável), nenhuma invenção de evidência individual, a allowlist continua existindo e sendo a única porta de entrada técnica, nenhuma permissão genérica (um slug que não pertence aos 323 reais continua sempre rejeitado).

**O que esta proposta muda, de fato:** a definição de "evidência suficiente" no validador — de "323 linhas de CSV preenchidas" para "uma declaração de projeto, datada e atribuída, cobrindo o escopo todo". Isso é uma alteração num script de proteção já existente — por isso não a implementei ainda sem sua confirmação explícita sobre esta abordagem específica.

## 3-A. Observação arquitetural — o validador é um portão de build, não de runtime (registrado em 2026-12-10, auditoria independente)

Explícito, para nunca ser presumido implicitamente:

- **`scripts/validate-distribution-allowlist.mjs` só executa durante `npm run build`** (`"node scripts/validate-distribution-allowlist.mjs && next build"`, em `package.json`) — nunca é consultado em tempo de execução.
- **Os três pontos de distribuição** (`/api/templates/[slug]/download`, `/api/templates/[slug]/edit-link`, `/templates/[slug]`) **consultam `isDistributionAllowed(slug)` diretamente**, lendo só o `Set` `DISTRIBUTION_ALLOWLIST` em `src/lib/server/distribution-allowlist.ts`.
- **A autorização em runtime depende exclusivamente desse `Set`** — nunca da declaração JSON, nunca do validador. Se o `Set` estiver vazio (como está hoje), os 3 caminhos bloqueiam tudo, independente do que a declaração diga.
- **A declaração JSON (`docs/declaracao-licenciamento-323-templates.json`) nunca substitui a allowlist em runtime** — ela só é lida pelo validador, no build, para decidir se um `Set` já populado seria aceito. Preencher a declaração não libera nada por si só; só popular o `Set` libera.

## 4. Alternativas consideradas e descartadas

- **Remover o validador inteiramente:** descartada — eliminaria qualquer rastreabilidade futura, inclusive da própria declaração.
- **Preencher as 323 linhas dos CSVs com valores repetidos:** descartada — você já pediu explicitamente para não tratar isso como requisito, e seria uma evidência individual fabricada, não real.
- **Flag CLI tipo `--skip-evidence-check`:** descartada — abriria uma porta genérica de bypass, reutilizável por engano no futuro; pior rastreabilidade que uma declaração nomeada e datada.
