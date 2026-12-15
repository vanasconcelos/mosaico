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
 * POPULADA em 2026-12-15 ("Preparação final das correções para
 * aprovação", preparada para revisão — ainda não commitada/publicada
 * sem autorização). Os 323 slugs abaixo são exatamente os 323
 * templates reais dos SEIS kits já comercializados (advogados,
 * consultoria-empresarial, contabilidade, nutricao-esportiva,
 * personal-trainer, social-media) — nenhum dos cinco kits futuros
 * (sem conteúdo real) tem qualquer slug aqui.
 *
 * Conferência feita diretamente no banco real (Supabase, projeto
 * mosaico-sp) antes de escrever esta lista, não copiada de nenhum
 * arquivo: 323 linhas em `templates`, 323 slugs distintos (nenhuma
 * duplicidade), 0 sem `canva_editable_url` preenchido, e os 323
 * possuem pasta correspondente com pelo menos 1 arquivo no bucket
 * `template-assets` (`templates/<slug>/...`). A mesma lista também
 * bate, slug a slug (`diff` vazio), com `getAllTemplates()`
 * (src/lib/templates.ts) — a fonte usada pela página de cada template
 * e por `docs/allowlist-323-templates-preparada.json` (preparado em
 * 2026-12-10, nunca aplicado até agora).
 *
 * Esta lista, por si só, NUNCA é a decisão comercial — é só a ação
 * técnica que torna essa decisão já tomada (ver
 * docs/canva-content-license-parecer-comercial.md, seção 6-B, e
 * docs/declaracao-licenciamento-323-templates.json) operante nas 3
 * rotas acima. Continua exigindo, para qualquer um destes slugs,
 * sessão autenticada + `profiles.has_paid_access = true` checado no
 * banco — nunca libera nada por si só para quem não comprou.
 *
 * Regra de evidência (docs/distribuicao-323-templates-
 * proposta-tecnica.md, 2026-12-08): uma declaração única em nível de
 * projeto (docs/declaracao-licenciamento-323-templates.json), nunca
 * mais exigência linha a linha nos 5 CSVs de licenciamento — que
 * continuam existindo e honestos sobre o que nunca foi verificado
 * individualmente (`scripts/licensing-report.mjs`), só não são mais o
 * que libera um slug aqui.
 *
 * `node scripts/validate-distribution-allowlist.mjs` (rodado a cada
 * `npm run build`, antes do `next build`) é a camada de defesa sobre
 * esta lista: para cada slug abaixo, confere que corresponde a um
 * template real do catálogo E que o kit desse template está dentro do
 * escopo da declaração — comportamento restritivo (falha o build) se
 * a declaração estiver ausente, malformada, incompleta, ou se algum
 * slug não corresponder/estiver fora do escopo. Resultado desta
 * revisão: 323 válidos, 0 inválidos (ver relatório desta mensagem).
 */
const DISTRIBUTION_ALLOWLIST: ReadonlySet<string> = new Set([
  "24h-apos-acidente", "5-erros-de-alimentacao-que-travam-o-ganho-de-massa", "5-erros-que-fazem-seu-mei-pagar-imposto-a-mais", "5-erros-que-travam-seu-resultado",
  "5-minutos-antes-do-treino", "5-sinais-clausula-abusiva", "abandono-emprego", "abrir-filial",
  "adocao-brasil", "analise-concorrentes", "antes-de-aumentar-a-carga", "apresentacao-clientes",
  "apresentacao-pacotes", "apresentacao-resultados", "apresentacao-resultados-empresariais", "apresentacao-resultados-social-media",
  "aquecimento-eficiente-5-minutos", "assedio-moral", "banco-ideias", "boletim-de-ocorrencia",
  "briefing-cliente", "briefing-cliente-empresarial", "burnout-lideranca", "caixa-aperta",
  "calendario-editorial", "captar-investimento", "cardio-ou-musculacao-primeiro", "checklist-atendimento-juridico",
  "checklist-publicacao", "clausula-nao-concorrencia", "clausulas-contratos", "clausulas-escondidas-financiamento",
  "cobranca-indevida", "codigo-de-conduta", "comite-decisao-eficiente", "como-a-alimentacao-influencia-a-qualidade-do-sono-e-a-recuperacao-muscular",
  "como-ajustar-a-carga-sem-se-machucar", "como-ajustar-a-dieta-em-dias-de-descanso", "como-ajustar-a-dieta-em-periodo-de-competicao", "como-ajustar-a-dieta-em-semana-de-treino-leve",
  "como-ajustar-o-treino-em-dias-de-menos-energia", "como-comemorar-pequenas-vitorias-sem-esperar-o-resultado-perfeito", "como-declarar-o-imposto-de-renda-sem-cair-na-malha-fina", "como-emitir-nota-fiscal-corretamente-pela-primeira-vez",
  "como-funciona-o-13-salario-passo-a-passo", "como-funciona-o-calculo-do-fgts", "como-identificar-se-um-exercicio-nao-e-ideal-pro-seu-corpo", "como-identificar-sinais-de-baixa-energia-por-alimentacao",
  "como-identificar-sinais-de-deficiencia-de-ferro-em-atletas", "como-manter-a-consistencia-alimentar-em-fase-de-viagem", "como-manter-a-consistencia-sem-motivacao", "como-manter-o-treino-em-dias-de-viagem",
  "como-montar-metas-de-treino-realistas-pro-primeiro-mes", "como-montar-snacks-saudaveis-pra-levar-na-academia", "como-montar-um-cardapio-de-sabado-sem-sabotar-a-semana", "como-montar-um-cardapio-de-treino-pra-quem-e-vegetariano",
  "como-montar-um-lanche-pre-treino-rapido", "como-montar-um-pos-treino-eficiente-sem-suplemento-caro", "como-montar-um-pre-treino-natural-sem-suplemento", "como-montar-um-treino-de-mobilidade-para-quem-trabalha-sentado",
  "como-montar-um-treino-de-reabilitacao-leve-pos-lesao", "como-montar-uma-lista-de-compras-pra-dieta-fitness", "como-planejar-o-pagamento-de-impostos-sem-sufoco-no-caixa", "como-saber-se-esta-progredindo",
  "concorrencia-agressiva-preco", "confidencialidade-nda", "contestacoes-pix", "contrato-aluguel",
  "contrato-honorarios-advocaticios", "contrato-longo-prazo", "contrato-social", "controle-de-fluxo-de-caixa-empresarial",
  "controle-de-frequencia-e-presenca", "crise-de-imagem", "custos-ocultos-processo", "dano-moral",
  "defeito-no-produto", "definir-honorarios-advocaticios", "definir-metas-time", "delegar-sem-perder-controle",
  "demanda-cresce-mais-que-estrutura", "demissao-justa-causa", "demitir-funcionario-chave", "diario-alimentar-e-de-sintomas",
  "diferenca-entre-pro-labore-e-distribuicao-de-lucros", "diferenca-entre-simples-nacional-lucro-presumido-e-lucro-real", "direitos-autorais-postar", "direitos-consumidor",
  "direitos-gestante", "direitos-trabalhador", "direitos-trabalhadores-app", "divisao-de-treino-para-iniciantes",
  "divorcio-caminhos", "empresa-depende-de-voce", "erros-ao-calcular-necessidade-calorica-sozinho", "erros-ao-pular-refeicoes-em-dia-de-treino-intenso",
  "erros-ao-suplementar-sem-orientacao", "erros-ao-voltar-a-treinar", "erros-apresentacoes-investidores", "erros-causa-trabalhista",
  "erros-comunicacao-times-pequenos", "erros-comuns-ao-contar-macros-pela-primeira-vez", "erros-comuns-ao-substituir-refeicao-por-shake", "erros-comuns-ao-treinar-em-jejum",
  "erros-comuns-ao-usar-cinturao-de-musculacao", "erros-comuns-na-folha-de-pagamento", "erros-comuns-na-hidratacao-em-dias-muito-quentes", "erros-comuns-na-reposicao-de-eletrolitos",
  "erros-contrato-sem-ajuda-juridica", "erros-contratos-fornecedores", "erros-de-execucao-no-agachamento-que-sobrecarregam-o-joelho", "erros-de-postura-exercicios-basicos",
  "erros-fluxo-caixa", "erros-precificacao-margem", "erros-precificacao-servico-recorrente", "erros-primeiro-ano-empresa",
  "erros-que-travam-a-abertura-de-uma-empresa", "erros-terceirizar-servico", "estruturar-processo-feedback", "ficha-de-anamnese-nutricional-esportiva",
  "ficha-de-anamnese-personal-trainer", "ficha-de-avaliacao-e-acompanhamento-nutricional-esportivo", "ficha-de-avaliacao-fisica-e-funcional", "ficha-de-controle-de-suplementos",
  "ficha-de-registro-de-medidas-e-avaliacao-antropometrica", "fidelidade-plano-saude", "funil-de-vendas-simples", "golpes-juridicos",
  "guarda-animais", "guarda-compartilhada", "guia-funcionamento-cliente", "heranca-digital",
  "holerite-direitos", "horas-extras", "imovel-na-planta", "indicadores-performance-area",
  "inventario", "kpis-empresa", "lgpd-advocacia", "licenca-maternidade-paternidade",
  "lista-de-compras-para-a-rotina-esportiva", "manual-de-processos-e-procedimentos-empresariais", "medir-alem-faturamento", "mei-me-eireli",
  "mesmo-grupo-muscular-demais", "midia-kit-portfolio", "mitos-gordura-localizada", "mitos-pensao-alimenticia",
  "mitos-sobre-alongamento", "mitos-sobre-bcaa-e-essencial-pra-todo-mundo", "mitos-sobre-carboidrato-a-noite", "mitos-sobre-comer-de-3-em-3-horas-e-obrigatorio",
  "mitos-sobre-gordura-boa-engorda-igual-gordura-ruim", "mitos-sobre-hipertrofia", "mitos-sobre-jejum-e-treino-de-forca", "mitos-sobre-suco-detox-acelera-o-resultado",
  "mitos-sobre-treinar-todo-dia", "mitos-sobre-treino-de-abdomen", "mitos-sobre-whey-protein-faz-mal-pro-rim", "multa-transito",
  "negociar-fornecedores", "nome-negativado", "notificacao-extrajudicial", "o-que-comer-antes-do-treino-pra-ter-mais-energia",
  "o-que-considerar-antes-de-contratar-seu-primeiro-funcionario", "o-que-considerar-antes-de-cortar-carboidrato-totalmente", "o-que-considerar-antes-de-fazer-dieta-cetogenica-e-treinar-pesado", "o-que-considerar-antes-de-mudar-de-modalidade-de-treino",
  "o-que-considerar-antes-de-tomar-creatina", "o-que-considerar-antes-de-treinar-com-dor", "o-que-considerar-antes-de-treinar-sozinho-pela-primeira-vez", "o-que-considerar-antes-de-usar-termogenico",
  "o-que-e-das-e-por-que-atrasar-ele-custa-caro", "o-que-e-planejamento-tributario-e-por-que-nao-e-sonegacao", "o-que-fazer-antes-de-voltar-a-treinar-apos-lesao", "o-que-fazer-em-dias-de-treino-dobrado",
  "o-que-fazer-se-cair-na-malha-fina", "o-que-fazer-se-o-apetite-sumir-em-fase-de-corte", "o-que-fazer-se-o-treino-parar-de-te-dar-prazer", "o-que-fazer-se-sentir-enjoo-durante-o-treino",
  "o-que-muda-no-seu-bolso-ao-formalizar-o-negocio", "o-que-observar-no-primeiro-mes-de-um-aluno-novo", "o-que-priorizar-intensidade-ou-volume-de-treino", "o-que-priorizar-na-alimentacao-em-semana-de-prova-ou-maratona",
  "o-que-priorizar-na-dieta-em-fase-de-bulking", "o-que-priorizar-na-dieta-em-fase-de-cutting", "o-que-priorizar-no-cafe-da-manha-de-quem-treina-cedo", "o-que-priorizar-no-jantar-de-quem-treina-a-noite",
  "o-que-priorizar-no-pos-treino-de-forca-vs-pos-treino-de-cardio", "o-que-priorizar-no-treino-curto", "o-que-priorizar-no-treino-para-rotina-corrida", "okrs-trimestrais-time-pequeno",
  "onboarding-cliente", "orcamento-anual-realista", "partilha-bens-divorcio", "pesquisa-satisfacao",
  "planejador-semanal-de-refeicoes-e-treinos", "planejamento-comercial-e-gestao-de-vendas", "planejamento-conteudo", "planejamento-de-periodizacao-de-treino",
  "planejamento-estrategico", "planejamento-estrategico-empresarial", "planejamento-estrategico-tarde", "planejamento-individual-de-treino",
  "planejamento-sucessorio", "planilha-de-acompanhamento-de-treinos", "planilha-de-hidratacao-treino-e-recuperacao", "planner-de-preparacao-de-refeicoes-meal-prep",
  "plano-carreira-interno", "plano-contingencia-financeira", "plano-sucessao", "ponto-de-equilibrio",
  "prazos-fiscais-que-todo-empreendedor-esquece", "prescricao-divida", "prestacao-de-servicos", "primeiros-90-dias-negocio",
  "processo-onboarding", "procuracao-judicial-extrajudicial", "propaganda-enganosa", "proposta-comercial",
  "proposta-comercial-empresarial", "protecao-marca", "publico-alvo-erros", "quem-e-o-social-media",
  "rastreador-mensal-de-habitos-alimentares-e-rotina-esportiva", "relatorio-de-acompanhamento-nutricional-esportivo", "relatorio-de-atendimento-e-acompanhamento-mensal", "relatorio-de-evolucao-do-aluno",
  "relatorio-metricas", "relatorio-reuniao-empresarial", "repensar-gestao-empresa", "rescisao-contratual",
  "rescisao-indireta", "respiracao-errada-no-treino", "reunioes-curtas", "revisar-antes-expandir-equipe",
  "revisar-contrato-social", "roteiro-reels", "saida-de-socio", "sinais-automatizar-processo",
  "sinais-cfo-part-time", "sinais-contratando-errado", "sinais-cultura-organizacional-fraca", "sinais-de-desequilibrio-muscular-que-passam-despercebidos",
  "sinais-de-fadiga-muscular-que-pedem-descanso", "sinais-de-overtraining", "sinais-de-overtraining-capa", "sinais-de-que-sua-dieta-esta-sabotando-seu-treino",
  "sinais-de-que-sua-ingestao-de-gordura-esta-desequilibrada", "sinais-de-que-sua-recuperacao-muscular-esta-lenta-pela-alimentacao", "sinais-de-que-sua-tecnica-no-levantamento-terra-esta-errada", "sinais-de-que-voce-esta-comendo-pouca-proteina",
  "sinais-de-que-voce-esta-comendo-pouco-pro-seu-gasto-calorico", "sinais-de-que-voce-precisa-comer-mais-fibra", "sinais-de-que-voce-precisa-de-acompanhamento-profissional", "sinais-de-que-voce-precisa-de-mais-descanso-entre-series",
  "sinais-de-que-voce-precisa-rever-a-ingestao-de-sodio", "sinais-de-que-voce-precisa-trocar-de-regime-tributario", "sinais-reposicionamento", "sinais-trocar-de-treino",
  "sociedade-amigos", "template01", "template02", "template03",
  "template04", "template05", "template06", "template07",
  "template08", "template09", "template10", "template11",
  "template12", "template13", "template14", "template15",
  "template16", "template17", "template18", "template19",
  "template20", "template21", "template22", "template23",
  "template24", "template25", "template26", "template27",
  "template28", "template29", "template30", "template31",
  "template32", "template33", "template34", "template35",
  "template36", "template37", "template38", "template39",
  "template40", "template41", "template42", "template43",
  "template44", "template45", "template46", "template47",
  "template48", "template49", "template50", "template51",
  "termo-acordo-extrajudicial", "termo-de-prestacao-de-servicos-de-personal-trainer", "testamento", "tontura-durante-o-treino",
  "treinar-ate-a-falha", "treinar-com-seguranca-na-gravidez", "treino-em-casa-sem-equipamento", "treino-funcional-para-iniciantes",
  "trocar-sistema-gestao", "usucapiao", "virar-socio-de-alguem",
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
