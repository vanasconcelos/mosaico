/**
 * Endereço público do Mosaico, usado pra montar qualquer link que saia
 * do servidor para fora da aplicação (e-mails de confirmação/recuperação
 * de senha, hoje; qualquer novo caso futuro deve usar esta mesma função,
 * nunca reconstruir a lógica em outro lugar).
 *
 * Achado da auditoria de 2026-12-08: `src/app/(auth)/actions.ts` lia
 * `process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"`
 * diretamente — um fallback de desenvolvimento aplicado
 * INCONDICIONALMENTE, inclusive se a variável um dia ficasse ausente em
 * produção (nunca aconteceu nesta auditoria — a variável está presente e
 * correta em Preview e Production — mas o código não tinha nenhuma
 * proteção contra isso acontecer no futuro, e é exatamente esse tipo de
 * ausência silenciosa que gera um link de recuperação de senha
 * apontando para `localhost`, inválido pra qualquer destinatário real).
 *
 * `null` quando não há um endereço público seguro pra usar — quem chama
 * DEVE tratar isso como erro explícito (nunca cair num fallback
 * silencioso em produção). Fora de produção (`NODE_ENV !== "production"`,
 * ex.: `next dev` local), a ausência da variável ainda cai em
 * `http://localhost:3000` — conveniência de desenvolvimento, nunca
 * aplicada quando `NODE_ENV === "production"`. Mesma validação de
 * protocolo já usada em `resolveCheckoutBackUrls`
 * (src/lib/server/mercadopago.ts): precisa ser http/https, e precisa ser
 * https quando `NODE_ENV === "production"`.
 */
export function resolveSiteUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  const isProduction = process.env.NODE_ENV === "production";

  if (!raw) {
    return isProduction ? null : "http://localhost:3000";
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }
  if (isProduction && parsed.protocol !== "https:") {
    return null;
  }

  // Sem barra final — quem chama concatena `/caminho` por conta própria.
  return parsed.origin;
}
