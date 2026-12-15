import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Callback DEDICADO de recuperação de senha — destino fixo de
 * `redirectTo` em `recuperarSenhaAction` (src/app/(auth)/actions.ts).
 *
 * Achado da investigação de 2026-12-15: o callback compartilhado
 * (`src/app/auth/confirm/route.ts`) decide o destino por um parâmetro
 * `next` na própria URL — e esse parâmetro depende de sobreviver ao
 * redirecionamento hospedado do Supabase (que verifica o link antes de
 * mandar o navegador de volta com `?code=...`). Não foi possível
 * confirmar, só pela leitura, se é o template de e-mail ou o próprio
 * Supabase que descarta esse parâmetro — mas a evidência real do banco
 * (`auth.flow_state`, `authentication_method='recovery'`,
 * `auth_code_issued_at` preenchido) confirma que o `code` PKCE em si
 * sempre chega corretamente. Por isso esta rota nunca depende de um
 * `next` externo: o destino é fixo, decidido só por este arquivo,
 * nunca pela URL — elimina a causa provável do bug e, de propósito,
 * fecha qualquer possibilidade de redirecionamento arbitrário por
 * esta rota (nunca lê nem aceita `next`, `redirect`, ou qualquer outro
 * parâmetro de destino).
 *
 * Nunca redireciona para a página inicial em nenhuma falha (código
 * ausente, inválido, expirado, já usado, ou erro inesperado na troca)
 * — sempre para `/atualizar-senha`, que já sabe mostrar "este link não
 * é mais válido" quando chega sem sessão (checagem própria da página,
 * `src/app/(auth)/atualizar-senha/page.tsx`) e o formulário quando
 * chega com sessão. Nunca finge sucesso.
 *
 * O callback compartilhado (`/auth/confirm`) continua intacto e
 * inalterado — usado por cadastro/confirmação de e-mail, cujo destino
 * (`/conta`) é genérico e correto como está. Esta rota não o substitui,
 * só assume especificamente o caso de recuperação de senha.
 */
export async function GET(request: Request) {
  const RECOVERY_DESTINATION = "/atualizar-senha";
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    // Mesmo padrão do callback compartilhado: quando o Supabase rejeita
    // o link antes de chegar aqui (expirado, já usado, inválido), ele
    // manda `error`/`error_code`/`error_description` em vez de `code` —
    // nunca repassado à pessoa (poderia conter detalhe técnico), só
    // logado pra diagnóstico.
    const errorCode = url.searchParams.get("error_code");
    if (errorCode) {
      console.warn("auth/confirm-recovery: Supabase rejeitou o link antes de chegar aqui", errorCode);
    } else {
      console.warn("auth/confirm-recovery: link acessado sem nenhum código — acesso direto ou link malformado");
    }
    return NextResponse.redirect(new URL(RECOVERY_DESTINATION, request.url));
  }

  const supabase = await createClient();
  let exchangeError: { code?: string; name?: string } | null;
  try {
    const result = await supabase.auth.exchangeCodeForSession(code);
    exchangeError = result.error;
  } catch (err) {
    // Defesa em profundidade — o SDK não deveria lançar aqui (resolve
    // com `{ error }`), mas uma rejeição inesperada nunca pode escapar
    // sem resposta nem fingir que a sessão foi criada.
    console.error("auth/confirm-recovery: exchangeCodeForSession rejeitou inesperadamente", {
      errorClass: err instanceof Error ? err.constructor.name : typeof err,
    });
    return NextResponse.redirect(new URL(RECOVERY_DESTINATION, request.url));
  }

  if (exchangeError) {
    // Cobre código inválido, expirado ou já utilizado — o Supabase não
    // distingue esses três casos por código de erro separado hoje;
    // nunca loga o corpo do erro, só o código/nome, suficiente pra
    // diagnóstico sem expor detalhe interno.
    console.error(
      "auth/confirm-recovery: falha ao trocar código por sessão (expirado, já usado, ou inválido)",
      exchangeError.code ?? exchangeError.name,
    );
    return NextResponse.redirect(new URL(RECOVERY_DESTINATION, request.url));
  }

  // Sucesso: a sessão de recuperação já foi persistida nos cookies da
  // resposta (via `createClient()` → `next/headers`, mesmo mecanismo já
  // usado pelo callback compartilhado). `/atualizar-senha` confirma a
  // sessão por conta própria antes de mostrar o formulário.
  return NextResponse.redirect(new URL(RECOVERY_DESTINATION, request.url));
}
