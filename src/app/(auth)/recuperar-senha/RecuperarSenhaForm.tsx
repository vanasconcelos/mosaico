"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { recuperarSenhaAction, type RecuperarSenhaState } from "../actions";

const initialState: RecuperarSenhaState = { error: null, sent: false };

const inputClass =
  "mt-1 w-full rounded-[3px] border border-mosaico-border/40 bg-mosaico-bg px-4 py-3 font-sans text-mosaico-ink outline-none focus:border-mosaico-accent-deep";

const GENERIC_ERROR = "Não foi possível enviar agora. Tente de novo.";

/** Achado da auditoria de 2026-12-08: toda falha (rate limit, serviço
 * de e-mail fora do ar, configuração ausente) caía na mesma frase
 * genérica — nunca orientava quem bateu num limite de verdade a
 * esperar, por exemplo. Códigos confirmados na documentação oficial
 * do Supabase Auth, nenhum inventado.
 *
 * `email_address_not_authorized` (achado da auditoria de 2026-12-08,
 * via documentação oficial): o serviço de e-mail EMBUTIDO do
 * Supabase — usado enquanto nenhum SMTP próprio estiver configurado
 * em Authentication > Emails — só envia pra endereços que sejam
 * membros da organização do projeto no painel, e tem um limite de
 * envio por hora baixo o bastante pra aparecer numa sessão comum de
 * testes (é o que `over_email_send_rate_limit`, acima, cobre). Essa
 * mensagem nunca confirma nem nega se a conta existe — só que o
 * ENVIO em si não está disponível pra esse endereço hoje.
 */
function messageForRecuperarSenhaError(error: string): string {
  switch (error) {
    case "over_email_send_rate_limit":
      return "Muitas tentativas em pouco tempo. Aguarde um pouco antes de tentar de novo.";
    case "validation_failed":
    case "email_address_invalid":
      return "Confira se o e-mail foi digitado corretamente.";
    case "email_address_not_authorized":
      return "Não foi possível enviar e-mail para este endereço no momento. Entre em contato com o suporte.";
    default:
      return GENERIC_ERROR;
  }
}

export function RecuperarSenhaForm() {
  const [state, formAction, pending] = useActionState(
    recuperarSenhaAction,
    initialState,
  );
  const enviado = state.sent;

  return (
    <main className="flex flex-1 items-center bg-mosaico-bg py-20">
      <Container>
        <div className="mx-auto max-w-sm">
          <p className="font-sans text-xs font-semibold tracking-[0.2em] text-mosaico-accent-deep uppercase">
            Minha conta
          </p>
          <h1 className="mt-3 font-serif text-3xl text-mosaico-ink sm:text-4xl">
            Recuperar senha
          </h1>

          {enviado ? (
            <p
              role="status"
              aria-live="polite"
              className="mt-8 font-sans text-base text-mosaico-ink-soft"
            >
              Se houver uma conta com esse e-mail, enviamos um link para
              redefinir a senha.
            </p>
          ) : (
            <form action={formAction} className="mt-8 space-y-5">
              <label className="block font-sans text-sm text-mosaico-ink-soft">
                E-mail
                <input type="email" name="email" required className={inputClass} />
              </label>

              {state.error && (
                <p role="alert" className="font-sans text-sm text-mosaico-red">
                  {messageForRecuperarSenhaError(state.error)}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="w-full rounded-full bg-mosaico-accent-deep px-7 py-3.5 font-sans text-sm font-semibold tracking-wide text-mosaico-bg uppercase transition-colors hover:bg-mosaico-ink disabled:opacity-60"
              >
                {pending ? "Enviando..." : "Enviar link de redefinição"}
              </button>
            </form>
          )}

          <p className="mt-6 font-sans text-sm text-mosaico-ink-soft">
            <Link href="/login" className="underline underline-offset-4">
              Voltar ao login
            </Link>
          </p>
        </div>
      </Container>
    </main>
  );
}
