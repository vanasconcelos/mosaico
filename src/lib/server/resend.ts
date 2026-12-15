import { Resend } from "resend";

/**
 * `null` sem `RESEND_API_KEY` configurada — nunca lança, nunca inventa
 * um valor. Mesmo padrão de `getMercadoPagoConfig()`
 * (src/lib/server/mercadopago.ts) e `createAdminClient()`
 * (src/lib/server/supabase-admin.ts). Quem chama deve tratar `null`
 * como "e-mail ainda não configurado" e seguir sem enviar — nunca
 * simular sucesso, e nunca deixar isso afetar a liberação de acesso
 * (que não depende de e-mail nenhum).
 */
export function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

/**
 * Endereço remetente — `null` sem `EMAIL_FROM` configurada. Nunca um
 * valor chumbado no código (ex.: "noreply@mosaico.com"): o domínio
 * real só existe depois de verificado no Resend, decisão de uma etapa
 * posterior (ver .env.example).
 */
export function getEmailFromAddress(): string | null {
  const from = process.env.EMAIL_FROM;
  return from && from.trim() !== "" ? from : null;
}
