/**
 * Preço único do Mosaico — fonte canônica única, em centavos. Valor
 * puro, sem nenhuma dependência (nem do SDK do Mercado Pago, nem de
 * variável de ambiente, nem de nada exclusivo do servidor) — por isso
 * este módulo pode ser importado tanto por componentes de servidor
 * quanto por componentes `"use client"` sem risco de arrastar nada
 * sensível pro bundle do navegador. `src/lib/server/mercadopago.ts`
 * reexporta este valor pro checkout continuar importando de onde já
 * importava, sem precisar mudar nada lá.
 */
export const MOSAICO_PRICE_CENTS = 14790;

/**
 * Formata o preço no padrão brasileiro (ex.: "R$ 147,90") — única
 * função que sabe formatar esse valor; nenhum componente deve montar a
 * string na mão. Usa `Intl` (correto pra qualquer valor futuro,
 * inclusive milhares), só normalizando o espaço que o `Intl` insere
 * entre "R$" e o número (NBSP, U+00A0) pro espaço comum — o mesmo
 * caractere que já existia no texto fixo da FAQ antes desta mudança,
 * pra não alterar a renderização.
 */
export function formatMosaicoPrice(): string {
  return formatCentsBRL(MOSAICO_PRICE_CENTS);
}

/**
 * Mesma formatação de `formatMosaicoPrice()`, mas para um valor
 * arbitrário em centavos — usada onde o valor a exibir não é
 * necessariamente `MOSAICO_PRICE_CENTS` (ex.: o valor realmente pago,
 * vindo do Mercado Pago, no e-mail de confirmação de compra). Nunca
 * duplica a lógica de formatação — `formatMosaicoPrice()` só chama
 * esta função com o preço fixo.
 */
export function formatCentsBRL(cents: number): string {
  return (cents / 100)
    .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    .replace(/ /g, " ");
}

/**
 * Textos comerciais sobre o preço — fonte única (revisão de 2026-11-30:
 * achado real de que `/conta` prometia "editar e baixar qualquer
 * template", quando o download/.zip depende da allowlist de
 * distribuição, hoje vazia — só a edição no Canva está de fato
 * disponível para os 323 templates hoje. Nenhum texto comercial deve
 * prometer o que a allowlist ainda não libera).
 *
 * `MOSAICO_ACCESS_SUMMARY`: deixa explícito que o valor é da
 * PLATAFORMA (não de um kit ou template isolado) e descreve só o que
 * já funciona de ponta a ponta hoje (edição no Canva) — nunca "baixar"
 * enquanto a allowlist estiver vazia. Nunca menciona kits futuros
 * (decisão ainda aberta, ver FaqSection).
 *
 * `MOSAICO_INSTALLMENTS_NOTE`: nunca declara quantidade de parcelas,
 * ausência de juros ou qualquer condição específica — o Checkout Pro
 * do Mercado Pago não tem nenhuma restrição de `installments`
 * configurada no código (ver `src/app/api/checkout/route.ts`), então
 * as opções reais dependem só do cartão/banco do comprador e das
 * condições vigentes na conta do Mercado Pago no momento do pagamento
 * — nunca algo que o Mosaico decida ou garanta de antemão.
 */
export const MOSAICO_ACCESS_SUMMARY =
  "Valor de acesso à plataforma Mosaico — não de um template ou kit isolado. Libera a edição no Canva de todos os templates disponíveis, em qualquer kit já publicado.";

export const MOSAICO_INSTALLMENTS_NOTE =
  "Parcelamento pode estar disponível, de acordo com o cartão e as condições oferecidas pelo Mercado Pago — as opções exatas aparecem na tela de pagamento, antes de você confirmar.";
