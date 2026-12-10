# Parecer documental — Controle B: compatibilidade do modelo comercial do Mosaico com os termos do Canva

**Natureza deste documento:** pesquisa documental sobre fontes oficiais do Canva, com interpretação prática — **não é parecer jurídico**. Nenhuma conclusão aqui substitui orientação de advogado; onde a documentação é insuficiente ou ambígua, isso está marcado como "Indeterminada", nunca resolvido por presunção.

**O que não foi feito:** nenhum design do Canva foi aberto ou alterado; nenhum template foi aprovado; a allowlist não foi tocada; nenhuma migration ou importação foi executada.

---

## 0. Limitação de acesso às fontes — leia antes do resto

Tentei acessar as páginas oficiais do Canva diretamente (`WebFetch` e o navegador do projeto) e as duas vias **falharam** — `canva.com` devolveu HTTP 403 à ferramenta de busca direta, e a navegação pelo Browser pane também foi recusada. As citações abaixo vêm de resultados de busca (que trazem trechos entre aspas das próprias páginas oficiais, atribuídos a elas) e de sites terceiros que reproduzem ou resumem o conteúdo — identificados como tal, nunca apresentados como se eu tivesse lido o documento primário na íntegra. **Antes de qualquer decisão final, a leitura direta das páginas oficiais listadas na seção 2 precisa ser confirmada por você (ou pelo seu advogado)** — o conteúdo de políticas como esta muda com frequência (encontrei pelo menos uma versão arquivada datada de 2026-04-15, além da vigente), e uma citação de busca pode não refletir a versão exata em vigor no momento em que você ler isto.

---

## 1. Modelo comercial considerado

Conforme definido para esta análise: materiais jurídicos/profissionais criados no Canva, que podem conter elementos Free, Pro e/ou próprios/terceiros, entregues ao comprador como (a) arquivo exportado (ZIP de imagens/PDF) e/ou (b) acesso a uma cópia editável via Template Link do Canva — vendidos como produto digital pago, não como designs gratuitos.

---

## 2. Fontes oficiais identificadas (nenhuma lida na íntegra — ver seção 0)

| Fonte | URL | Status de acesso |
|---|---|---|
| Content License Agreement (vigente) | https://www.canva.com/policies/content-license-agreement/ | Só via busca; arquivo bloqueou leitura direta |
| Content License Agreement (versão arquivada) | https://www.canva.com/policies/content-license-agreement-2026-04-15/ | Encontrada na busca; não comparada com a vigente |
| Terms of Use (vigente, efetivo a partir de 30/10/2026 segundo a busca) | https://www.canva.com/policies/terms-of-use/ | Só via busca |
| Help Center — "Use Canva to design digital and physical products for sale" | https://www.canva.com/help/using-canva-to-create-products-for-sale/ | Só via busca — é a fonte mais diretamente aplicável às modalidades A–D |
| Legal Trust Center (índice) | https://www.canva.com/trust/legal/ | Não consultado em detalhe |

---

## 3. Análise por modalidade

### A — Venda de arquivos exportados em PDF/imagem (flattened)

**Regra identificada (Help Center):** *"Designs that include Pro elements can only be sold as Canva template links, not as flattened files like a JPEG or a printable PDF."* Para conteúdo exclusivamente Free: *"Templates that only include Free Content and your own photos can be sold as PDFs or as Canva template links."*

**Documento de origem:** Canva Help Center, "Use Canva to design digital and physical products for sale".
**Data/versão:** não determinada (página de ajuda, sem data visível nos resultados de busca).
**Interpretação prática para o Mosaico:** a entrega em `.zip` (hoje já implementada e gated pela allowlist) **só é permitida se o design não contiver nenhum elemento Pro** — é exatamente a mesma pergunta que o Controle A já está verificando. Se qualquer um dos 9 tiver sequer um elemento Pro, a modalidade A fica automaticamente fechada para aquele template especificamente, independente do resultado dos outros 8.
**Dúvida que a documentação não resolve:** não encontrei o texto que define precisamente "flattened file" nem se um ZIP de páginas em PNG/JPG conta como "printable PDF" para este efeito — presumo que sim (mesma categoria de "arquivo exportado estático"), mas isso é interpretação minha, não uma citação direta.

**Classificação: Indeterminada — depende diretamente do resultado do Controle A por template** (não é uma questão jurídica isolada; é condicional ao resultado da inspeção visual). Para um template que der "Gratuito confirmado" em A, a regra encontrada aponta para Compatível; para "Pro confirmado" ou "Misto" (com Pro), aponta para Incompatível nesta modalidade especificamente.

### B — Venda de arquivos editáveis fora do Canva (ex.: entregar o arquivo de projeto para edição em outra ferramenta)

**Regra identificada (Content License Agreement, via busca):** a licença proíbe *"sub-license, re-sell, rent, lend, assign, gift or otherwise transfer or distribute the Content or the rights granted under this Content License Agreement"*, com uma única exceção limitada (Seção 4A): *"a Canva Design incorporating Content can only be transferred to a single client"*, mas o usuário não pode *"transfer Content standalone or sub-license to client"*.

**Documento de origem:** Canva's Content License Agreement.
**Data/versão:** não confirmada (ver seção 0).
**Interpretação prática:** o Mosaico **não pratica** esta modalidade hoje (não entrega arquivo de projeto editável fora da própria plataforma Canva — a edição acontece via Template Link, dentro do Canva). Incluo a análise porque foi pedida, mas é teórica para o modelo atual.
**Dúvida:** nenhuma citação encontrada cobre especificamente "exportar pra edição em outra ferramenta" como categoria própria — a regra geral de não-transferência/não-sublicenciamento parece abranger isso, mas não há uma frase que trate esse caso nomeadamente.

**Classificação: Incompatível segundo a documentação consultada** — a regra geral contra transferir/sublicenciar o Content fora do Canva é clara o bastante para esta modalidade teórica, mesmo sem uma frase específica sobre "exportar para edição externa". **Irrelevante para o Mosaico hoje, já que essa modalidade não é praticada.**

### C — Venda de templates que direcionam o comprador para editar uma cópia dentro do Canva (Template Link — o que o Mosaico já faz)

**Regra identificada (Help Center):** Template Links são o mecanismo explicitamente sancionado, inclusive para conteúdo Pro: *"If you want to create and sell templates that include Pro Content, you can only sell these as Canva template links."* Sobre quem pode gerar esse link: *"Creating and sharing a Template link is only available to Canva Pro, Canva Teams, Canva Enterprise, Canva for Education, and Canva for Nonprofits users."* Sobre originalidade: *"You can't sell any Canva content on a standalone basis... templates must be your original creations. You cannot sell unmodified Canva templates from their library, and changing colors is not enough."* Mecanicamente (busca sobre o próprio recurso): quem abre um Template Link recebe uma **cópia nova e independente**, nunca edição do arquivo original — o mesmo comportamento que `EditInCanvaButton`/o Template Link do site já usam.

**Documento de origem:** Canva Help Center (mesma página de A) + páginas de ajuda sobre Template Links.
**Interpretação prática:** esta é a modalidade com a base documental mais favorável — **mas condicionada a duas confirmações factuais que só você pode dar**, não presumidas aqui:
1. A conta do Canva usada para gerar os 9 Template Links é Canva Pro, Teams, Enterprise, Education ou Nonprofits? (requisito explícito — sem isso, a própria criação do link pode não ser válida/sustentável)
2. Cada um dos 9 designs é uma criação suficientemente original (não um template de banco apenas recolorido)? Isso não é a mesma pergunta do Controle A (Pro vs. gratuito) — é sobre o grau de transformação do design em si, e nenhuma das fichas de auditoria preparadas cobre isso explicitamente ainda.

**Classificação: Indeterminada** — a documentação aponta pra Compatível *se* as duas condições acima forem confirmadas como verdadeiras; não tenho como confirmá-las eu mesma.

### D — Distribuição de designs que incorporam elementos Pro

Já coberta estruturalmente pelas modalidades A e C: Pro **nunca** pode ser distribuído como arquivo exportado (A = Incompatível quando há Pro); Pro **pode** ser distribuído via Template Link (C = Indeterminada, condicionada às confirmações acima).

**Classificação: depende do canal, não é uma resposta única.** Via exportação: Incompatível. Via Template Link: Indeterminada (mesmas condições de C).

### E — Distribuição de designs que incorporam elementos gratuitos ou de terceiros

**Regra identificada (Help Center):** Free Content pode ser vendido tanto como PDF quanto como Template Link, sem a restrição de canal que o Pro tem.

**Interpretação prática:** para a PARTE "elementos gratuitos" (do próprio banco do Canva, confirmados como Free no editor), ambos os canais (ZIP e Template Link) têm base documental favorável. **Para a parte "elementos de terceiros/próprios"** (algo que você mesma fez upload, não do banco do Canva): isso está **fora do escopo do Content License Agreement do Canva inteiramente** — essa licença só rege o conteúdo fornecido pelo próprio Canva. Um elemento próprio/de terceiro é regido pela licença que você obteve para ELE especificamente (ex.: licença de uma foto de banco de imagens, licença de uma fonte) — nenhuma busca sobre o Canva resolve essa pergunta, porque a pergunta não é sobre o Canva.

**Classificação:** Elementos gratuitos do Canva — **Compatível segundo a documentação consultada** (ambos os canais). Elementos próprios/de terceiros — **Indeterminada, e fora do escopo desta pesquisa** — depende da licença individual de cada recurso, uma verificação própria, separada, que nenhuma busca sobre termos do Canva resolve.

---

## 4. Síntese — nenhuma modalidade fechada como "Compatível" sem ressalva

| Modalidade | Classificação | Condição pendente |
|---|---|---|
| A — ZIP/exportado | Indeterminada (condicional ao Controle A) | Depende do resultado "Pro confirmado?" por template |
| B — editável fora do Canva | Incompatível (mas não praticada pelo Mosaico) | — |
| C — Template Link | Indeterminada | Confirmar plano Canva pago (Pro/Teams/Enterprise/Educação/ONG) + originalidade de cada design |
| D — elementos Pro | Depende do canal (ver A e C) | Mesmas de A e C |
| E — gratuitos | Compatível (Canva) | — |
| E — próprios/terceiros | Indeterminada, fora do escopo Canva | Verificar licença de cada recurso individualmente |

**Nenhuma modalidade está classificada como "Compatível" sem ressalva nenhuma — "elementos gratuitos do Canva" é a mais próxima disso, mas ainda depende do resultado do Controle A confirmar que são de fato gratuitos.**

---

## 5. Perguntas objetivas para encaminhar ao suporte/jurídico do Canva

1. Para fins de revenda via Template Link, qual o nível exato de transformação exigido para um design ser considerado "criação original" e não um "template de banco recolorido"?
2. A criação de Template Links para venda exige especificamente um plano Canva Pro/Teams/Enterprise/Education/Nonprofits ativo no momento da venda, ou só no momento da criação do link?
3. Se a assinatura paga for cancelada após a venda de produtos com conteúdo Pro já entregues via Template Link, isso invalida o acesso já concedido a compradores anteriores?
4. Existe alguma diferença de tratamento entre um "ZIP de páginas exportadas como imagem" e um "PDF exportado" para os fins da restrição de conteúdo Pro mencionada no Help Center?
5. O Content License Agreement rege de alguma forma elementos que o próprio usuário fez upload (fontes, fotos próprias) dentro de um design, ou essa questão é inteiramente externa ao Canva?

---

## 6-A. Categorias adicionais de conteúdo restrito (pesquisa de 2026-12-08)

Pesquisa adicional, mesma limitação de acesso da seção 0 (`canva.com` bloqueou leitura direta; citações vêm de busca, atribuídas às páginas oficiais e a fontes terceiras que as reproduzem). Cobre categorias que a análise original (seções 1-6) não tratou.

| Categoria | Regra identificada | Fonte | Aplicável ao Mosaico? |
|---|---|---|---|
| **Branded Content** | *"Branded Content is made available for personal use only and may not be used for any commercial or promotional purpose"* — proíbe uso para implicar endosso/afiliação com a marca | Canva Content License Agreement (via busca) | Relevante **somente se** algum dos 323 designs usar elementos de "Branded Content" (logos/materiais de marcas parceiras do Canva) — não verificado individualmente; nenhuma das fichas de auditoria existentes marca essa categoria separadamente de "Pro" |
| **Educational Content** | *"Education Content is made available for educational, non-commercial use only"* | Canva Content License Agreement (via busca) | Mesma ressalva — não há campo que distinga "Educational" de "Pro" nos CSVs atuais |
| **Música (Free Music Non-Commercial)** | *"Free Music (Non-Commercial) is made available for personal use only"*, com restrição adicional contra uso em mídia tradicional | Canva Content License Agreement (via busca) | **Não aplicável hoje** — os 323 templates são peças estáticas (imagem/PDF), nenhuma usa áudio |

**Achado que precisa de decisão, não de presunção:** nem o protocolo de auditoria (`docs/canva-protocolo-auditoria-manual.md`) nem os CSVs têm uma coluna que distinga "Branded Content"/"Educational Content" de "elementos Pro" comuns — a classificação atual (`Elementos Pro identificados?`) parece tratar só a distinção Pro/Gratuito convencional. Se a responsável confirma que nenhum design usa conteúdo de marca parceira ou educacional, isso deveria ser registrado como mais uma declaração (seção 6-B), não como algo já coberto pela coluna existente.

## 6-B. Registro formal da declaração da responsável — distinta de decisão comercial e de comprovação documental individual

**Natureza deste registro:** as três coisas abaixo são **categorias diferentes**, nunca intercambiáveis:
1. **Decisão comercial** — ato da proprietária do negócio, dentro da sua autoridade, sem exigir comprovação documental por si só.
2. **Declaração da responsável** — representação factual feita pela proprietária sobre o conteúdo dos templates (quais elementos usam), com valor de representação comercial, mas **não** equivalente a uma verificação individual.
3. **Comprovação documental individual de licenciamento** — o resultado de uma auditoria template a template, registrado em `docs/canva-licenciamento-*.csv`, coluna "Situação da verificação de licenciamento". **Continua "Pendente de verificação" para os 323 templates, sem exceção, inclusive para os 9 já aprovados visualmente** — nada neste registro altera isso.

As três são registradas em paralelo. Nenhuma substitui as outras.

### Identificação

| Campo | Valor |
|---|---|
| Responsável | Ana (proprietária/responsável pelo projeto Mosaico) |
| Data efetiva da declaração | 07/12/2026 |
| Origem | Declaração feita diretamente em conversa com o assistente, registrada nesta sessão de trabalho |
| Escopo | Os 323 templates dos seis kits com conteúdo real (Social Media, Institucional Advocacia, Personal Trainer, Consultoria Empresarial, Contabilidade, Nutrição Esportiva) — exclui explicitamente os cinco kits ainda sem conteúdo (HOF, Biomedicina Estética, Maquiadoras, Aesthetic, Psicologia) |

### Registro, por categoria

| Item | Registro | Categoria |
|---|---|---|
| Aprovação visual | Aprovada pela responsável — mas só para os 9 slugs de Conteúdo Jurídico já identificados e documentados em `docs/canva-licenciamento-migracao-schema.md` | Decisão documentada com evidência (data + atribuição no próprio CSV) |
| Composição com elementos gratuitos | Declarado pela responsável, em 07/12/2026: os 323 templates usam somente elementos gratuitos do Canva; não existem elementos Pro | Declaração da responsável — não verificado individualmente nos CSVs |
| Aprovação visual e comercial dos 323 templates | Declarado pela responsável, em 07/12/2026: os 323 templates estão aprovados visualmente e aprovados comercialmente para comercialização | Declaração da responsável quanto ao conteúdo (aprovação visual dos 323) **e** decisão comercial (autorização para comercializar) |
| Decisão comercial (lançamento) | Aprovada pela responsável para iniciar a comercialização dos seis kits existentes | Decisão de negócio da proprietária — registrada aqui, nunca como alteração em massa de "Situação da aprovação comercial" nos CSVs |
| Escopo do lançamento | Somente os 6 kits com conteúdo real; os 5 kits sem conteúdo ficam fora, para desenvolvimento posterior | Decisão de negócio |

### Limitações deste registro

- Não é, e não substitui, verificação documental individual por template — essa permanece pendente para os 323, confirmado em `docs/canva-licenciamento-*.csv`.
- Não cobre especificamente as categorias "Branded Content" e "Educational Content" (ver seção 6-A) — a declaração trata da distinção Pro/Gratuito convencional.
- Não altera, por si só, nenhum mecanismo técnico de distribuição: a allowlist (`src/lib/server/distribution-allowlist.ts`) continua vazia, o validador (`scripts/validate-distribution-allowlist.mjs`) continua exigindo evidência por linha do CSV, e nenhum dos dois lê este documento.
- É uma representação comercial da proprietária do negócio, não um parecer jurídico nem uma auditoria técnica.

### Histórico (aditivo — nenhuma entrada anterior é removida ou sobrescrita)

| Data do registro | Evento |
|---|---|
| 2026-12-07 | Primeira versão deste registro (seção 6-B), com a data da declaração registrada incorretamente como 08/12/2026 |
| 2026-12-07 | Correção: data efetiva da declaração ajustada para 07/12/2026 (data real em que a responsável a fez); estrutura expandida para o formato formal acima (identificação, origem, escopo, limitações, histórico) |
| 2026-12-07 | Segunda correção: as duas datas acima, antes registradas como 08/12/2026, foram corrigidas para 07/12/2026 — ambos os eventos ocorreram na mesma sessão de trabalho em que a responsável identificou que 08/12/2026 seria uma data futura em relação à data atual (07/12/2026). **Limitação explícita:** o relógio do sistema usado pelo assistente nesta sessão indicava 2026-12-08 como data corrente; não há, deste lado, meio independente de confirmar qual data está correta. A data 07/12/2026 adotada aqui reflete a correção expressa pela responsável, não uma verificação própria do assistente. |

**Por que a allowlist técnica continua vazia apesar desta declaração:** a allowlist é o único mecanismo que efetivamente libera download/edição/distribuição no site — populá-la é uma ação técnica distinta de registrar uma declaração. Nenhuma ação sobre CSVs, allowlist, validador ou status de licenciamento foi tomada ao preparar este registro.

## 6. O que fica registrado, objetivamente

- **Nenhuma modalidade foi declarada aprovada.**
- A modalidade mais favorável (Template Link para conteúdo Pro, modalidade C) depende de duas confirmações factuais que só você tem: plano Canva vigente e grau de originalidade de cada um dos 9 designs.
- A modalidade de exportação (ZIP, já implementada no site) está estruturalmente limitada pelo próprio Controle A — não há como aprová-la para nenhum template antes de saber se ele tem elemento Pro.
- Elementos próprios/de terceiros nunca serão resolvidos por pesquisa sobre o Canva — é uma verificação de licença separada, por recurso.
- Este documento não substitui orientação jurídica formal; está pronto para ser entregue a um advogado como ponto de partida, não como conclusão.
