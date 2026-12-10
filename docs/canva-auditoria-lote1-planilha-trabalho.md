# Planilha de trabalho — Auditoria do 1º lote (9 templates, Conteúdo Jurídico)

**O que este arquivo é:** uma planilha de apoio para esta rodada específica de inspeção — organiza os 9 registros já existentes em `docs/canva-protocolo-auditoria-manual.md` e `docs/canva-licenciamento-conteudo-juridico.csv` num formato fácil de seguir enquanto você tem o Canva aberto.

**O que este arquivo NÃO é:** não substitui o protocolo (`docs/canva-protocolo-auditoria-manual.md` — continua sendo a metodologia oficial, com as regras de evidência) nem o CSV (continua sendo o registro oficial da classificação de cada template). Nenhum dado foi inventado aqui — os 9 links, slugs, kits e contagens de página abaixo são exatamente os já existentes nesses dois arquivos.

**Nenhum dos 9 links foi aberto por mim.** Esta inspeção é exclusivamente sua, como já estabelecido no protocolo.

**Atualização — 2026-11-23 (auditoria documental, sem acessar o Canva):** conferi `src/lib/templates.ts` — cada um dos 9 templates carrega um histórico já resolvido de uma auditoria ANTERIOR e DIFERENTE desta (fidelidade de conteúdo e paginação, feita quando cada template foi cadastrado, nunca a licenciamento Pro/gratuito). Resumo na seção 0 abaixo, só para você não precisar reconferir o que já está resolvido. **Nada disso substitui ou adianta a auditoria de licenciamento — essa continua 100% pendente para os 9, confirmado no CSV.**

---

## 0. O que já está documentado (não é licenciamento — não precisa reconferir)

Evidência já existente em `src/lib/templates.ts` para cada um dos 9, de quando foram cadastrados:

| # | Slug | Identidade do design confirmada | Paginação | Qual link é o Template Link real |
|---|---|---|---|---|
| 1 | `contrato-honorarios-advocaticios` | Sim (design_id `DAHW_gLqlu8`) | 3 páginas, sem página em branco | Confirmado via resolve-shortlink, já separado do link de edição |
| 2 | `procuracao-judicial-extrajudicial` | Sim (`DAHW_obM_5U`) | 7 páginas de conteúdo (1 página em branco original excluída) | Confirmado |
| 3 | `notificacao-extrajudicial` | Sim (`DAHW_qX6qH4`) | 15 páginas — **decisão já tomada por você**: manter as 15 como estão (2 são em branco/residuais, você escolheu não remover) | Confirmado |
| 4 | `termo-acordo-extrajudicial` | Sim (`DAHW_rhNnsA`) | 11 páginas — **decisão já tomada por você**: manter as 11 como estão (1 em branco, você escolheu não remover) | Confirmado |
| 5 | `rescisao-contratual` | Sim (`DAHW_9g-f80`) | 11 páginas, sem página em branco | Confirmado |
| 6 | `prestacao-de-servicos` | Sim (`DAHW_9yqJdk`) | 14 páginas, sem página em branco | Confirmado |
| 7 | `confidencialidade-nda` | Sim (`DAHXFWSkLgw`) | 16 páginas de conteúdo — **decisão já tomada por você**: as 2 páginas em branco originais foram removidas da renderização | Confirmado |
| 8 | `checklist-atendimento-juridico` | Sim (identidade confirmada) | 17 páginas de conteúdo — **decisão já tomada por você**: as 4 páginas em branco originais foram removidas | Confirmado |
| 9 | `termo-de-prestacao-de-servicos-de-personal-trainer` | Sim (`DAHYNbxq1ho`, conteúdo confere apesar do título interno genérico) | 9 páginas, sem página em branco | Confirmado |

Em todos os 9: já existe um link identificado como "Template Link" (visualização/cópia) e um outro, separado, identificado como link de edição colaborativa — essa distinção já foi verificada tecnicamente (`resolve-shortlink`) em todos. **Isso é sobre QUAL link é o certo para o site usar — nunca sobre se o conteúdo do design pode ser distribuído comercialmente (licenciamento Pro/gratuito), que é exatamente o que falta nesta rodada.**

---

## 0.5 Revisão objetiva, template por template — consolidada para a inspeção (2026-11-23)

Reunido aqui, num só lugar, o que hoje está espalhado entre o CSV, o protocolo (`docs/canva-protocolo-auditoria-manual.md`) e o plano de lançamento — pra você não precisar alternar entre os três durante a inspeção. **Os links não foram reconferidos** (você já confirmou os 9 como corretos) — só reorganizados aqui.

**Duas perguntas diferentes, nunca uma só — o protocolo (seção 6) já isola isso, repetido aqui porque é fácil de confundir:**
- **(A) Este design específico tem elemento Pro identificável no editor?** É o que a inspeção visual abaixo resolve. Resultado: Gratuito confirmado / Pro confirmado / Misto / Não verificável.
- **(B) A própria licença do Canva (Content License Agreement) permite vender acesso de edição a este template, ou exportar e redistribuir suas páginas como imagem, mesmo quando (A) dá "Gratuito confirmado"?** Isto é uma questão contratual/jurídica sobre os termos do Canva — **nenhuma inspeção visual resolve isso**, nem um resultado "zero Pro" nos 9 elimina essa pendência. Está registrada desde as Etapas 2.11–2.13 e segue aberta para os 9, independente do resultado de (A).

**Como identificar cada tipo de elemento no editor (mesmo critério para os 9, protocolo seção 2 e Passo 4/6/7):**
- **Pro confirmado:** só conta como Pro quando o próprio painel do Canva mostra o selo/coroa ao clicar no elemento ou passar o cursor na barra lateral — nunca por aparência, qualidade ou "parece premium".
- **Gratuito confirmado:** só conta quando o painel indica explicitamente que é gratuito — a AUSÊNCIA do selo Pro nunca é, sozinha, prova de gratuidade (regra absoluta do protocolo, seção 2).
- **Próprio/externo:** só conta quando o elemento aparece na aba "Uploads"/"Seus elementos" do painel lateral, ou é um arquivo que você reconhece ter fornecido para aquele template especificamente.
- **Sem confirmação possível** (elementos agrupados, fundo coberto, zoom baixo): registre como origem não confirmada — nunca como gratuito por eliminação.

| # | Nome | Link | O que conferir nesta inspeção (por página, protocolo seção 4) | Falta para aprovar |
|---|---|---|---|---|
| 1 | Documento 1 | https://canva.link/jci1un7qk9er2ij | 3 páginas: fotos, ícones, fontes, elementos de fundo | (A) inspeção visual completa das 3 páginas + (B) confirmação jurídica da licença Canva — nenhuma das duas feita |
| 2 | Documento 2 | https://canva.link/ky5rzg2l5stfj3m | 7 páginas de conteúdo | (A) + (B) — nenhuma das duas feita |
| 3 | Documento 3 | https://canva.link/t1tluc6ympk1byo | 15 páginas (inclui 2 residuais mantidas por decisão sua anterior — inspecionar também essas) | (A) + (B) — nenhuma das duas feita |
| 4 | Documento 4 | https://canva.link/al7hzcn1gj9yaov | 11 páginas (inclui 1 residual mantida por decisão sua anterior — inspecionar também essa) | (A) + (B) — nenhuma das duas feita |
| 5 | Documento 5 | https://canva.link/6hdcb590h0f0ji7 | 11 páginas | (A) + (B) — nenhuma das duas feita |
| 6 | Documento 6 | https://canva.link/g8x2xt3lxn6fxow | 14 páginas | (A) + (B) — nenhuma das duas feita |
| 7 | Documento 7 | https://canva.link/71hhh273i11lewc | 16 páginas de conteúdo | (A) + (B) — nenhuma das duas feita |
| 8 | Documento 8 | https://canva.link/vh2khzik6mqnjhc | 17 páginas de conteúdo | (A) + (B) — nenhuma das duas feita |
| 9 | Termo de Prestação de Serviços (Personal Trainer) | https://canva.link/lfuwl6i5tn3psb8 | 9 páginas | (A) + (B) — nenhuma das duas feita |

**Nenhum dos 9 está pronto para aprovação ainda** — nem por (A), nem por (B). Preencher a ficha da seção 4 (abaixo) resolve (A) por template; (B) é um ponto único, não por template, que só se resolve com confirmação jurídica/documental sobre os termos do Canva — resolver (B) uma vez vale para os 9 (e, no futuro, para os 314 restantes também).

---

## 0.6 Tabela consolidada de status (controles A/B separados, 2026-11-23)

**Conferência de identidade e correspondência dos 9 designs (links ↔ produtos): CONCLUÍDA pela Ana (2026-11-23), encerrada, não reaberta.** Isto **não é** a coluna "Status A" abaixo — Status A é só sobre elementos Pro/gratuito/terceiro em cada design, ainda 100% pendente. A conferência de que cada link abre o design correto, sem necessidade de ajuste, já aconteceu e não precisa (e não deve) ser repetida ou solicitada de novo.

**Vocabulário de status desta rodada:** Pendente de inspeção · Inspeção em andamento · Inspecionado, aguardando validação · Aprovado em A · Aprovado em B · Aprovado para liberação. **Regra fixa: nenhum template recebe "Aprovado para liberação" sem cumprir A e B — nunca um pelo outro, nunca por inferência.**

| # | Nome | Slug | Status A (licenciamento de elementos) | Status B (compatibilidade jurídica do modelo comercial) | Status consolidado |
|---|---|---|---|---|---|
| 1 | Documento 1 | `contrato-honorarios-advocaticios` | Pendente de inspeção | Pendente (controle único, ver abaixo) | Pendente de inspeção |
| 2 | Documento 2 | `procuracao-judicial-extrajudicial` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 3 | Documento 3 | `notificacao-extrajudicial` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 4 | Documento 4 | `termo-acordo-extrajudicial` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 5 | Documento 5 | `rescisao-contratual` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 6 | Documento 6 | `prestacao-de-servicos` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 7 | Documento 7 | `confidencialidade-nda` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 8 | Documento 8 | `checklist-atendimento-juridico` | Pendente de inspeção | Pendente | Pendente de inspeção |
| 9 | Termo Personal Trainer | `termo-de-prestacao-de-servicos-de-personal-trainer` | Pendente de inspeção | Pendente | Pendente de inspeção |

**Nenhum dos 9 avançou de status nesta rodada** — nenhuma inspeção foi feita (nenhum design aberto por mim, confirmado desde o início deste arquivo), e (B) continua sem nenhuma validação jurídica documental. A tabela existe pronta pra você atualizar linha a linha conforme for inspecionando — eu só atualizo o "Status consolidado" pra "Aprovado para liberação" quando AMBAS as colunas A e B estiverem como "Aprovado", nunca antes.

**Controle B — compatibilidade jurídica do modelo comercial (único, não por template):** verificação documental de que o modelo do Mosaico (venda de acesso de edição e/ou exportação de templates) é permitido pelo Content License Agreement do Canva. **Nenhum parecer jurídico foi produzido ou inventado aqui** — nenhuma fonte documental suficiente foi apresentada nesta sessão para declarar (B) aprovado. Enquanto pendente, aplica-se aos 9 **e** a qualquer material futuro (os 314 restantes, e qualquer novo template) — resolver uma vez cobre todos, mas "uma vez" ainda não aconteceu.

**Atualização (2026-11-23):** pesquisa documental por modalidade de venda concluída — [docs/canva-content-license-parecer-comercial.md](canva-content-license-parecer-comercial.md). Nenhuma modalidade voltou "Compatível sem ressalva"; a mais próxima disso (Template Link) depende de duas confirmações só suas (plano Canva pago vigente; originalidade de cada design). Status B continua "Pendente" na tabela acima — pesquisa documental não é a mesma coisa que validação jurídica concluída.

---

## 1. Os 9 templates

| # | Kit | Nome | Slug | Páginas | Link Canva |
|---|---|---|---|---:|---|
| 1 | Institucional Advocacia | Documento 1 | `contrato-honorarios-advocaticios` | 3 | https://canva.link/jci1un7qk9er2ij |
| 2 | Institucional Advocacia | Documento 2 | `procuracao-judicial-extrajudicial` | 7 | https://canva.link/ky5rzg2l5stfj3m |
| 3 | Institucional Advocacia | Documento 3 | `notificacao-extrajudicial` | 15 | https://canva.link/t1tluc6ympk1byo |
| 4 | Institucional Advocacia | Documento 4 | `termo-acordo-extrajudicial` | 11 | https://canva.link/al7hzcn1gj9yaov |
| 5 | Institucional Advocacia | Documento 5 | `rescisao-contratual` | 11 | https://canva.link/6hdcb590h0f0ji7 |
| 6 | Institucional Advocacia | Documento 6 | `prestacao-de-servicos` | 14 | https://canva.link/g8x2xt3lxn6fxow |
| 7 | Institucional Advocacia | Documento 7 | `confidencialidade-nda` | 16 | https://canva.link/71hhh273i11lewc |
| 8 | Institucional Advocacia | Documento 8 | `checklist-atendimento-juridico` | 17 | https://canva.link/vh2khzik6mqnjhc |
| 9 | Personal Trainer | Termo de Prestação de Serviços de Personal Trainer | `termo-de-prestacao-de-servicos-de-personal-trainer` | 9 | https://canva.link/lfuwl6i5tn3psb8 |

O #9 pertence mesmo ao kit Personal Trainer, não é erro (já confirmado no protocolo original).

---

## 2. Classificações desta rodada

| Classificação | Significado |
|---|---|
| **GRATUITO CONFIRMADO** | Toda página, todo elemento relevante, com evidência direta de ser gratuito/próprio — nunca por ausência de selo Pro. |
| **MISTO** | Tem elemento Pro confirmado, mas ele parece substituível sem perder a qualidade/estética do template. |
| **PRO** | Tem elemento Pro confirmado que não dá para substituir na condição atual — impede distribuição por ora. |
| **INCONCLUSIVO** | Não foi possível confirmar a origem de algo relevante (origem não confirmada ≠ gratuito). |

(Mesma régua de evidência do protocolo original — "Pro confirmado"/"Gratuito confirmado"/"Não verificável" de lá equivalem a estas; só os nomes mudaram nesta rodada.)

---

## 3. O que examinar em CADA link — checklist genérico

Isto é a metodologia do protocolo (seção 3, Passos 3–7), condensada num checklist prático. É o MESMO checklist para os 9 — eu não sei o que cada design especificamente contém (nunca abri nenhum), então não posso apontar "a foto da página 3" de nenhum deles; só o que verificar, não o que vai encontrar.

Para cada página do design, nesta ordem, sem pular nenhuma:

- [ ] **Imagens/fotografias** — clique em cada uma, veja se o painel mostra selo Pro (coroa) ou indicação de gratuita.
- [ ] **Ilustrações/ícones/adesivos** — mesma checagem, elemento por elemento.
- [ ] **Vídeos** (se houver) — mesma checagem.
- [ ] **Fontes tipográficas usadas** — confira se alguma é marcada como Pro no seletor de fontes.
- [ ] **Elementos de fundo/moldura/textura/linha decorativa** — fácil de pular achando que é "só decoração"; não pule.
- [ ] **Elementos de terceiros ou agrupados que o Canva não identifica claramente** — tente isolar só pra inspecionar (nunca salvar a alteração); se não conseguir confirmar, marque como origem não confirmada, não como gratuito.
- [ ] **Confirmou que o design aberto é mesmo o esperado** (nome/tema bate com o slug) e que a contagem de páginas bate com a tabela acima?

Regra de ouro, repetida do protocolo porque é a mais fácil de esquecer: **não ver o selo Pro não é prova de que é gratuito.** Sem certeza = INCONCLUSIVO, nunca GRATUITO CONFIRMADO.

---

## 4. Ficha por template (preencha durante ou logo depois de cada inspeção)

Repita este bloco para os 9 — uma ficha por template, nesta ordem ou na que preferir. Campos expandidos em 2026-11-23 (auditoria controlada) — nenhum dado anterior foi descartado, só reorganizado com os campos que a rodada atual pede: Pro, gratuito e próprio/terceiro agora são três campos separados (antes "gratuitos/próprios" vinha junto), e cada ficha ganhou "Evidências disponíveis" e "Pendências para aprovação" explícitos.

**Nenhum campo abaixo foi preenchido com suposição.** Onde já existe evidência real (identidade do design, paginação, link — seção 0), ela está citada. Onde a evidência depende de abrir o editor do Canva, o campo está vazio, aguardando você.

### #1 — `contrato-honorarios-advocaticios` (Documento 1, kit Institucional Advocacia)
- **Link:** https://canva.link/jci1un7qk9er2ij
- **Quantidade de páginas:** 3
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 3 páginas
- **Elementos Pro identificados:** _(pendente — inspeção não iniciada)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade do design confirmada (`DAHW_gLqlu8`, seção 0); paginação confirmada (3, sem página em branco); link verificado por você (seção 0.5). Nenhuma evidência de elemento individual ainda existe.
- **Pendências para aprovação:** (A) inspeção visual completa das 3 páginas — 100% pendente; (B) validação jurídica do modelo comercial (seção 0.6) — pendente, compartilhada com os 9.

### #2 — `procuracao-judicial-extrajudicial` (Documento 2, kit Institucional Advocacia)
- **Link:** https://canva.link/ky5rzg2l5stfj3m
- **Quantidade de páginas:** 7
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 7 páginas de conteúdo
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHW_obM_5U`); paginação confirmada (7 de conteúdo, 1 página em branco original já excluída — decisão anterior, não desta rodada); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #3 — `notificacao-extrajudicial` (Documento 3, kit Institucional Advocacia)
- **Link:** https://canva.link/t1tluc6ympk1byo
- **Quantidade de páginas:** 15 (inclui 2 residuais/em branco, mantidas por decisão sua anterior — inspecionar também essas duas)
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 15 páginas, incluindo as 2 residuais
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHW_qX6qH4`); paginação confirmada (15, incluindo as 2 residuais que você decidiu manter); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa das 15 páginas — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #4 — `termo-acordo-extrajudicial` (Documento 4, kit Institucional Advocacia)
- **Link:** https://canva.link/al7hzcn1gj9yaov
- **Quantidade de páginas:** 11 (inclui 1 residual/em branco, mantida por decisão sua anterior — inspecionar também essa)
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 11 páginas, incluindo a residual
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHW_rhNnsA`); paginação confirmada (11, incluindo a residual); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #5 — `rescisao-contratual` (Documento 5, kit Institucional Advocacia)
- **Link:** https://canva.link/6hdcb590h0f0ji7
- **Quantidade de páginas:** 11
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 11 páginas
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHW_9g-f80`); paginação confirmada (11, sem página em branco); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #6 — `prestacao-de-servicos` (Documento 6, kit Institucional Advocacia)
- **Link:** https://canva.link/g8x2xt3lxn6fxow
- **Quantidade de páginas:** 14
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 14 páginas
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHW_9yqJdk`); paginação confirmada (14, sem página em branco); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #7 — `confidencialidade-nda` (Documento 7, kit Institucional Advocacia)
- **Link:** https://canva.link/71hhh273i11lewc
- **Quantidade de páginas:** 16 (2 páginas em branco originais já foram removidas da renderização — decisão anterior)
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 16 páginas de conteúdo
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHXFWSkLgw`); paginação confirmada (16 de conteúdo); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #8 — `checklist-atendimento-juridico` (Documento 8, kit Institucional Advocacia)
- **Link:** https://canva.link/vh2khzik6mqnjhc
- **Quantidade de páginas:** 17 (4 páginas em branco originais já foram removidas — decisão anterior)
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 17 páginas de conteúdo
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada; paginação confirmada (17 de conteúdo); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

### #9 — `termo-de-prestacao-de-servicos-de-personal-trainer` (kit Personal Trainer — não é erro, já confirmado)
- **Link:** https://canva.link/lfuwl6i5tn3psb8
- **Quantidade de páginas:** 9
- **Elementos visuais a inspecionar:** fotos, ícones, fontes, elementos de fundo — nas 9 páginas
- **Elementos Pro identificados:** _(pendente)_
- **Elementos gratuitos identificados:** _(pendente)_
- **Elementos próprios ou de terceiros identificados:** _(pendente)_
- **Elementos cuja origem não pôde ser confirmada:** _(pendente)_
- **Evidências disponíveis:** identidade confirmada (`DAHYNbxq1ho`, conteúdo confere apesar do título interno genérico); paginação confirmada (9, sem página em branco); link verificado. Nenhuma evidência de elemento individual ainda.
- **Pendências para aprovação:** (A) inspeção visual completa — 100% pendente; (B) validação jurídica compartilhada — pendente.

---

## 5. Fluxo de aprovação — como a decisão chega até o site

São **duas decisões separadas**, de propósito:

1. **Classificação de licenciamento** (o que você observou no editor — evidência). Vai na coluna "Classificação final" do CSV.
2. **Aprovação para distribuição** (sua decisão final sobre liberar ou não). Vai na coluna nova "Aprovado para distribuição (allowlist)" do CSV, que acabei de adicionar — ela não existia antes.

As duas podem divergir: um template "GRATUITO CONFIRMADO" ainda pode ficar como "Não" se você quiser esperar por outro motivo (ex.: a pendência jurídica mais ampla da seção 6 do protocolo, sobre os termos do Canva). O contrário nunca deveria acontecer (eu não aprovaria algo marcado "PRO").

**O que acontece depois que você preencher:**
1. Você preenche o CSV (ou me diz direto quais slugs aprovou) — nenhuma ação minha até aqui.
2. Eu NUNCA infiro aprovação pela classificação — só ajo quando a coluna "Aprovado para distribuição" diz "Sim" (ou você me diz isso em texto).
3. Só então eu: (a) adiciono esses slugs específicos — e só eles — em `src/lib/server/distribution-allowlist.ts`; (b) se houver link real validado, preparo a entrada em `scripts/canva-links.json` para você revisar antes de eu rodar `import-canva-links.mjs`.
4. Nada disso aplica SQL nem toca o banco remoto — isso continua exigindo sua autorização explícita separada, como já estabelecido.

---

## 6. Antes de fechar o lote

- [ ] As 9 fichas da seção 4 preenchidas (classificação + decisão de aprovação, cada uma).
- [ ] CSV (`docs/canva-licenciamento-conteudo-juridico.csv`) atualizado com os mesmos dados.
- [ ] Nenhuma alteração deixada em nenhum design do Canva (nenhuma edição, nenhuma duplicata) — confirmação do protocolo original, Passo 8.
- [ ] Me avisar quais slugs têm "Sim" em "Aprovado para distribuição" — eu cuido do resto (allowlist + preparo do import, nunca a aplicação remota).
