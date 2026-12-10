import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveSafeNextPath } from "@/lib/safe-next-path";

/**
 * Callback de confirmação de e-mail do cadastro — destino do
 * `emailRedirectTo` passado em `signUp()` (src/app/(auth)/actions.ts).
 * O Supabase já verificou o token no seu próprio link hospedado antes
 * de redirecionar pra cá com `?code=...` (fluxo PKCE, padrão do
 * `@supabase/ssr`); esta rota só troca esse código de uso único por uma
 * sessão real — grava os cookies de sessão pelo client de servidor,
 * mesma peça usada em todo o resto da autenticação — e então manda a
 * pessoa pro destino original.
 *
 * `next` chega aqui vindo da URL (controlada pelo navegador, nunca
 * confiável por si só) — por isso passa de novo por
 * `resolveSafeNextPath` antes de ser usado, a mesma allowlist do login/
 * cadastro. Em qualquer falha (sem `code`, código inválido/expirado),
 * redireciona pro próprio `nextPath` já sanitizado, SEM sessão — nunca
 * finge sucesso.
 *
 * Achado da auditoria de 2026-12-08: antes, qualquer falha caía
 * incondicionalmente em `/login`, mesmo quando `nextPath` era
 * `/atualizar-senha` (o caso de recuperação de senha) — a pessoa nunca
 * via a mensagem "este link não é mais válido" que `/atualizar-senha`
 * já mostra sozinha quando não há sessão (checagem própria da página,
 * ver src/app/(auth)/atualizar-senha/page.tsx), e ficava sem nenhuma
 * explicação do que fazer a seguir. Redirecionar pro próprio
 * `nextPath` resolve isso sem duplicar lógica: se `nextPath` for uma
 * rota protegida (ex.: `/conta`), o próprio `proxy.ts` já manda pro
 * login por conta própria — nenhuma regra nova precisa ser criada
 * aqui, só parar de forçar `/login` incondicionalmente.
 *
 * Quando o Supabase rejeita o link (expirado, já usado, inválido), ele
 * redireciona pra esta mesma URL com `error`/`error_code`/
 * `error_description` na query, em vez de `code` — nunca repassados
 * à pessoa (poderiam conter detalhe técnico), só logados pra
 * diagnóstico, igual ao tratamento de `exchangeCodeForSession` abaixo.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextPath = resolveSafeNextPath(url.searchParams.get("next"));

  if (!code) {
    const errorCode = url.searchParams.get("error_code");
    if (errorCode) {
      console.warn("auth/confirm: Supabase rejeitou o link antes de chegar aqui", errorCode);
    }
    return NextResponse.redirect(new URL(nextPath, request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // Nunca loga o código nem o corpo do erro — só confirma que falhou.
    console.error("auth/confirm: falha ao trocar código por sessão", error.code ?? error.name);
    return NextResponse.redirect(new URL(nextPath, request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
