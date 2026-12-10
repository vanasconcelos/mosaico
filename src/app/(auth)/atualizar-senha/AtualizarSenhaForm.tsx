"use client";

import { useActionState } from "react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { atualizarSenhaAction, type AuthActionState } from "../actions";

const initialState: AuthActionState = { error: null };

const inputClass =
  "mt-1 w-full rounded-[3px] border border-mosaico-border/40 bg-mosaico-bg px-4 py-3 font-sans text-mosaico-ink outline-none focus:border-mosaico-accent-deep";

const GENERIC_ERROR =
  "Não foi possível atualizar a senha. O link pode ter expirado — peça um novo em \"Esqueci minha senha\".";

/** Achado da auditoria de 2026-12-08: toda falha mostrava a mesma
 * mensagem genérica de "link expirado", mesmo quando a causa real era
 * outra (senhas diferentes, por exemplo) — nunca a causa certa pra
 * quem só errou a digitação. */
function messageForAtualizarSenhaError(error: string): string {
  if (error === "A senha precisa ter pelo menos 6 caracteres.") return error;
  switch (error) {
    case "password_mismatch":
      return "As duas senhas digitadas não são iguais. Confira e tente de novo.";
    case "weak_password":
      return "Escolha uma senha mais forte — use pelo menos 6 caracteres, evitando sequências óbvias.";
    default:
      return GENERIC_ERROR;
  }
}

/**
 * Só renderizado pelo page.tsx quando já confirmou sessão válida —
 * `atualizarSenhaAction` (actions.ts) ainda rejeita sozinho se a sessão
 * cair entre a checagem e o envio do formulário (ex.: expirou no meio),
 * nunca confia só na checagem feita antes de montar este componente.
 */
export function AtualizarSenhaForm() {
  const [state, formAction, pending] = useActionState(
    atualizarSenhaAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <label className="block font-sans text-sm text-mosaico-ink-soft">
        Nova senha
        <PasswordInput
          name="senha"
          required
          minLength={6}
          autoComplete="new-password"
          className={inputClass}
        />
      </label>

      <label className="block font-sans text-sm text-mosaico-ink-soft">
        Confirmar nova senha
        <PasswordInput
          name="confirmarSenha"
          required
          minLength={6}
          autoComplete="new-password"
          className={inputClass}
        />
      </label>

      {state.error && (
        <p role="alert" className="font-sans text-sm text-mosaico-red">
          {messageForAtualizarSenhaError(state.error)}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-mosaico-accent-deep px-7 py-3.5 font-sans text-sm font-semibold tracking-wide text-mosaico-bg uppercase transition-colors hover:bg-mosaico-ink disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Salvar nova senha"}
      </button>
    </form>
  );
}
