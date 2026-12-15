// Testes de src/lib/server/email/purchase-confirmation.ts — função pura
// de renderização (sem rede, sem Resend, sem Supabase). Confirma o
// conteúdo exigido pela Fase "Implementação do E-mail de Confirmação de
// Compra" e as duas regras de segurança de template: nunca inventa
// canal de contato, e nunca deixa um nome de comprador malformado
// quebrar o HTML (escapado).

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

const ENTRY = "src/lib/server/email/purchase-confirmation.ts";
compile([ENTRY]);

function load() {
  return requireCompiled(ENTRY);
}

test("assunto fixo, sem variação por entrada", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const a = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: "https://mosaico.com/conta" });
  const b = renderPurchaseConfirmationEmail({ firstName: null, accountUrl: null });
  assert.equal(a.subject, b.subject);
  assert.match(a.subject, /confirmado/i);
});

test("nome do comprador presente -> saudação personalizada no html e no texto", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Marina", accountUrl: null });
  assert.match(html, /Oi, Marina!/);
  assert.match(text, /Oi, Marina!/);
});

test("nome do comprador ausente/vazio -> saudação genérica, nunca um placeholder tipo 'undefined'/'null'", () => {
  const { renderPurchaseConfirmationEmail } = load();
  for (const firstName of [null, undefined, "", "   "]) {
    const { html, text } = renderPurchaseConfirmationEmail({ firstName, accountUrl: null });
    assert.match(html, /Oi!/);
    assert.match(text, /Oi!/);
    assert.doesNotMatch(html, /undefined|null/i);
  }
});

test("nome do comprador com caracteres HTML -> escapado, nunca injetado cru (defesa básica contra payer.first_name hostil)", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html } = renderPurchaseConfirmationEmail({
    firstName: "<script>alert(1)</script>",
    accountUrl: null,
  });
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test("accountUrl presente -> link clicável no html e linha correspondente no texto, usando exatamente a URL recebida", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const url = "http://localhost:3000/conta";
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: url });
  assert.match(html, new RegExp(`<a href="${url}"`));
  assert.match(text, new RegExp(`Entrar na minha conta: ${url}`));
});

test("accountUrl ausente (NEXT_PUBLIC_SITE_URL não configurada) -> nunca inventa um domínio, nenhum botão de conta (o link de contato, falecomosaico@gmail.com, continua presente — é fixo, nunca depende de accountUrl)", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: null, amountCents: null });
  assert.doesNotMatch(html, /Entrar na minha conta<\/a>/);
  assert.doesNotMatch(text, /Entrar na minha conta:/);
  // ainda orienta o que fazer, só sem link clicável
  assert.match(html, /entre na sua conta/i);
});

test("conteúdo obrigatório: nome comercial, confirmação de pagamento, catálogo completo, identificação do Mosaico", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: "https://mosaico.com/conta" });
  for (const content of [html, text]) {
    assert.match(content, /Mosaico — Acesso Global/);
    assert.match(content, /pagamento/i);
    assert.match(content, /todo o catálogo/i);
    assert.match(content, /Mosaico/);
  }
});

test("canal de atendimento é exatamente o já publicado em Termos/Privacidade (falecomosaico@gmail.com), nunca um e-mail fictício inventado", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: null, accountUrl: null, amountCents: null });
  for (const content of [html, text]) {
    assert.match(content, /falecomosaico@gmail\.com/);
    assert.doesNotMatch(content, /suporte@|contato@mosaico|@mosaico\.com/i);
  }
});

test("amountCents presente -> valor pago formatado em BRL aparece no html e no texto", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: null, amountCents: 14790 });
  assert.match(html, /Valor pago:.*R\$\s*147,90/);
  assert.match(text, /Valor pago: R\$\s*147,90/);
});

test("amountCents ausente (Mercado Pago não trouxe o campo) -> nunca inventa um valor, linha omitida", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: null, amountCents: null });
  assert.doesNotMatch(html, /Valor pago/);
  assert.doesNotMatch(text, /Valor pago/);
});

test("conteúdo sempre descreve como usar a plataforma (seis kits, edição no Canva)", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: null, amountCents: null });
  for (const content of [html, text]) {
    assert.match(content, /seis kits/i);
    assert.match(content, /Canva/);
  }
});

test("deixa claro que o e-mail é complementar ao acesso pela conta, nunca a única forma de entrega", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, text } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: "https://mosaico.com/conta" });
  for (const content of [html, text]) {
    assert.match(content, /complemento/i);
  }
});

test("html bem formado: doctype, title correspondendo ao assunto, fecha </html>", () => {
  const { renderPurchaseConfirmationEmail } = load();
  const { html, subject } = renderPurchaseConfirmationEmail({ firstName: "Ana", accountUrl: null });
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, new RegExp(`<title>${subject}</title>`));
  assert.match(html, /<\/html>$/);
});
