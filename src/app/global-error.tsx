"use client";

import { useEffect } from "react";

/**
 * Único boundary de erro que falta no site (achado da retomada técnica,
 * 2026-11-23) — `error.tsx` já cobre qualquer erro dentro do layout
 * normal; este aqui só entra em cena se o PRÓPRIO layout raiz
 * (`src/app/layout.tsx`) falhar ao renderizar, caso raro. Por isso
 * precisa declarar `<html>`/`<body>` própria (substitui o layout
 * inteiro, não roda dentro dele) e não pode depender de `next/font`
 * nem das classes utilitárias de `globals.css` — nenhuma das duas tem
 * garantia de ter carregado se o próprio layout quebrou. Estilo inline,
 * de propósito, nunca Tailwind aqui.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Só no console — nunca exibido ao visitante, nunca inclui dado de
    // sessão ou link privado (mesma regra de error.tsx).
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f7f0e8",
          color: "#17130f",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: "32rem", textAlign: "center" }}>
          <p
            style={{
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#541126",
              margin: 0,
            }}
          >
            Algo deu errado
          </p>
          <h1
            style={{
              marginTop: "12px",
              fontSize: "28px",
              lineHeight: 1.2,
              margin: "12px 0 0",
            }}
          >
            Não conseguimos carregar o Mosaico agora.
          </h1>
          <p style={{ marginTop: "16px", color: "#6c6761" }}>
            Foi um erro temporário, não algo que você fez. Tente de novo em
            instantes.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: "24px",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              borderRadius: "999px",
              backgroundColor: "#541126",
              color: "#f7f0e8",
              padding: "14px 28px",
              fontSize: "14px",
              fontWeight: 600,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
              border: "none",
              cursor: "pointer",
            }}
          >
            Tentar de novo
          </button>
        </div>
      </body>
    </html>
  );
}
