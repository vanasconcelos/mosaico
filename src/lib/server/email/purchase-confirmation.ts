/**
 * E-mail de confirmação de compra — só texto/HTML, sem nenhum I/O (sem
 * Resend, sem Supabase). Pura por desenho: fácil de testar sozinha, e
 * nunca pode ser a causa de uma falha de rede/API no meio do envio.
 *
 * Paleta e tipografia copiadas de src/app/globals.css (mesmos valores
 * hex por trás de --color-bg/--color-ink/--color-accent-deep etc. —
 * clientes de e-mail não leem CSS custom properties nem `color-mix`,
 * por isso os valores fixos aqui) e do nome dos fontes já usados no
 * site (Fraunces/Karla, carregados via Google Fonts — único host de
 * fonte que os clientes de e-mail mais comuns conseguem carregar de
 * fora; fallback para serif/sans-serif do sistema nos que bloqueiam
 * fonte externa, ex.: Outlook desktop).
 *
 * Canal de atendimento: `falecomosaico@gmail.com` — mesmo endereço já
 * publicado como contato oficial em Termos de Uso e Política de
 * Privacidade (ambos em produção); nunca um canal novo inventado aqui.
 */

import { formatCentsBRL } from "@/lib/pricing";

const COLOR_BG = "#f7f0e8";
const COLOR_SURFACE = "#d8c3a8";
const COLOR_INK = "#17130f";
const COLOR_INK_SOFT = "#6c6761"; // aproximação fixa do color-mix (62% ink / 38% bg) do site
const COLOR_BORDER = "#382219";
const COLOR_ACCENT_DEEP = "#541126";

const PRODUTO = "Mosaico — Acesso Global";
const TAGLINE = "Kits de templates editáveis no Canva, organizados por profissão.";
const CONTATO = "falecomosaico@gmail.com";

export interface PurchaseConfirmationEmailInput {
  /** Primeiro nome do comprador, vindo do `payer` do Mercado Pago —
   * `null`/ausente em pagamentos sem esse dado (ex.: alguns fluxos de
   * Pix). Nunca inventado: saudação genérica quando ausente. */
  firstName?: string | null;
  /** URL de `/conta` no mesmo domínio do site — `null` quando
   * `NEXT_PUBLIC_SITE_URL` não está configurada; nesse caso o e-mail
   * orienta sem um link clicável, nunca inventa um domínio. */
  accountUrl: string | null;
  /** Valor real cobrado, em centavos, vindo de `transaction_amount` do
   * próprio pagamento no Mercado Pago (nunca `MOSAICO_PRICE_CENTS` —
   * essa é a constante comercial, esta aqui é o que de fato foi pago,
   * que normalmente coincide, mas a fonte correta para o e-mail é
   * sempre o pagamento real). `null` só se o Mercado Pago não trouxe
   * esse campo — nesse caso o e-mail nunca inventa um valor, só omite
   * a linha de valor. */
  amountCents: number | null;
}

export interface PurchaseConfirmationEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderPurchaseConfirmationEmail(
  input: PurchaseConfirmationEmailInput,
): PurchaseConfirmationEmail {
  const saudacao =
    input.firstName && input.firstName.trim() !== ""
      ? `Oi, ${input.firstName.trim()}!`
      : "Oi!";
  const safeSaudacao = escapeHtml(saudacao);

  const subject = "Seu acesso ao Mosaico está confirmado";

  const botaoHtml = input.accountUrl
    ? `
      <tr>
        <td class="mosaico-padding" style="padding:28px 48px 4px;">
          <a href="${escapeHtml(input.accountUrl)}"
             style="display:inline-block;background-color:${COLOR_ACCENT_DEEP};color:${COLOR_BG};text-decoration:none;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;padding:14px 28px;border-radius:999px;">
            Entrar na minha conta
          </a>
        </td>
      </tr>`
    : "";

  const orientacaoAcesso = input.accountUrl
    ? `Para acessar seus kits, entre na sua conta usando o mesmo e-mail da compra.`
    : `Para acessar seus kits, entre na sua conta no Mosaico usando o mesmo e-mail da compra.`;

  const valorFormatado =
    typeof input.amountCents === "number" && Number.isFinite(input.amountCents)
      ? formatCentsBRL(input.amountCents)
      : null;
  const valorHtml = valorFormatado
    ? `
      <tr>
        <td class="mosaico-padding" style="padding:16px 48px 0;">
          <p style="margin:0;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:${COLOR_INK_SOFT};">
            Valor pago: <strong style="color:${COLOR_INK};">${escapeHtml(valorFormatado)}</strong>
          </p>
        </td>
      </tr>`
    : "";

  const html = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light" />
    <title>${escapeHtml(subject)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Karla:wght@400;700&display=swap"
    />
    <style>
      body { margin: 0; padding: 0; background-color: ${COLOR_SURFACE}; }
      table { border-collapse: collapse; }
      img { border: 0; }
      @media (max-width: 480px) {
        .mosaico-container { width: 100% !important; }
        .mosaico-padding { padding-left: 20px !important; padding-right: 20px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:${COLOR_SURFACE};">
    <!-- Preview text (oculto, só pra lista de e-mails do cliente) -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
      Pagamento aprovado — seu acesso completo ao Mosaico já está liberado.
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${COLOR_SURFACE};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" class="mosaico-container" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background-color:${COLOR_BG};border-radius:3px;overflow:hidden;">
            <tr>
              <td class="mosaico-padding" style="padding:40px 48px 8px;">
                <p style="margin:0;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${COLOR_ACCENT_DEEP};">
                  Pagamento confirmado
                </p>
                <h1 style="margin:14px 0 0;font-family:'Fraunces',Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;color:${COLOR_INK};">
                  ${safeSaudacao}
                </h1>
              </td>
            </tr>
            <tr>
              <td class="mosaico-padding" style="padding:16px 48px 0;">
                <p style="margin:0 0 16px;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${COLOR_INK};">
                  Recebemos a confirmação do seu pagamento pelo Mercado Pago.
                  Seu acesso ao <strong>${escapeHtml(PRODUTO)}</strong> já está liberado.
                </p>
                <p style="margin:0 0 16px;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${COLOR_INK};">
                  Esse acesso é único e vale para <strong>todo o catálogo</strong> —
                  todos os kits, packs e templates do Mosaico, sem seleção por
                  item.
                </p>
                <p style="margin:0;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${COLOR_INK};">
                  ${escapeHtml(orientacaoAcesso)}
                </p>
              </td>
            </tr>
            ${valorHtml}
            <tr>
              <td class="mosaico-padding" style="padding:16px 48px 0;">
                <p style="margin:0;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:${COLOR_INK};">
                  Na sua conta, você encontra os seis kits disponíveis e
                  pode abrir qualquer template direto no Canva, já na sua
                  própria cópia — pronta para editar texto, foto e cor.
                </p>
              </td>
            </tr>
            ${botaoHtml}
            <tr>
              <td class="mosaico-padding" style="padding:8px 48px 32px;">
                <p style="margin:0 0 8px;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:${COLOR_INK_SOFT};">
                  Este e-mail é um complemento — o acesso já está disponível
                  na sua conta independentemente dele. Se tiver qualquer
                  dificuldade para entrar, confirme que está usando o mesmo
                  e-mail com que fez a compra.
                </p>
                <p style="margin:0;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:13px;line-height:1.6;color:${COLOR_INK_SOFT};">
                  Precisa de ajuda? Escreva para
                  <a href="mailto:${CONTATO}" style="color:${COLOR_ACCENT_DEEP};">${CONTATO}</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="border-top:1px solid ${COLOR_BORDER}26;padding:24px 48px 32px;">
                <p style="margin:0;font-family:'Fraunces',Georgia,'Times New Roman',serif;font-size:16px;color:${COLOR_INK};">
                  Mosaico
                </p>
                <p style="margin:4px 0 0;font-family:'Karla',Arial,Helvetica,sans-serif;font-size:13px;color:${COLOR_INK_SOFT};">
                  ${escapeHtml(TAGLINE)}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const linhasTexto = [
    saudacao,
    "",
    `Recebemos a confirmação do seu pagamento pelo Mercado Pago. Seu acesso ao ${PRODUTO} já está liberado.`,
    "",
    "Esse acesso é único e vale para todo o catálogo — todos os kits, packs e templates do Mosaico, sem seleção por item.",
    "",
    orientacaoAcesso,
    ...(valorFormatado ? ["", `Valor pago: ${valorFormatado}`] : []),
    "",
    "Na sua conta, você encontra os seis kits disponíveis e pode abrir qualquer template direto no Canva, já na sua própria cópia — pronta para editar texto, foto e cor.",
    ...(input.accountUrl ? ["", `Entrar na minha conta: ${input.accountUrl}`] : []),
    "",
    "Este e-mail é um complemento — o acesso já está disponível na sua conta independentemente dele. Se tiver qualquer dificuldade para entrar, confirme que está usando o mesmo e-mail com que fez a compra.",
    "",
    `Precisa de ajuda? Escreva para ${CONTATO}.`,
    "",
    "Mosaico",
    TAGLINE,
  ];

  return { subject, html, text: linhasTexto.join("\n") };
}
