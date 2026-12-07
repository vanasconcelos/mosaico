import { NextResponse } from "next/server";
import { getMercadoPagoConfig, resolveMercadoPagoEnvironment } from "@/lib/server/mercadopago";

/**
 * Rota de diagnóstico TEMPORÁRIA — criada em 2026-12-07, só leitura,
 * sem nenhum efeito colateral, pra identificar a conta real por trás
 * de `MERCADOPAGO_ACCESS_TOKEN` sem nunca expor o token em si. Chama
 * o endpoint oficial `GET /users/me` do Mercado Pago (autenticado com
 * o mesmo Access Token já configurado no servidor) e devolve só
 * classificação não sensível da conta — nunca o id numérico, nome,
 * e-mail ou qualquer dado pessoal, e nunca o token.
 *
 * Removida depois de usada uma vez para o diagnóstico — não é parte
 * permanente da aplicação.
 */
export async function GET() {
  const config = getMercadoPagoConfig();
  if (!config) {
    return NextResponse.json(
      { error: "mercadopago_not_configured" },
      { status: 501, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const environment = resolveMercadoPagoEnvironment();

  let mpResponse: Response;
  try {
    mpResponse = await fetch("https://api.mercadopago.com/users/me", {
      headers: { Authorization: `Bearer ${config.accessToken}` },
      cache: "no-store",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "mercadopago_api_unreachable",
        errorClass: err instanceof Error ? err.constructor.name : typeof err,
      },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  if (!mpResponse.ok) {
    // Nunca repassa o corpo da resposta de erro (pode conter detalhe
    // interno) — só o status HTTP, suficiente pro diagnóstico (ex.:
    // 401 aqui sinalizaria token inválido/revogado).
    return NextResponse.json(
      { error: "mercadopago_api_error", status: mpResponse.status },
      { status: 502, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const body: unknown = await mpResponse.json();
  const data = (body ?? {}) as Record<string, unknown>;

  // Só os 4 campos abaixo, nenhum outro — nunca `id`, `nickname`,
  // `first_name`/`last_name`, `email` ou qualquer identificador
  // pessoal da conta.
  const tags = Array.isArray(data.tags) ? (data.tags as unknown[]) : [];

  return NextResponse.json(
    {
      declaredEnvironment: environment,
      siteId: typeof data.site_id === "string" ? data.site_id : null,
      countryId: typeof data.country_id === "string" ? data.country_id : null,
      isTestUserAccount: tags.includes("test_user"),
      accountType: typeof data.user_type === "string" ? data.user_type : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
