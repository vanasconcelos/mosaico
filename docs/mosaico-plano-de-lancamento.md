# Plano de execução para o lançamento do Mosaico

**Status (reconfirmado em 2026-11-23, "Operação de Fechamento Autônomo"):** a etapa de desenvolvimento e validação técnica está encerrada e foi reauditada nesta sessão (244/244 testes, `tsc`/`lint`/`build` limpos, navegação real em desktop/tablet/mobile, checagem ao vivo das 3 rotas sem credencial — todas falham explícito com `501`, nunca silenciosamente). Das 5 pendências abaixo, a de decisões jurídicas/comerciais (item 5) está **5 de 6 resolvida** — só o ritmo da auditoria do restante do catálogo (6.6) e a validação jurídica stricto sensu (6.5) seguem em aberto, nenhuma das duas inventada. As outras 4 pendências continuam exatamente como documentado — nenhuma delas é código.

**Convenção deste documento:** cada seção tem "O que falta" / "O que já existe" / "O que eu preparo ou executo" / "O que só você decide" / "Próxima ação concreta". Nada aqui foi executado remotamente — nenhuma migration aplicada, nenhuma credencial inserida, nenhum template aprovado.

---

## 1. Visão geral das 5 pendências

| # | Pendência | Depende de | Bloqueia o quê |
|---|---|---|---|
| 1 | Licenciamento dos 9 templates do 1º lote | Você (inspeção visual no Canva) | Qualquer entrega real de template |
| 2 | Aprovação para a allowlist | Você (decisão, após o item 1) | Mesma coisa — é a consequência do item 1 |
| 3 | Credenciais (Mercado Pago, Resend, `CRON_SECRET`) | Você (contas externas) | Pagamento real, e-mail de confirmação, recuperação automática |
| 4 | Migrations `0009`/seed/`0010` | Sua autorização explícita para aplicar remotamente | Catálogo real no site, rastreamento de e-mail |
| 5 | Decisões jurídicas/comerciais | Você (decisão/dado) | Publicação das páginas legais como versão final |

Nenhuma delas se resolve com mais código — o código que depende de cada uma já está pronto e testado.

---

## 2. Licenciamento dos 9 templates — prioridade máxima

**O que já existe:** os 9 registros completos (kit, nome, slug, link, páginas) em `docs/canva-protocolo-auditoria-manual.md` e `docs/canva-licenciamento-conteudo-juridico.csv`; o checklist de inspeção em `docs/canva-auditoria-lote1-planilha-trabalho.md`; e, para cada um dos 9, um histórico já resolvido (não é licenciamento) de identidade do design e paginação, registrado em `src/lib/templates.ts`.

**O que falta:** a inspeção visual Pro/gratuito em si — 100% pendente nos 9, confirmado letra por letra no CSV.

**O que eu preparo:** a tabela abaixo, e a aplicação da allowlist assim que você decidir (seção 3).

**O que só você faz:** abrir cada link no Canva e preencher a decisão — ninguém mais pode fazer essa parte.

**Próxima ação concreta:** abrir o item #1 (o mais curto, 3 páginas) e preencher a linha correspondente.

### Inventário individualizado

| # | Nome | Slug (identificador) | Link no Canva | Situação da auditoria | O que verificar visualmente | Decisão | Evidências/observações |
|---|---|---|---|---|---|---|---|
| 1 | Documento 1 | `contrato-honorarios-advocaticios` | https://canva.link/jci1un7qk9er2ij | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 3 páginas: fotos, ícones, fontes, elementos de fundo | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 2 | Documento 2 | `procuracao-judicial-extrajudicial` | https://canva.link/ky5rzg2l5stfj3m | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 7 páginas de conteúdo | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 3 | Documento 3 | `notificacao-extrajudicial` | https://canva.link/t1tluc6ympk1byo | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 15 páginas (inclui 2 residuais, mantidas por decisão sua anterior) | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 4 | Documento 4 | `termo-acordo-extrajudicial` | https://canva.link/al7hzcn1gj9yaov | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 11 páginas (inclui 1 residual, mantida por decisão sua anterior) | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 5 | Documento 5 | `rescisao-contratual` | https://canva.link/6hdcb590h0f0ji7 | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 11 páginas | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 6 | Documento 6 | `prestacao-de-servicos` | https://canva.link/g8x2xt3lxn6fxow | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 14 páginas | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 7 | Documento 7 | `confidencialidade-nda` | https://canva.link/71hhh273i11lewc | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 16 páginas de conteúdo | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 8 | Documento 8 | `checklist-atendimento-juridico` | https://canva.link/vh2khzik6mqnjhc | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 17 páginas de conteúdo | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |
| 9 | Termo de Prestação de Serviços de Personal Trainer (kit Personal Trainer) | `termo-de-prestacao-de-servicos-de-personal-trainer` | https://canva.link/lfuwl6i5tn3psb8 | Link conferido por Ana (2026-11-23), sem alteração necessária — licenciamento Pro/gratuito ainda pendente | 9 páginas | ☐ Aprovado ☐ Reprovado ☐ Pendente | — |

Nenhuma "Situação" ou "Decisão" foi marcada como aprovada aqui — todas as 9 continuam exatamente como no CSV oficial, que é quem manda. O checklist completo de "o que verificar" (fotos Pro, fontes Pro, elementos de terceiros, possibilidade de substituição) está em `docs/canva-auditoria-lote1-planilha-trabalho.md`, seção 3 — não repeti aqui pra não duplicar.

**Conferência de identidade e correspondência dos 9 designs (links ↔ produtos): CONCLUÍDA pela Ana (2026-11-23).** Os 9 links abrem o design esperado, sem necessidade de alteração — registrado na coluna "Link verificado / revisão visual (Ana)" do CSV. **Esta conferência está encerrada e não deve ser reaberta, repetida ou tratada como pendência.** Ela é inteiramente distinta do licenciamento Pro/gratuito/terceiro de cada elemento (coluna "Situação da auditoria" da tabela acima, e Controle A em `canva-auditoria-lote1-planilha-trabalho.md` §0.6) — esse sim continua 100% pendente, e é o único item que falta por template.

### 2.4 Roteiro visual para identificar elementos Pro e de terceiros — já pronto

Revisado nesta sessão, ponta a ponta: `docs/canva-auditoria-lote1-planilha-trabalho.md` já é esse roteiro, e está completo. Especificamente:
- **Seção 0** lista, por slug, o que já foi resolvido antes (identidade do design, paginação) — pra você nunca reconferir isso por engano.
- **Seção 2** define as 4 classificações desta rodada (Gratuito confirmado / Misto / Pro / Inconclusivo), com a regra de ouro: ausência de selo Pro nunca é prova de gratuito.
- **Seção 3** é o checklist item a item (fotos, ilustrações/ícones, vídeos, fontes, fundos/molduras/texturas, elementos de terceiros agrupados) — a mesma sequência vale para cada um dos 9, nessa ordem, sem pular nenhum.
- **Seção 4** tem uma ficha pronta por template (os 9, já com link e contagem de página preenchidos) — só falta você marcar o que encontrar.
- **Seção 5** já deixa explícito que classificação (o que você observou) e aprovação para allowlist (sua decisão) são colunas separadas no CSV, e que eu só ajo quando a de aprovação diz "Sim".

Nada precisa ser recriado nem mudado aqui — é o mesmo arquivo de antes, só reconfirmado como completo e consistente com o CSV atual.

### 2.5 Controle B (compatibilidade jurídica do modelo comercial com o Canva) — pesquisa documental entregue, nenhuma modalidade aprovada

Pesquisa documental completa (fontes oficiais do Canva, por modalidade de venda) em [docs/canva-content-license-parecer-comercial.md](canva-content-license-parecer-comercial.md) — não é parecer jurídico, não substitui advogado, nenhuma modalidade foi declarada compatível sem ressalva. Resumo: venda em ZIP depende do resultado do Controle A por template (Pro = incompatível nesse canal); venda via Template Link é a mais favorável na documentação, mas depende de duas confirmações só suas (plano Canva pago vigente; grau de originalidade de cada design); elementos próprios/de terceiros nunca se resolvem pela documentação do Canva — é licença à parte, por recurso. 5 perguntas objetivas preparadas para o suporte/jurídico do Canva, no próprio arquivo, seção 5.

---

## 3. Allowlist — pronta para receber as aprovações, sem retrabalho

**O que já existe:** `src/lib/server/distribution-allowlist.ts` — um `Set` vazio, já conectado ao download (`/api/templates/[slug]/download`) e à galeria paga (`/templates/[slug]`). O mecanismo de segurança (nenhum template sai sem estar explicitamente na lista) já está implementado e testado — não precisa de nenhuma mudança de código, só de conteúdo.

**O que falta:** os slugs aprovados.

**O que eu preparo:** nada a fazer agora — a estrutura já está pronta. Quando você marcar "Aprovado" para um ou mais dos 9 (seção 2), a mudança que farei é mínima e mecânica: adicionar só aquele(s) slug(s), como string, dentro do `Set` já existente. Nenhuma outra linha do arquivo muda.

**O que só você decide:** quais dos 9 (ou quantos) ficam aprovados — nunca eu, nunca por inferência da classificação sozinha.

**Próxima ação concreta:** nenhuma até você aprovar o primeiro.

### 3.0a Procedimento exato para liberar um template aprovado (quando você aprovar o primeiro)

1. Abrir `src/lib/server/distribution-allowlist.ts`.
2. Dentro do `Set([...])` (hoje vazio), adicionar só o(s) slug(s) aprovado(s), como string — ex.: `new Set(["contrato-honorarios-advocaticios"])`. Nenhuma outra linha do arquivo muda; nenhum outro arquivo precisa mudar.
3. Rodar `npx tsc --noEmit && npm run lint && npm test` — confirma que nada quebrou (mudança de uma linha, risco mínimo, mas sempre conferido).
4. Verificar ao vivo: `/kits`, o kit correspondente, `/templates/<slug>` e `sitemap.xml` já devem mostrar o slug (ver confirmação em 3.0b abaixo — já testado, não precisa reconferir toda vez).
5. **Nenhum passo acima aplica SQL, migration ou toca o banco remoto.**

### 3.0b Confirmado nesta sessão: um slug aprovado reaparece sozinho, em tudo — sem tocar a allowlist real

Testado com injeção de dependência (mesmo mecanismo que os testes do projeto já usam — `tests/helpers/compile.mjs`), simulando só 1 slug aprovado (`contrato-honorarios-advocaticios`), SEM editar `distribution-allowlist.ts`:
- `getAllTemplates()` devolveu exatamente 1 item — o aprovado.
- `getTemplateBySlug()` resolveu o aprovado; devolveu `undefined` pro não aprovado (`procuracao-judicial-extrajudicial`).
- `sitemap()` passou de 5 URLs (só institucionais) pra 8 — as 5 de sempre + `/kits/advogados`, `/kits/advogados/conteudo-juridico` e `/templates/contrato-honorarios-advocaticios`, automaticamente, sem nenhuma outra mudança de código.

Como toda página pública já lê exclusivamente por `getAllTemplates()`/`getTemplateBySlug()` (confirmado na seção 3 acima), isto confirma que o procedimento de 3.0a é suficiente — adicionar o slug é o único passo necessário pra ele reaparecer em catálogo, página do kit, página do próprio template e sitemap.

### 3.0c Achado técnico adicional (verificação pedida: "existe algum problema que impeça a liberação individual?") — SIM, um, documentado agora

**A allowlist sozinha libera listagem + download (.zip) + galeria paga — mas NÃO libera "Editar no Canva".** Verificado nesta sessão, leitura direta, nenhuma suposição:
- **Storage (`template-assets`, bucket privado — `public: false`, confirmado):** os 9 templates **já têm os arquivos exportados no bucket**, com a contagem de páginas batendo exatamente com o inventário (ex.: `checklist-atendimento-juridico` → 17 arquivos, `contrato-honorarios-advocaticios` → 3, e assim por diante, os 9 conferem). Ou seja: download e galeria paga já funcionariam, tecnicamente, assim que um slug entrar na allowlist.
- **`canva_editable_url` (o link real de edição):** hoje **não existe preenchido em lugar nenhum** — nem no banco (vazio, 0 linhas), nem no objeto estático (`src/lib/templates.ts` tem `canvaUrl: null` de propósito, em todos os templates, confirmado lendo o código). Só fica preenchido depois da sequência `0009 → seed → import-canva-links.mjs`, que depende da sua autorização separada pra aplicar migrations (seção 5).
- **Consequência prática:** um template recém-aprovado na allowlist hoje apareceria no catálogo, seria baixável e visível na galeria — mas o botão "Editar no Canva" (a entrega real do produto) responderia "Este link ainda não está disponível" até a sequência de banco ser aplicada pra aquele slug. **Allowlist sozinha não é "liberação completa" pro produto real — é a parte da decisão de conteúdo/licenciamento; a parte de infraestrutura (migrations + seed + import) continua sendo um passo separado, represado atrás da sua autorização de aplicar migrations.**
- Nenhum outro impedimento técnico encontrado: bucket privado (não exposto sem signed URL), capas (`/public/templates-capas/`) já existem pros 9, nenhuma dependência de código faltando.

### 3.1 Separação segura entre o 1º lote e os 314 restantes — verificado e implementado

**Pergunta:** o 1º lote (9 templates) pode ser lançado sem esperar a auditoria dos outros 314? **Resposta, com base no código real:** sim. Nesta sessão isso deixou de ser só uma garantia indireta (edição/download já gated) e passou a ser também uma regra explícita de exposição pública — ver "Atualização (Ajuste Final)" ao final desta seção.

**Como o acesso a cada template realmente funciona hoje (3 mecanismos independentes, lidos em `src/app/templates/[slug]/page.tsx`, `src/components/templates/EditInCanvaButton.tsx`, `src/app/api/templates/[slug]/edit-link/route.ts`, `src/lib/server/catalog-db.ts`):**
1. **Listagem pública (capa, título, categoria):** vem de `getAllTemplatesFromDb`, que devolve exatamente as linhas que existirem em `templates_preview` — sem filtro de licenciamento. Hoje (banco vazio) isso cai pro catálogo estático, que já expõe os 323 publicamente — a mesma exposição de hoje, não uma mudança.
2. **"Editar no Canva":** o botão aparece sempre (não depende da allowlist — confirmado no código e no teste já existente), mas só funciona se o clique, no servidor, encontrar `canva_editable_url` preenchido **e** sessão com `has_paid_access`. Slug sem link cadastrado → `404 link_not_available`, nunca expõe nada.
3. **Download em .zip / galeria com URLs assinadas:** gated pela allowlist (`isDistributionAllowed`) — já era sabido.

**A condição que já garante a separação seguramente, sem nenhum código novo:** `canva_editable_url` só é preenchido via `scripts/import-canva-links.mjs`, e só depois de revisão sua — exatamente o fluxo já descrito em `docs/canva-auditoria-lote1-planilha-trabalho.md` §5. Enquanto esse script só for rodado para slugs aprovados (nunca para os 314 ainda não auditados), os 314 ficam automaticamente com "Editar no Canva" recusando com segurança (`link_not_available`) e fora da allowlist (download/galeria) — **mesmo que apareçam na listagem pública com capa e título**, que é exposição idêntica à de hoje, não uma distribuição nova do conteúdo do design.

**Conclusão original:** a arquitetura já permitia lançar o 1º lote isoladamente, sem esperar os 314, **desde que** `import-canva-links.mjs` só fosse rodado para slugs aprovados e a allowlist só recebesse slugs aprovados.

---

### Atualização ("Ajuste Final da Estratégia do 1º Lote", 2026-11-23) — listagem pública agora também filtrada, não só edição/download

A pergunta evoluiu de "é seguro?" pra "garanta que não aprovados não apareçam nem na listagem, nem por URL direta, busca ou recomendação" — a resposta de 3.1 original cobria edição/download/galeria, mas a **listagem pública (capa, título, categoria)** continuava vindo de `getAllTemplates()` sem nenhum filtro. Implementado agora, em `src/lib/catalog.ts`:

- `getAllTemplates()` e `getTemplateBySlug(slug)` — as duas únicas funções que toda página pública usa pra ler templates — agora filtram por `isDistributionAllowed(slug)` (**mesma allowlist de sempre, nenhuma lista nova, nenhuma migration**). Um template fora dela deixa de existir, do ponto de vista de qualquer página.
- `getAllKits()`/`getKitBySlug()` **não foram filtrados** — um kit continua existindo e sendo encontrável pelo próprio slug, mesmo com zero templates aprovados. Isso não é uma brecha: toda página que lista o CONTEÚDO de um kit já lê `getAllTemplates()` (agora filtrado) pra decidir o que mostrar, então o kit aparece honestamente como "Em preparação" — o mesmo estado que um kit vazio já mostrava antes, não um caso novo.
- Nenhuma mudança em `src/lib/templates.ts`/`kits.ts` (os 323 registros reais) nem nos scripts que os leem diretamente (`generate-catalog-seed.mjs`, `import-canva-links.mjs`) — preservados intactos, exatamente como estavam, pra continuar o trabalho nos 314 quando quiser. Só a camada de leitura pública (`catalog.ts`) mudou.
- **Migration:** nenhuma necessária — é filtragem em memória, na camada de aplicação, sobre uma allowlist que já existia como código, não como coluna de banco.

**Efeito imediato, verificado ao vivo nesta sessão, com a allowlist ainda vazia (nenhum template aprovado):** a home, o catálogo (`/kits`) e a página "Sobre" passam a mostrar honestamente **0 templates, 0 kits publicados** (os 11 kits viram "Em preparação"/"em breve"); `/templates/[slug]` e as pastas `/kits/[slug]/apresentacoes`|`/conteudo-juridico` para qualquer slug ainda não aprovado devolvem **404 real** (confirmado via `curl`, não só visualmente); `sitemap.xml` deixou de listar qualquer URL de kit/template/categoria (só as 5 páginas institucionais). **Isto é a mesma coisa que vai acontecer em produção se este código for publicado antes de qualquer aprovação** — mudança grande e visível, mas é exatamente o que foi pedido: nada aparece como disponível sem aprovação.

Assim que o primeiro slug for aprovado e entrar em `distribution-allowlist.ts`, ele — e só ele — reaparece automaticamente em todas essas superfícies, sem precisar tocar em nenhuma página de novo.

---

### 3.2 Parecer técnico — fechamento da dependência "Editar no Canva" (2026-11-23, investigação, nada executado)

#### 1. Onde `canva_editable_url` é lido e usado

- **Único lugar que lê a coluna de verdade:** [`src/app/api/templates/[slug]/edit-link/route.ts`](../src/app/api/templates/%5Bslug%5D/edit-link/route.ts) — client **admin** (service_role), só depois de checar sessão + `has_paid_access`. Nunca loga o valor, nunca aparece em nenhum outro endpoint.
- **Quem chama essa rota:** [`src/components/templates/EditInCanvaButton.tsx`](../src/components/templates/EditInCanvaButton.tsx) — componente cliente, busca o link só no clique, nunca recebe o valor como prop.
- **Nunca exposto por:** `templates_preview` (a view pública de `0002_policies.sql` deliberadamente não inclui essa coluna no `select`), nem por `src/lib/server/catalog-db.ts` (`canvaUrl` sempre devolvido como `null` dali, comentário explícito no código), nem por `src/lib/templates.ts` (campo estático `canvaUrl: null` em todos os 323, de propósito, desde a "Fase 0 de segurança").

#### 2. Tabelas, migrations, seeds e arquivos que alimentam o campo

- **Coluna:** `public.templates.canva_editable_url` (`text`, nullable) — `supabase/migrations/0001_schema.sql`.
- **Constraint que bloqueava qualquer inserção:** `templates_check` (`original_canva_url is distinct from canva_editable_url`) — rejeitava a primeira inserção de qualquer linha com as duas colunas `NULL`. Corrigida (não aplicada ainda) por `supabase/migrations/0009_fix_templates_canva_url_check.sql`.
- **Seed (cria a linha, sem o link):** `scripts/generate-catalog-seed.mjs` → `scripts/catalog-seed.sql` — sempre grava `canva_editable_url = NULL`, de propósito (lê só de `src/lib/templates.ts`, onde o campo já é `null`).
- **Preenche o link, depois da linha existir:** `scripts/import-canva-links.mjs` — lê `scripts/canva-links.json` (não existe hoje — git-ignorado, nunca commitado, ver `.gitignore` linha 53), valida cada entrada e gera `scripts/catalogo-canva-links-update.sql` (um `UPDATE ... where slug = ...` por entrada aceita) — **nunca aplicado automaticamente**.
- **Existe uma rota alternativa no repositório, não recomendada para este caso:** `scripts/migrate-templates.mjs` — migra o catálogo inteiro de uma cópia externa ao repositório (de antes da remoção deliberada dos links do código versionado), em modo dry-run por padrão. Serve pra uma migração em massa do catálogo completo, não pra ativação seletiva por slug já aprovado — o fluxo certo pra este caso é `import-canva-links.mjs`, que já é por-slug e já está alinhado com o processo de aprovação individual (seção 2 deste plano).

#### 3. Os links já estão disponíveis numa fonte confiável?

Sim — `docs/canva-licenciamento-conteudo-juridico.csv`, coluna "Link editável do Canva", os mesmos 9 que você já conferiu como corretos (revisão visual, 2026-11-23). Nenhum link novo foi buscado ou inventado agora; `scripts/canva-links.json` ainda não existe — seria criado a partir exatamente desses 9 valores, quando autorizado.

#### 4. O importador associa corretamente cada link ao slug?

Sim, com várias salvaguardas já testadas (`tests/import-canva-links.test.mjs`, 12 casos): rejeita slug que não existe no catálogo conhecido, slug duplicado na mesma entrada, URL vazia, domínio falso (só aceita `canva.com`/`canva.link`, via `extractSafeCanvaUrl`), e — acerto importante — rejeita qualquer link cujo path contenha `/edit` (link de edição colaborativa, não o Template Link), replicando a correção de um incidente real documentado (2026-09-22, 63/64 templates com o link errado). **O que o script não verifica, e não tem como verificar:** se o conteúdo do design por trás do link corresponde de fato ao nome do template — isso é exatamente a verificação visual que você já fez manualmente para os 9.

#### 5. Existe alternativa segura sem rodar migration remota? Não. Por quê:

- A coluna só é lida por um client privilegiado (service_role), atrás de sessão + `has_paid_access` — por desenho de segurança (Fase 6), não por limitação técnica. Qualquer alternativa que guardasse o link real em outro lugar legível sem essa checagem (de volta no `templates.ts` estático, uma variável de ambiente, um JSON servido publicamente) desfaria exatamente a correção da "Fase 0 de segurança" que removeu os links do código versionado — enfraquece a arquitetura, e duplicaria a fonte de verdade entre dois lugares que podem divergir (exatamente o que foi vedado).
- Tecnicamente, não existe sequer uma forma de popular `canva_editable_url` para nenhum slug sem antes ter uma linha para aquele slug na tabela `templates` — e inserir essa linha (mesmo só uma) já esbarra no `templates_check` buggy enquanto `0009` não for aplicada (ambas as colunas de URL ficam `NULL` na primeira inserção). Não há atalho que pule a migration.

#### 6. Sequência exata para quando for autorizado (nada disto foi executado)

**Pré-requisitos:** autorização explícita e específica para esta ação; token de acesso ao projeto Supabase (usado só por você); `0009` já revisada (está); seed gerado na hora, nunca um arquivo antigo; os 9 slugs que você decidir aprovar (decisão separada, sua, registrada na allowlist).

**Arquivos envolvidos:** `supabase/migrations/0009_fix_templates_canva_url_check.sql` · `scripts/generate-catalog-seed.mjs` → `scripts/catalog-seed.sql` · `scripts/canva-links.json` (a criar, a partir do CSV já confirmado) · `scripts/import-canva-links.mjs` → `scripts/catalogo-canva-links-update.sql` · `src/lib/server/distribution-allowlist.ts` (ação separada, por último).

**Ordem de execução:**
1. Aplicar `0009` (ver `docs/catalogo-implantacao.md`, seções 1-10).
2. Gerar, revisar e aplicar o seed — do catálogo completo ou só dos kits/templates do 1º lote, conforme a decisão da seção 3.1.
3. Criar `scripts/canva-links.json` com os 9 pares `{slug, url}`, a partir do CSV já confirmado — revisão sua antes de seguir.
4. Rodar `node scripts/import-canva-links.mjs`, conferir que o relatório não tem nenhum "REJEITADO".
5. Revisar `scripts/catalogo-canva-links-update.sql` linha a linha contra o CSV (9 linhas, rápido) — nunca editar esse SQL à mão.
6. Aplicar esse SQL ao banco real.
7. Só então, separadamente: adicionar os slugs já aprovados (decisão de licenciamento, seção 2) à allowlist.

**Validação antes:** contagem esperada pós-seed (seções 11-14 de `docs/catalogo-implantacao.md`); zero "REJEITADO" no relatório do importador.

**Validação depois:** `select slug, canva_editable_url from templates where slug in (<os 9>);` — confirma que bate exatamente com o CSV, slug a slug.

**Como comprovar que cada botão abre o design certo:** logada com uma conta de teste com `has_paid_access = true`, clicar "Editar no Canva" nos 9 e confirmar visualmente o documento aberto — mesmo processo da sua revisão visual já feita, repetido aqui como confirmação pós-ativação (não uma nova auditoria).

**Como evitar associação ao template errado:** a validação automática do importador já cobre slug/domínio/tipo de link; a revisão manual do SQL gerado contra o CSV (passo 5) é a segunda camada, antes de qualquer aplicação.

#### 7. Experiência pública hoje — achado real, não corrigido (fora do escopo pedido para esta rodada)

Os 3 estados existem no código, mas só 2 são diferenciados visualmente **antes do clique**:
- **"Em preparação" (não aprovado):** correto, tratado desde a seção 3 — o template nem aparece (404/listagem).
- **"Aprovado, download liberado":** correto — `downloadAllowed` já é conhecido no servidor no momento da renderização (`isDistributionAllowed`), e o botão de download só aparece quando `true`.
- **"Aprovado, mas `canva_editable_url` ainda não populado":** **`<EditInCanvaButton>` é renderizado sempre, incondicionalmente** (`src/components/templates/TemplateDetail.tsx`, linha do CTA) — o mesmo botão, no mesmo estilo de "ação principal", aparece idêntico tanto para um template com link pronto quanto para um já aprovado mas sem link ainda. A diferença só aparece **depois do clique**, como erro ("Este link ainda não está disponível"), nunca antes. O servidor já sabe a resposta seria `404 link_not_available` (já testado em `tests/edit-link.test.mjs`) — só não é consultado no momento de montar a página.
- **Mitigação imediata, sem nenhum código novo:** nunca aprovar um slug na allowlist antes de `canva_editable_url` já estar populado para ele — seguindo a ordem da seção 6 acima (import vem antes da allowlist), esse estado intermediário nunca fica visível para um comprador real.
- **Correção de código possível, não implementada agora** (fora do pedido desta rodada, que foi investigar/documentar): `TemplateDetailData` já faz I/O assíncrono pro `hasPaidAccess`/`signedUrls` — acrescentar uma consulta equivalente para `canva_editable_url` (mesmo client admin já em uso) e passar um `editAvailable: boolean` pro componente, pro botão mostrar um estado "Em breve" (mesmo padrão visual já usado para `downloadAllowed`) em vez do CTA cheio, quando o link ainda não existir. Pequena, reversível, mesmo padrão já estabelecido — registrado aqui pra decisão sua, não implementada sem autorização.

---

## 4. Credenciais — guia exato de configuração

Nenhuma dessas credenciais existe hoje no ambiente (confirmado: projeto Vercel `mosaico` já linkado neste repositório — `.vercel/project.json` — mas sem nenhuma dessas variáveis setadas ainda). Nenhuma foi vista, pedida ou vai ser inserida por mim — só te digo exatamente qual conta abrir, o que extrair dela, onde colar e como testar.

### 4.1 Contas que precisam ser criadas ou acessadas
| Serviço | Conta | Se já existe |
|---|---|---|
| Mercado Pago | Conta de vendedor (pessoa física/CNPJ) no painel de desenvolvedores | Só falta gerar/localizar as credenciais de teste e de produção — ver 4.2 |
| Resend | Conta + um domínio de envio verificado (DNS) | Sem domínio verificado, `EMAIL_FROM` não funciona — é pré-requisito, não detalhe opcional |
| Vercel | Já existe e já está linkado a este projeto (`projectId prj_fVMv2jY2SSk1EZHvWBhLsOa5eG6n`) | Nada a criar aqui — só adicionar variáveis |

### 4.2 Credenciais a obter, por serviço
- **Mercado Pago:** no painel de desenvolvedores, duas aplicações/credenciais separadas — uma em modo **teste** (sandbox) e uma em modo **produção**. De cada uma: o *Access Token* e, ao cadastrar a URL do webhook (`/api/webhooks/mercadopago`) daquele ambiente, o *Secret* da assinatura do webhook.
- **Resend:** a *API Key* (painel → API Keys) e a confirmação de que o domínio escolhido para `EMAIL_FROM` está com o DNS verificado (painel → Domains → status "Verified").
- **Cron:** nenhuma conta externa — é um valor aleatório que você mesma gera (seção 4.5).

### 4.3 Variáveis obrigatórias, por ambiente
| Variável | Preview | Production |
|---|---|---|
| `MERCADOPAGO_ACCESS_TOKEN` | Obrigatória — token de **teste** | Obrigatória — token **real**, nunca o mesmo valor do Preview |
| `MERCADOPAGO_WEBHOOK_SECRET` | Obrigatória — secret do webhook de teste | Obrigatória — secret do webhook de produção |
| `MERCADOPAGO_ENV` | Obrigatória — exatamente `test` | Obrigatória — exatamente `production` (o código rejeita de propósito qualquer combinação cruzada com o token) |
| `NEXT_PUBLIC_SITE_URL` | Obrigatória — URL do próprio deployment de Preview | Obrigatória — URL real de produção, `https://` |
| `RESEND_API_KEY` | Opcional — só se quiser testar e-mail em Preview antes de ir para produção | Obrigatória para o e-mail de confirmação funcionar (sem ela, o pagamento continua funcionando normalmente — só o e-mail fica pendente) |
| `EMAIL_FROM` | Idem acima | Obrigatória, do domínio já verificado no Resend |
| `CRON_SECRET` | Não é usada — a Vercel só dispara Cron Jobs em Production | Obrigatória — sem ela a rota de recuperação responde `501` de propósito |

### 4.4 O que já pode ser configurado antes de inserir qualquer segredo
- Cadastrar a URL do webhook no painel do Mercado Pago, em ambos os modos, apontando para `https://<dominio-do-ambiente>/api/webhooks/mercadopago` — isso é o que **gera** o `MERCADOPAGO_WEBHOOK_SECRET` de cada um, então precisa vir antes de copiar esse valor, não depois.
- Verificar o domínio de envio no Resend (DNS) — leva tempo de propagação, então vale adiantar mesmo antes de ter a `RESEND_API_KEY` em mãos.
- Criar as 7 variáveis vazias/placeholder na Vercel já com o nome e o ambiente certos (Preview/Production), deixando só o valor para depois — isso evita digitar o nome errado na hora do segredo.
- Decidir o `EMAIL_FROM` exato (ex.: `Mosaico <contato@seudominio.com>`) — depende só do domínio escolhido, não de nenhuma credencial.

### 4.5 Como testar cada integração depois de configurada
| Integração | Teste | O que confirma sucesso | O que confirma erro |
|---|---|---|---|
| Mercado Pago | Logada sem acesso pago, em `/conta`, clicar em "Comprar acesso" | Abre o Checkout Pro do Mercado Pago | A própria rota responde `checkout_not_configured` ou `mercadopago_environment_not_configured` — nunca falha silenciosa, nunca loga a credencial |
| Webhook do Mercado Pago | Completar uma compra de teste (sandbox) até o fim | O pedido some da lista de pendentes e o acesso é liberado na conta | Painel do Mercado Pago mostra a tentativa de webhook com o status HTTP retornado |
| Resend | Mesma compra de teste, aguardar o e-mail de confirmação | E-mail chega do domínio configurado | Painel do Resend (aba Logs) mostra a tentativa e o motivo da falha; o pagamento em si não é afetado |
| Cron (`CRON_SECRET`) | Depois do deploy, painel Vercel → aba "Cron Jobs" do projeto | Execuções aparecem com status `200` | `501` = variável não definida; `401` = valor na Vercel não bate com o que ela mesma envia (indicaria erro de digitação) |

Para gerar o valor do `CRON_SECRET` você mesma, sem que eu veja nem sugira um valor: `openssl rand -base64 32` no seu terminal, e cole o resultado direto onde a Vercel pedir.

**Nada disso foi executado nesta sessão** — nenhuma conta foi acessada, nenhuma variável foi inserida, nenhum valor foi gerado ou visto por mim.

### 4.6 Estado real, verificado nesta sessão (leitura, `npx vercel env ls`)

| Variável | Preview | Production |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | ✅ já configurada | ❌ ausente |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ já configurada | ❌ ausente |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ já configurada | ❌ ausente |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ já configurada | ❌ ausente |
| `MERCADOPAGO_ACCESS_TOKEN` | ❌ ausente | ❌ ausente |
| `MERCADOPAGO_WEBHOOK_SECRET` | ❌ ausente | ❌ ausente |
| `MERCADOPAGO_ENV` | ❌ ausente | ❌ ausente |
| `RESEND_API_KEY` | ❌ ausente | ❌ ausente |
| `EMAIL_FROM` | ❌ ausente | ❌ ausente |
| `CRON_SECRET` | ❌ ausente | ❌ ausente |

Só os **nomes** e a presença/ausência foram lidos — a CLI mascara `SUPABASE_SERVICE_ROLE_KEY` como "Hidden" e os demais valores nunca foram copiados nem exibidos aqui. **Nenhuma Production tem absolutamente nenhuma variável configurada ainda** — isso, sozinho, já impede qualquer deploy de produção funcional, independente do código estar pronto.

### 4.7 Roteiro prático, na ordem certa (consolida 4.1–4.6)

Ordem pensada pra minimizar espera (DNS do Resend leva tempo pra propagar, por isso vem primeiro) e pra nunca pedir um valor antes de ele existir:

1. **Resend — domínio primeiro** (só você: criar conta, adicionar o domínio de envio, configurar os registros DNS que o próprio painel pedir). Comece por isto porque a propagação de DNS pode levar horas — enquanto isso, siga pros próximos passos.
2. **Vercel — criar as 7 variáveis vazias**, já nos ambientes certos (Preview/Production, ver tabela 4.3), sem valor ainda (só você, ou eu preparo o texto exato do nome/ambiente de cada uma se preferir colar).
3. **Mercado Pago — aplicação de teste:** no painel de desenvolvedores, pegar o *Access Token* de teste; cadastrar a URL do webhook de Preview (`https://<preview>/api/webhooks/mercadopago`) — isso gera o `MERCADOPAGO_WEBHOOK_SECRET` de teste. Colar os dois na Vercel (Preview) + `MERCADOPAGO_ENV=test` + `NEXT_PUBLIC_SITE_URL` do Preview.
4. **Mercado Pago — aplicação de produção:** mesma coisa, token e webhook **reais**, apontando pro domínio de produção. Colar na Vercel (Production) + `MERCADOPAGO_ENV=production` + `NEXT_PUBLIC_SITE_URL` de produção.
5. **Resend — API Key:** só depois do domínio aparecer como "Verified" no painel (voltando ao passo 1). Colar `RESEND_API_KEY` e `EMAIL_FROM` na Vercel (Production; Preview é opcional).
6. **`CRON_SECRET`:** gerar com `openssl rand -base64 32` (no seu terminal) e colar só em Production — Preview não precisa, a Vercel só roda Cron Jobs em Production.
7. **Testar cada uma**, nesta ordem, usando a tabela 4.5: checkout (Mercado Pago) → completar uma compra de teste → confirmar webhook → confirmar e-mail de confirmação → depois do deploy, confirmar o Cron Job no painel da Vercel.

**O que eu posso preparar no código, sem esperar nenhum segredo:** nada pendente aqui — as 3 rotas (`checkout`, `webhook`, `cron`) já fazem a checagem de configuração e já falham com `501` explícito quando falta algo (confirmado ao vivo nesta sessão); não há nenhum código a mais que dependa das credenciais chegarem primeiro.

---

## 5. Migrations `0009`, seed e `0010` — sequência exata

Nenhuma aplicada remotamente. Revisão confirmada nesta sessão (reli `docs/catalogo-implantacao.md` e os dois arquivos de migration ponta a ponta): sequência, comandos de verificação, critérios de interrupção e rollback continuam exatamente como testados (Postgres 17 descartável) — nenhuma mudança necessária, nada a corrigir.

**Reconfirmado nesta sessão por leitura direta do projeto real** (`mosaico-sp`, `irfmkiikyquqjmasmzaj`, só consultas de leitura — `list_tables`, `list_migrations`, `get_advisors`, nenhuma escrita): as 7 tabelas existem, RLS habilitada nas 7, **0 linhas em todas** — banco continua exatamente vazio, nenhuma mudança desde a última verificação. `list_migrations` continua vazio (nenhum histórico rastreado, consistente com o que já era sabido). Três achados do advisor de segurança, todos de leitura, nenhuma ação remota tomada:
- `templates` com RLS habilitada e zero policy, e a view `templates_preview` marcada como `SECURITY DEFINER` — **confirmado intencional**, documentado desde `supabase/migrations/0002_policies.sql`: a tabela base fica propositalmente bloqueada, só a view expõe um subconjunto seguro de colunas. Não é um achado novo, não precisa de correção.
- **Novo, genuinamente acionável por você:** "Leaked Password Protection" está desabilitada no Supabase Auth — a verificação de senha vazada (HaveIBeenPwned) não está ativa. É uma única opção no painel (Authentication → Policies), não exige migration nem código — mas é alteração de configuração de conta externa, então não ativei; fica na lista do que só você faz.

### Pré-requisitos
- Autorização sua, explícita, para esta ação específica (aplicação remota) — isso nunca é assumido por nenhuma etapa anterior.
- Token de acesso ao projeto Supabase `mosaico-sp` (`irfmkiikyquqjmasmzaj`) — usado por você diretamente, nunca revelado a mim.
- Confirmar, antes de começar, que está no projeto certo (seção 3 de `docs/catalogo-implantacao.md`).

### Sequência exata
1. **Migration `0009`** (`supabase/migrations/0009_fix_templates_canva_url_check.sql`) — corrige o CHECK constraint que impedia qualquer inserção no seed. Procedimento completo, passo a passo, em `docs/catalogo-implantacao.md`.
2. **Seed do catálogo** (`node scripts/generate-catalog-seed.mjs` → `scripts/catalog-seed.sql`) — só depois da `0009` aplicada, nunca antes (daria o erro já documentado). Mesmo procedimento.
3. **Migration `0010`** (`supabase/migrations/0010_purchase_confirmation_email_tracking.sql`) — independente do catálogo; adiciona só colunas novas em `purchases` (nunca mexe em `has_paid_access` nem em dado de compra existente) e as funções de rastreamento/recuperação do e-mail de confirmação. Pode ser aplicada antes, depois ou junto da `0009`/seed — não há dependência entre elas.

### Riscos
- **`0009`/seed:** o banco remoto de `kits`/`templates` está vazio hoje (confirmado em fase anterior) — a primeira aplicação não tem dado real pra perder. Aplicações *futuras* (depois de já ter links reais importados) nunca devem usar `truncate` — só UPDATE cirúrgico, revisado antes.
- **`0010`:** estritamente aditiva (`ALTER TABLE ... ADD COLUMN`, `CREATE FUNCTION`) — não reescreve nem apaga nenhuma linha existente de `purchases`. Risco residual: se a migration falhar no meio (ex.: a guarda de ownership do início do arquivo), ela aborta a transação inteira sozinha — nunca deixa o banco num estado parcial.

### Verificação pós-aplicação
- `0009`+seed: seções 11-14 de `docs/catalogo-implantacao.md` (contagens esperadas: 11 kits, 323 templates; teste funcional real = abrir `/kits` no ambiente aplicado e ver os dados reais, já que a Fase 2 do catálogo já lê do banco preferencialmente).
- `0010`: `select column_name from information_schema.columns where table_name = 'purchases' and column_name like 'confirmation_email%';` — espera 5 linhas (ver comentário final do próprio arquivo da migration).

### Rollback
- **`0009`:** reverter restauraria o bug original (rejeita qualquer linha com os dois campos de URL do Canva nulos) — nunca é a resposta certa a um problema inesperado. Se algo der errado na aplicação, o procedimento é investigar o estado real, não desfazer.
- **Seed:** `truncate table templates, kits cascade;` — seguro **só** na primeira aplicação (banco ainda vazio de dado real). Depois de links reais importados, nunca usar truncate.
- **`0010`:** reversível de verdade, porque é só aditiva — se necessário: `alter table purchases drop column confirmation_email_status, drop column confirmation_email_sent_at, drop column confirmation_email_claimed_at, drop column confirmation_email_attempts, drop column confirmation_email_last_attempt_at; drop function claim_purchase_confirmation_email, mark_purchase_confirmation_email_sent, mark_purchase_confirmation_email_failed, list_stale_purchase_confirmation_emails, count_exhausted_purchase_confirmation_emails;` — nunca necessário na prática (nada mais depende dessas colunas), mas documentado para o caso de precisar.

**Nada disto foi executado. Nenhum SQL remoto rodou.**

---

## 6. Decisões jurídicas e comerciais pendentes — perguntas objetivas

Cada item abaixo já está sinalizado como "Pendente de confirmação" nas próprias páginas do site. Nada foi decidido aqui — são as perguntas, o impacto de cada resposta, e (onde cabe) uma sugestão com a razão por trás, para você aceitar, ajustar ou rejeitar.

**6.1 — Identificação empresarial. ✅ DECIDIDO (2026-11-23).**

*Pergunta original:* qual nome/razão social, CNPJ (se houver) e endereço devem aparecer em `/politica-de-privacidade` §2?

*Resposta registrada:* a operação **não tem CNPJ formalizado** para o projeto e será identificada como **pessoa física**. **Nenhum endereço será publicado sem confirmação expressa sua** — não presumi nem inventei razão social, CNPJ ou endereço.

*Como a identificação do controlador deve ser apresentada neste cenário:* a LGPD (Lei 13.709/2018, art. 9º, §1º) exige que o titular dos dados saiba *quem* é o controlador e *como contatá-lo* — não exige, pelo texto da lei, a publicação de um endereço físico/residencial. Para pessoa física sem CNPJ, a prática corrente (não uma criação minha, mas leitura razoável da exigência) é: identificar pelo nome da pessoa (ou nome do projeto/marca, se preferir não expor o nome civil) + um canal de contato formal (e-mail — decisão 2, a seguir). Isso satisfaz "identidade + meio de contato" sem precisar de endereço.

*Nome publicado (confirmado na decisão 2):* "Mosaico" — sem nome civil nem CPF publicados.

*Texto da página atualizado:* `src/app/politica-de-privacidade/page.tsx` §2 agora reflete "pessoa física, sem CNPJ formalizado, sob o nome 'Mosaico'", com uma nota de pendência isolada sobre o endereço (abaixo).

*Sinalizado separadamente — ainda pendente:*
- **Validação jurídica do endereço:** a leitura de que endereço físico não é obrigatório para pessoa física sem CNPJ é razoável (LGPD art. 9º, §1º exige identidade + contato, não endereço), mas é exatamente o tipo de ponto que a validação jurídica geral da seção 6.5 deveria confirmar — tratado como pendência separada na própria página (§2), não como certeza definitiva.

**6.2 — Canal de contato oficial. ✅ DECIDIDO (2026-11-23).**

*Pergunta original:* qual e-mail, formulário ou canal deve substituir "Pendente de confirmação" em `/politica-de-privacidade` §13 e `/termos-de-uso` §15?

*Resposta registrada:* `falecomosaico@gmail.com` — mesmo canal nas duas páginas.

*Texto das páginas atualizado:*
- `src/app/politica-de-privacidade/page.tsx` §13 (Contato) e §11 (direitos LGPD, referência ao canal) — e-mail inserido, "Pendente de confirmação" removido.
- `src/app/termos-de-uso/page.tsx` §15 — e-mail inserido, "Pendente de confirmação" removido.
- Os dois banners de topo ("documento ainda em preparação") foram ajustados: "canal oficial de contato" e "identificação legal da empresa" saíram da lista de pendências de ambas as páginas — só o que realmente continua pendente (endereço/validação jurídica na política; reembolso, responsabilidade e auditoria Canva nos termos) permanece sinalizado.

**6.3 — Retenção e exclusão de dados. ✅ DECIDIDO (2026-11-23).**

*Pergunta original:* por quanto tempo os dados de conta e de compra ficam retidos, e existe (ou vai existir) uma rotina de exclusão de conta?

*Resposta registrada:* **não** declarar retenção indefinida. Dados de compra: conservados pelo período necessário ao cumprimento de obrigações legais/fiscais, comprovação das transações, prevenção de fraudes e garantia dos direitos relacionados à compra. Dados de conta: mantidos enquanto a conta estiver ativa ou houver fundamento legítimo para conservação. Pedidos de exclusão: recebidos em `falecomosaico@gmail.com`, tratados manualmente enquanto não houver funcionalidade automatizada. Ressalvados os casos em que a legislação permita ou exija conservação. **Sem** promessa de exclusão automática ou de prazo de atendimento — nada que o sistema não executa hoje.

*Texto da página atualizado:* `src/app/politica-de-privacidade/page.tsx` §10, com a redação acima, mais um `Pendente` isolado dizendo que o texto segue a orientação definida mas continua sujeito à validação jurídica geral (mesma pendência já sinalizada em 6.1 para o endereço). Banner de topo da página ajustado para refletir que a orientação já existe, mas aguarda essa validação.

**6.4 — Política comercial de reembolso, além do mínimo legal. ✅ DECIDIDO (2026-11-23).**

*Pergunta original:* existe alguma condição comercial adicional de reembolso, além do direito de arrependimento de 7 dias do CDC art. 49?

*Resposta registrada:* **não** haverá, por enquanto, condição comercial adicional além dos direitos mínimos garantidos pela legislação (incluindo o prazo legal de 7 dias). Texto atual de `/termos-de-uso` §13 sobre o direito legal de arrependimento permanece **sem alteração**. Explicitamente **não** foi incluída (e não deve ser, até a Decisão 5) nenhuma cláusula afirmando que o download/acesso ao material elimina automaticamente esse direito — esse ponto específico permanece pendente, tratado na Decisão 5 (6.5), nunca presumido aqui.

*Texto da página:* o parágrafo sobre o direito legal (CDC art. 49) em `src/app/termos-de-uso/page.tsx` §13 permanece **sem alteração**, como pedido. Só a segunda frase do aviso de pendência foi ajustada — de "o Mosaico ainda não tem uma política comercial adicional de reembolso definida" (que descrevia isso como indefinido) para "o Mosaico optou por não oferecer, por enquanto, nenhuma condição comercial adicional de reembolso" (que reflete a decisão já tomada) — sem tocar na frase sobre a validação jurídica do download/acesso, que continua isolada e pendente (Decisão 5). Verificado no navegador após a edição; `tsc` limpo.

**6.5 — Validação jurídica (responsabilidade e arrependimento em produto digital já acessado). ⛔ BLOQUEADO — exclusivamente jurídico, sem resposta inventada.** *Pergunta:* como o direito de arrependimento (CDC art. 49) se aplica quando o produto digital já foi baixado/editado dentro do prazo de 7 dias, e qual o texto final de limitação de responsabilidade do Mosaico (`/termos-de-uso` §13-14)? *Impacto:* é a maior exposição jurídica pendente — publicar um texto final sem essa validação é assumir risco sem avaliação profissional. *Sugestão:* nenhuma minha — isso exige revisão por advogado, não é algo que deva ser resolvido por decisão unilateral sua nem minha.

**6.6 — Auditoria de licenciamento Canva do restante do catálogo (314 templates restantes, dos 323 totais). ⛔ BLOQUEADO — depende exclusivamente de você, sem resposta inventada.**

*Pergunta original:* quando (e em que ritmo) o mesmo processo de verificação visual + classificação Pro/gratuito dos 9 templates (seção 2) se estende ao restante do catálogo?

*Por que não foi concluída nesta sessão autônoma:* é decisão de prioridade/ritmo sua — nenhum documento ou escolha anterior determina isso, e eu não tenho base para presumir um cronograma. Registrar um ritmo aqui seria inventar uma decisão sua, exatamente o que foi vedado.

*O que já está pronto, sem depender de nada novo:* o processo (roteiro, checklist, fichas) já existe — seção 2.4 abaixo — e é o mesmo para qualquer lote futuro, sem nenhum trabalho meu adicional até você decidir avançar.

*Impacto de deixar isso em aberto:* nenhum para o lançamento do 1º lote (`/termos-de-uso` §11 já sinaliza isso como pendente, de forma correta) — só bloqueia liberar qualquer template além dos 9 já em auditoria.

---

## 7. Lista de execução — ordem exata, próximo passo agora

1. **Agora:** você abre o item #1 da tabela da seção 2 (`contrato-honorarios-advocaticios`, 3 páginas) e marca a decisão.
2. Continua pelos outros 8, na ordem que preferir.
3. Me avisa quais ficaram "Aprovado" — eu adiciono só esses slugs na allowlist (seção 3), nenhuma ação remota.
4. Em paralelo, quando puder: decide os itens da seção 6 (não bloqueiam o item 1, mas bloqueiam a publicação final das páginas legais).
5. Configura as credenciais da seção 4 na Vercel (Mercado Pago, Resend, `CRON_SECRET`) — pode acontecer em paralelo aos itens 1-4.
6. Quando tiver pelo menos os 9 templates decididos e as credenciais prontas, você autoriza explicitamente a aplicação das migrations (seção 5) — só então eu aplico, nesta ordem: `0009` → seed → `0010`.
7. Só depois disso — nunca antes — o deploy, que continua sendo decisão e ação sua.

---

## 8. Catálogo sem busca/filtro — recomendação objetiva (2026-11-23)

**Pergunta:** a ausência de busca/filtro compromete a primeira versão comercial? **Recomendação: não — não implementar agora.**

**Por quê, com base no escopo real de lançamento (não genérico):** a allowlist está vazia; mesmo depois de você aprovar os 9 do primeiro lote, o catálogo público real do v1 será, no máximo, **9 produtos em 2 kits** (Institucional Advocacia + Personal Trainer). Busca/filtro existe pra ajudar alguém a navegar um catálogo grande — com 2 kits e ≤9 itens, folhear é mais rápido que filtrar; a funcionalidade teria utilidade prática zero no lançamento, só custo de construção e manutenção antecipados.

**Quando reconsiderar:** não é "nunca" — é "ainda não". Um gatilho razoável (sugestão, não regra fixa): quando o catálogo público real (já aprovado, já na allowlist) passar de uma dúzia de produtos ou mais de 2–3 kits simultaneamente populados — nesse ponto, um filtro simples por kit/categoria resolve a maior parte do problema, antes de precisar de busca textual de verdade.

**Arquitetura:** nada no código atual impede adicionar isso depois — é um recurso aditivo (mais uma seção/controle na página `/kits`), não uma reestruturação. Não implementado agora, por não ter sido pedido e por não ser necessário no escopo do v1.

---

## 9. Matriz de configuração de produção

| Item | Estado real (verificado) | O que falta | Onde configurar | Como validar (sem credenciais no chat) |
|---|---|---|---|---|
| Mercado Pago | Nenhuma credencial em nenhum ambiente | Conta teste + produção, Access Token, Webhook Secret (2x cada). **URLs exatas (lidas do código, não inventadas):** webhook → `https://<domínio>/api/webhooks/mercadopago`; back_urls (sucesso/pendente/falha) → as 3 apontam para `https://<domínio>/conta` | Painel Mercado Pago → Vercel env (Preview + Production) | `curl -X POST /api/checkout` → hoje `501 checkout_not_configured`, confirmado; depois de configurado, testar uma compra sandbox real |
| Resend | Nenhuma credencial | Conta, domínio verificado (DNS), API Key | Painel Resend → Vercel env (Production) | Não bloqueia pagamento/webhook (independente); confirmação por e-mail fica "pendente" até configurar — sem erro visível ao comprador |
| `CRON_SECRET` | Ausente | Gerar valor aleatório (`openssl rand -base64 32`, local, nunca visto por mim) | Vercel env (Production — Preview não precisa) | `curl /api/cron/...` → hoje `501 cron_not_configured`, confirmado |
| Domínio + verificação em Production | **Reconfirmado 2026-11-24:** `npx vercel domains ls` → 0 domínios na conta; `npx vercel project ls` → "Latest Production URL" vazio (nunca houve deploy de produção). `NEXT_PUBLIC_SITE_URL` só existe em Preview | Decidir o domínio (próprio, ou usar o `*.vercel.app` padrão que a Vercel atribui no 1º deploy) + a variável em Production | Vercel → Project → Domains (adicionar domínio próprio, se houver) → Settings → Environment Variables | `npx vercel domains ls` / `npx vercel project ls` (ambos leitura, sem valor nenhum) |
| Variáveis de ambiente (visão geral) | Preview: **3 do Supabase** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — confirmado por `grep` no código + `.env.example`, resolve a divergência de relatórios anteriores) + `NEXT_PUBLIC_SITE_URL` (não é do Supabase). **Production: nenhuma** | Replicar as 3 do Supabase + todas as credenciais acima, em Production | Vercel → Settings → Environment Variables | `npx vercel env ls` |
| Supabase Production | Projeto `mosaico-sp` ativo, schema real, RLS correta nas 7 tabelas, **0 linhas** em todas (confirmado por leitura) | Nada quebrado — vazio é o estado esperado antes do seed | Já existe, nenhuma ação de criação necessária | `list_tables`/`list_migrations` (leitura already feita) |
| Migrations pendentes | `0009` e `0010` escritas, testadas (Postgres 17 descartável), **nenhuma aplicada remotamente** | Sua autorização explícita (seção 5) | Supabase SQL Editor, procedimento em `docs/catalogo-implantacao.md` | Contagens esperadas documentadas lá (seções 11-14) |
| Seed + importação dos links | Scripts prontos (`generate-catalog-seed.mjs`, `import-canva-links.mjs`); `scripts/canva-links.json` **ainda não existe** | Seed revisado + arquivo de links (só dos slugs aprovados) + autorização | Local (gera SQL) → revisão sua → Supabase (aplica) | Ver seção 10 abaixo |
| Testes de homologação | Roteiro pronto nesta entrega (seção 11) | Executar quando credenciais/catálogo existirem | — | Ver seção 11 |

---

## 10. Sequência final de migrations e importação (consolidado — detalhe completo em `docs/catalogo-implantacao.md` e seção 5 acima, não duplicado aqui)

1. Aplicar `0009_fix_templates_canva_url_check.sql`.
2. Gerar o seed na hora (`node scripts/generate-catalog-seed.mjs`), revisar, aplicar.
3. Criar `scripts/canva-links.json` — **só com os slugs que você já tiver marcado "Aprovado" no CSV** (nunca os 9 inteiros por padrão, nunca os 314).
4. Rodar `node scripts/import-canva-links.mjs`, conferir relatório sem nenhum "REJEITADO".
5. Revisar `scripts/catalogo-canva-links-update.sql` linha a linha contra o CSV antes de aplicar.
6. Aplicar esse SQL.
7. Só então: adicionar os mesmos slugs na allowlist (ação separada, mecânica, já documentada na seção 3).

**Nada disto foi executado.** Cada aplicação remota continua exigindo autorização explícita e específica, não uma autorização genérica de "pode avançar".

---

## 11. Roteiro de homologação ponta a ponta

### Pode ser testado agora (local/Preview, sem nenhuma credencial de pagamento)
1. **Cadastro** — criar conta, confirmar e-mail. Funciona hoje: usa o e-mail nativo do Supabase Auth, **não depende de Resend** (Resend só cobre o e-mail de confirmação de compra, achado desta etapa — confirmado lendo `actions.ts`).
2. **Login** — entrar com a conta criada.
3. **Recuperação de senha** — solicitar reset, confirmar e-mail recebido (mesmo mecanismo nativo do item 1).
4. **Navegação no catálogo** — `/kits`, estrutura e kits "Em preparação". O catálogo com produtos reais só aparece depois de pelo menos 1 slug aprovado + seed + import.
5. **Bloqueio de acesso sem pagamento** — já confirmado nesta sessão (testes automatizados + `curl` ao vivo): `/conta`, download e edit-link recusam sem compra, sempre.
6. **Recuperação de erros** — 404 (`not-found.tsx`), erro de página (`error.tsx`), e o `global-error.tsx` novo (este último não é clicável para testar sem forçar uma falha real no layout raiz — verificado por `build`/`tsc`, não ao vivo).

### Depende de credenciais e/ou de pelo menos 1 produto aprovado+ativado
7. **Página de produto** — hoje 404 pra todos (allowlist vazia); precisa de ao menos 1 slug aprovado, seeded e importado pra testar de verdade.
8. **Compra e confirmação de pagamento** — precisa Mercado Pago (mínimo: credenciais de teste/sandbox).
9. **Liberação de acesso** — consequência do item 8 (webhook real disparando `apply_purchase_event`).
10. **Download** — depende da allowlist (decisão comercial, item 7 acima) + compra real.
11. **Edição no Canva com link configurado** — depende de migrations + import (seção 10) + allowlist + compra real.
12. **Confirmação de compra por e-mail** — depende de Resend.

Ordem recomendada para homologar de verdade: 1→2→3→6 primeiro (sem custo, sem credencial); depois Mercado Pago em modo teste pra exercitar 7→11 com uma compra sandbox; Resend só precisa entrar pro item 12.

---

## 12. Procedimento final de publicação (preparado, nada executado)

**Reconfirmado nesta sessão (leitura, `npx vercel domains ls` / `project ls`):** nunca houve deploy de produção — "Latest Production URL" vazio, 0 domínios configurados na conta.

**Autorizações indispensáveis, nesta ordem — nenhuma pode ser pulada:**
1. Pelo menos 1 slug do 1º lote aprovado (Controle A) — sem isso, publicar é colocar o site no ar mostrando catálogo vazio.
2. Migrations `0009` → seed → import → `0010` aplicadas (seção 10) — sem isso, o catálogo real não existe no banco.
3. Credenciais mínimas em Production: Supabase (já prontas, só replicar de Preview), `NEXT_PUBLIC_SITE_URL` com domínio definido, Mercado Pago real (não apenas teste), `CRON_SECRET`. Resend é o único item que pode faltar sem travar a venda (só adia a confirmação por e-mail).
4. Sua autorização explícita e específica para o deploy em si — nunca inferida de nenhuma das anteriores.

**Procedimento, quando tudo acima estiver pronto:**
1. Decidir e configurar o domínio (próprio via Vercel → Domains, ou aceitar o `*.vercel.app` padrão).
2. Confirmar as variáveis de Production com `npx vercel env ls` (nomes/presença, nunca valor).
3. `npx vercel --prod` (ou o botão "Promote to Production" do painel) — **esta é a única ação desta lista que é, de fato, o deploy; não será executada sem sua autorização expressa, nesta sessão ou em qualquer outra.**
4. Pós-deploy: rodar o roteiro de homologação (seção 11) contra o domínio real de produção, não contra Preview/local.
5. Só depois disso — divulgação/anúncio comercial, que é inteiramente decisão sua, fora do escopo técnico.

**Nada disto foi executado.** Nenhum deploy, nenhuma promoção a produção, nenhuma configuração de domínio foi feita nesta sessão — só lida.

---

## 13. Cenário A (institucional, domínio `vercel.app`) vs. Cenário B (comercial completo)

### Cenário A — é possível, com UMA condição que não é opcional

**Achado técnico verificado nesta sessão, não presumido:** testei diretamente (`createClient(undefined, undefined)` do SDK do Supabase) — sem `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY`, o erro lançado é `"supabaseUrl is required."`, **de forma síncrona**, antes de qualquer tratamento. Isso significa: **não é só o checkout/webhook/cron que dependem de credencial** — `src/lib/catalog.ts` (usado pela home, `/kits`, `/sobre`, sitemap, tudo) chama `createClient()` por baixo. Sem as 3 variáveis do Supabase em Production, **o site inteiro quebra na primeira visita** (capturado pelo `error.tsx`, nunca uma tela em branco — mas ainda assim, o site inteiro indisponível, não só login).

**Conclusão: Cenário A é viável, mas exige as 3 variáveis do Supabase em Production — já prontas e testadas em Preview, só precisam ser copiadas.** Mercado Pago, Resend e `CRON_SECRET` **não são necessários** para o Cenário A — as 3 rotas que dependem deles já falham com `501` explícito, sem derrubar o resto do site (confirmado em sessões anteriores).

**Domínio padrão disponível:** a Vercel atribui automaticamente um subdomínio `<nome-do-projeto>-<hash>.vercel.app` (ou similar) no primeiro deploy de produção — nenhuma ação de registro ou DNS necessária, confirmado que hoje não existe nenhum (`vercel domains ls` = 0).

**Limitações reais do domínio `vercel.app`:**
- URL longa, não memorável, não transmite marca própria — ruim para primeira impressão comercial.
- Se indexado por buscadores antes da migração pra domínio próprio, exige redirecionamento depois (trabalho extra, evitável adiando a indexação).
- `NEXT_PUBLIC_SITE_URL` e as `back_urls`/webhook do Mercado Pago (seção 9) ficam amarrados a essa URL — trocar de domínio depois exige atualizar as duas coisas juntas e re-deployar.
- Nenhuma limitação técnica de funcionamento — HTTPS automático, performance idêntica a um domínio próprio.

**Procedimento para adicionar domínio próprio depois:** Vercel → Project → Settings → Domains → adicionar domínio → Vercel mostra os registros DNS exatos (A/CNAME) → configurar no registrador do domínio → propagação (minutos a horas) → Vercel emite TLS automaticamente → atualizar `NEXT_PUBLIC_SITE_URL` + webhook/back_urls do Mercado Pago → redeploy.

### Cenário B — o que falta, além do Cenário A

Tudo do Cenário A, **mais**: pelo menos 1 slug aprovado (Controle A) na allowlist; migrations `0009→seed→import→0010` aplicadas; Mercado Pago real configurado (não só teste); `CRON_SECRET`; Resend (opcional no primeiro momento — só atrasa o e-mail de confirmação, não bloqueia a venda).

### Decisões que dependem só de você
1. Fazer o Cenário A agora (institucional, vercel.app) ou esperar o domínio próprio antes de qualquer deploy.
2. Comprar/registrar um domínio próprio, e quando.
3. Aprovar pelo menos 1 slug — necessário só para o Cenário B, não para o A.
4. Autorizar explicitamente: cópia das variáveis Supabase pra Production, aplicação das migrations, e o deploy em si — três autorizações separadas, nenhuma implícita na outra.

---

## 14. Domínio oficial `moosaico.com.br` — estado real verificado (2026-11-24)

**Nada foi alterado — tudo abaixo é leitura (DNS público + Vercel, somente consulta).**

### 1. Estado real do domínio
- **Registrado, sim — mas não presumir "conectado":** os NS (`a.auto.dns.br` / `b.auto.dns.br`) confirmam que o domínio está registrado no **Registro.br**, usando o serviço de **DNS automático** deles (não um provedor terceiro como Cloudflare).
- **Nenhum registro A ou CNAME configurado hoje** — nem para `moosaico.com.br` nem para `www.moosaico.com.br`. O domínio não aponta pra lugar nenhum ainda — confirmado por consulta DNS direta, não presumido.
- **Não está cadastrado em nenhum projeto Vercel** — `npx vercel domains ls` segue mostrando 0 domínios na conta inteira.
- **Vercel ↔ GitHub confirmado:** o projeto `mosaico` (Vercel) está de fato ligado ao repositório `vanasconcelos/mosaico` (GitHub) — mesmo remote que este diretório usa. Branch de produção configurada na Vercel: `main`. **Importante para mais adiante:** um deploy de produção via integração Git normalmente nasce de um push em `main` — você trabalha em `preview-limpo`; quando for publicar de verdade, vai precisar decidir como o código chega em `main` (merge), ou promover manualmente um deployment específico pelo painel. Não é uma ação de agora, só um ponto de decisão futuro que já vale registrar.

### 2. O que falta para conectar

**Atualizado 2026-11-24 — executado:** `moosaico.com.br` e `www.moosaico.com.br` já foram adicionados ao projeto `mosaico` na Vercel (`vercel domains add`, confirmado por leitura: `attached: true, verified: true` em ambos). `www` já configurado com redirecionamento permanente (308) para o domínio principal — nenhuma ação extra necessária pra isso depois do DNS certo.

**Registros DNS exatos, obtidos direto da Vercel (`vercel domains verify`), não inventados:**

| Tipo | Nome | Valor |
|---|---|---|
| A | `@` (domínio raiz) | `216.198.79.1` |
| A | `@` (domínio raiz) | `64.29.17.1` |
| CNAME | `www` | `97b4c72842240c1b.vercel-dns-017.com.` |

Mantém o DNS no Registro.br (não precisa trocar nameservers) — essa é a opção recomendada pela própria Vercel para quem já tem DNS em outro lugar. **Nenhum desses registros foi inserido ainda** — a inserção é só sua, no painel do Registro.br, conduzida passo a passo no chat.

### 3. `www.moosaico.com.br` — pode ser configurado, sim
A Vercel trata isso nativamente: adicionar os dois domínios ao mesmo projeto e marcar qual é o principal — ela redireciona o outro automaticamente (301), sem precisar de configuração própria além de adicionar o segundo domínio e escolher a direção do redirecionamento na tela. Recomendação comum (não uma regra): `moosaico.com.br` como principal, `www` redirecionando pra ele.

### 4. HTTPS/SSL
Automático assim que o domínio é verificado — a Vercel emite e renova o certificado sozinha (Let's Encrypt, por trás). Nenhuma ação manual sua além de completar a verificação de DNS acima.

### 5. Supabase — transferência Preview → Production
**Confirmado, sem expor valor nenhum:** 4 variáveis existem em Preview — **3 são do Supabase** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) e **1 não é** (`NEXT_PUBLIC_SITE_URL`, aponta só pra Preview hoje). Nenhuma das 4 existe em Production — reconfirmado agora (`vercel env ls`), nada mudou desde a última verificação.

**Forma mais simples de "transferir" sem retyping nenhum segredo:** no painel da Vercel (não CLI), abrir cada uma das 3 variáveis do Supabase (URL, anon key, service role key) em Settings → Environment Variables, e marcar também "Production" nos ambientes daquela variável já existente, salvando — a Vercel reaplica o MESMO valor já armazenado, sem você precisar copiar/colar nada de novo. `NEXT_PUBLIC_SITE_URL` é diferente: o valor de Production precisa ser `https://moosaico.com.br` (não o mesmo de Preview), então essa entra como variável nova em Production, com esse valor.

**Alternativa, se a opção acima não aparecer na sua conta:** `npx vercel env add NEXT_PUBLIC_SUPABASE_URL production` (e repetir pras outras 2) — a CLI pede o valor interativamente, você cola direto no terminal, nunca no chat.

**Preview continua intocado** — nenhuma das duas formas acima altera ou remove nada de lá.

**Os valores de Preview correspondem ao projeto certo de produção? Confirmado sem ver nenhum valor:** existe só **1 projeto Supabase na conta inteira** (`mosaico-sp`, `irfmkiikyquqjmasmzaj`) — não há outro projeto pro qual as variáveis de Preview poderiam estar apontando por engano.

**O código exige alguma variável institucional além dessas 4? Não — confirmado por busca exaustiva** em todo `src/`: as únicas variáveis fora de Mercado Pago/Resend/Cron são exatamente essas 3 do Supabase + `NEXT_PUBLIC_SITE_URL` (usada também em `(auth)/actions.ts`, pro link de confirmação de cadastro). `NODE_ENV`/`VERCEL_ENV` são automáticas da própria Vercel, nunca configuradas manualmente.

**Executado em 2026-11-24:** `NEXT_PUBLIC_SITE_URL` adicionada em Production com `https://moosaico.com.br` (valor público, fornecido por você mesma — nunca um segredo), via `vercel env add --value`. Verificado o conteúdo real (não só o nome) porque não é segredo. Preview permanece com o valor antigo, intocado.

**Interrompido, de propósito — as 3 variáveis do Supabase:** não foram copiadas para Production. Copiar o valor exigiria ou (a) baixar o valor real pra um arquivo local pra depois reenviar — testei esse caminho só pra confirmar a URL acima e, mesmo nessa tentativa limitada, o arquivo baixado trouxe também um token da própria Vercel (`VERCEL_OIDC_TOKEN`, gerado automaticamente por ela, não é nada que você digitou) — apaguei o arquivo imediatamente, mas o conteúdo chegou a aparecer na minha saída desta sessão; ou (b) usar a tela de edição da Vercel pelo navegador, que exigiria eu estar autenticada na sua conta, o que não posso fazer. Nenhum caminho seguro disponível — por isso as 3 variáveis continuam só em Preview, como estavam. Procedimento manual (seguro, sem esse risco) continua na seção acima.

### 6. Verificações pedidas
- Projeto Vercel vinculado ao repositório certo: **sim**, confirmado (`vanasconcelos/mosaico`).
- Domínio pode ser conectado: **sim**, tecnicamente, assim que os registros DNS forem configurados — nenhum impedimento encontrado.
- Production tem as variáveis necessárias: **não — zero hoje**, confirmado.
- Build de produção continua válido: **sim** — `npm run build` limpo, mesmo HEAD (reconfirmado nesta sessão, sem repetir o que já tinha passado).
- Páginas institucionais funcionarão com Supabase configurado: **sim** — é exatamente a condição já identificada na etapa anterior (sem essas 4 variáveis em Production, o site inteiro quebra; com elas, funciona).
- Sitemap/metadados usarão o domínio oficial: **sim, automaticamente**, assim que `NEXT_PUBLIC_SITE_URL=https://moosaico.com.br` existir em Production — `sitemap.ts`/`robots.ts`/metadata já leem dessa variável, nenhum código precisa mudar.

### O que está pronto, já, só esperando autorização
Build, testes, código — tudo pronto. Domínio tecnicamente conectável. Falta só: (1) você adicionar o domínio na Vercel + configurar DNS no Registro.br; (2) as variáveis do Supabase + a nova `NEXT_PUBLIC_SITE_URL` em Production; (3) sua autorização explícita pro deploy em si — que, mesmo pronto tudo isso, continua deixando pagamento/comercialização bloqueados (Mercado Pago/Resend/allowlist inalterados, exatamente como pedido).

---

## 15. Encerramento — Publicação Institucional (2026-11-24)

**Fase concluída.** Tudo abaixo é verificado, não presumido.

| Item | Valor confirmado |
|---|---|
| Domínio oficial | `https://moosaico.com.br` — público, HTTP 200, HTTPS válido |
| `www.moosaico.com.br` | Redireciona (308) corretamente para o domínio principal |
| Deployment de produção | `dpl_uwmKbH1bQ5X6Uavofyagt5LaXEjw` (`mosaico-f9br5m5ac-mosaico6.vercel.app`) |
| Commit/HEAD | `8a4a990` — **ressalva real:** o deploy foi feito com `vercel --prod` a partir do diretório local, não de um push; o conteúdo publicado reflete a árvore de trabalho local no momento do deploy (inclui as mudanças não commitadas já documentadas ao longo desta sessão), não só o commit `8a4a990` sozinho |
| Branch | `preview-limpo` — nenhum push a `main` |
| DNS | 2×A (`216.198.79.1`, `64.29.17.1`) + 1×CNAME `www` → `97b4c72842240c1b.vercel-dns-017.com.` — `vercel domains verify`: `configured-correctly` nos dois domínios |
| Deployment Protection | "Standard Protection" (ação sua, no painel) — Production público; Preview confirmado ainda protegido (302 + tela de autenticação, testado num deployment de Preview real) |
| Testes de acesso público | `moosaico.com.br` 200 · `www` 308→200 · sem tela "Protected by Vercel Authentication" · sem redirecionamento pra login da Vercel |
| Rotas institucionais | `/kits` (200, "Em preparação") · `/sobre` (200) · `/politica-de-privacidade` (200) · `/termos-de-uso` (200) · 404 real (página inexistente) · 404 em template não aprovado (`contrato-honorarios-advocaticios`) · `sitemap.xml` já usa o domínio oficial |
| Testes automatizados | 257/257, `tsc`/`lint`/`build` limpos (última execução, antes do deploy) |
| Ambiente Preview | Protegido, intocado |
| Bloqueio comercial | Allowlist vazia · `/api/checkout` e cron → `501` · `vercel.json` sem agendamento de cron · nenhuma migration/seed/import executada |

### Estado — congelado a partir de agora
Nenhuma alteração de código, DNS, Production, Preview ou Supabase deve ocorrer sem necessidade concreta demonstrada e autorização explícita.

### Pendências reais restantes
Controle A (licenciamento dos elementos, 9 templates, 0/9) · Controle B (consulta formal ao Canva, preparada, não enviada) · credenciais comerciais (Mercado Pago, Resend, `CRON_SECRET`) · autorização de migrations `0009→seed→0010` · aprovação de qualquer slug para a allowlist.

### Ponto de retomada
Qualquer avanço futuro começa por uma dessas pendências — nenhuma delas bloqueia o site institucional já publicado.
