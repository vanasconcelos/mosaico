import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/server/supabase-admin";
import { runPurchaseConfirmationEmailSweep } from "@/lib/server/purchase-confirmation-email-sweep";

/**
 * Endpoint de recuperação periódica do e-mail de confirmação de compra
 * — pensado para ser chamado pelo Vercel Cron (ver vercel.json), nunca
 * por um navegador nem por nenhum outro cliente público. Reivindica e
 * reenvia, via o mesmo claim atômico + idempotencyKey do Resend já
 * usados pelo webhook (src/lib/server/purchase-confirmation-email.ts),
 * compras 'paid' cujo e-mail nunca foi confirmado com sucesso.
 *
 * NUNCA aplica nenhuma migração, nunca grava em has_paid_access, nunca
 * decide se um pagamento é válido (isso é só apply_purchase_event,
 * migration 0007) — só tenta reenviar um e-mail que já deveria ter
 * saído.
 *
 * AUTENTICAÇÃO: exige o cabeçalho que a própria Vercel envia quando
 * `CRON_SECRET` está configurada como variável de ambiente —
 * `Authorization: Bearer ${CRON_SECRET}` (documentado oficialmente
 * pela Vercel para proteger rotas de Cron Jobs). Comparação em tempo
 * constante (timingSafeEqual, mesmo padrão já usado na validação da
 * assinatura do webhook do Mercado Pago) — nunca um `===` simples, que
 * vazaria o tamanho/prefixo correto por timing. Sem `CRON_SECRET`
 * configurada, o endpoint responde 501 (nunca permite chamada sem
 * segredo, nunca inventa um valor).
 *
 * "Replay" de uma chamada autenticada válida não é um risco aqui: o
 * próprio mecanismo (claim atômico + idempotencyKey) já torna qualquer
 * repetição segura — repetir a varredura não causa e-mail duplicado
 * nem processa a mesma linha duas vezes ao mesmo tempo, só reprocessa
 * o que ainda estiver elegível no momento da nova chamada.
 */
function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const headerBuf = Buffer.from(header, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  return headerBuf.length === expectedBuf.length && timingSafeEqual(headerBuf, expectedBuf);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "cron_not_configured" }, { status: 501 });
  }

  if (!isAuthorized(request, secret)) {
    // Nunca loga o cabeçalho recebido (poderia ser um segredo quase
    // certo, útil para quem está tentando adivinhar por tentativa e
    // erro) — só o fato de ter sido negado.
    console.warn("cron retry-purchase-confirmation-emails: autenticação negada");
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "admin_client_not_configured" }, { status: 501 });
  }

  // try/catch aqui mesmo que runPurchaseConfirmationEmailSweep já não
  // devesse lançar (ela mesma protege cada item individualmente) —
  // defesa em profundidade, mesmo padrão já usado no webhook do
  // Mercado Pago: uma falha inesperada aqui nunca deveria virar um 500
  // genérico do runtime, sempre uma resposta JSON controlada.
  let resultado;
  try {
    resultado = await runPurchaseConfirmationEmailSweep(admin);
  } catch (err) {
    console.error("cron retry-purchase-confirmation-emails: a varredura rejeitou inesperadamente", {
      errorClass: err instanceof Error ? err.constructor.name : typeof err,
    });
    return NextResponse.json({ error: "sweep_failed" }, { status: 500 });
  }

  // Log estruturado, só contagens — nunca e-mail, nunca token, nunca
  // dado de pagamento, nunca id de usuário/compra individual.
  console.log("cron retry-purchase-confirmation-emails: concluído", {
    processados: resultado.processados,
    enviados: resultado.enviados,
    recuperados: resultado.recuperados,
    falharam: resultado.falharam,
    pulados: resultado.pulados,
    vazio: resultado.vazio,
    interrompidosPorTempo: resultado.interrompidosPorTempo,
    esgotados: resultado.esgotados,
  });

  return NextResponse.json({ ok: true, ...resultado });
}
