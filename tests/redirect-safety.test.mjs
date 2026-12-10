// Testa as duas funções que decidem se uma URL devolvida pelo próprio
// backend é segura para navegar/abrir (`extractSafeCanvaUrl` em
// src/lib/canva-url.ts, `extractSafeCheckoutUrl` em ComprarAcessoButton)
// — nunca testadas antes da rodada anterior, apesar de serem a única
// barreira contra um open redirect caso a coluna no banco (ou a
// resposta da API do Mercado Pago) um dia guarde algo fora do domínio
// esperado. `extractSafeCanvaUrl` foi extraída para um módulo
// compartilhado (ver src/lib/canva-url.ts) para ser reutilizável por
// scripts/import-canva-links.mjs — mesmo arquivo, mesmo comportamento,
// testado aqui na nova localização.
// "use client" não impede compilar/requerer o arquivo como módulo puro
// (mesma técnica já usada em outros testes deste projeto) — a função
// testada aqui não usa nenhum hook.

import test from "node:test";
import assert from "node:assert/strict";
import { compile, requireCompiled } from "./helpers/compile.mjs";

const CANVA_URL_ENTRY = "src/lib/canva-url.ts";
const COMPRAR_BUTTON_ENTRY = "src/components/conta/ComprarAcessoButton.tsx";

compile([CANVA_URL_ENTRY, COMPRAR_BUTTON_ENTRY]);

const { extractSafeCanvaUrl } = requireCompiled(CANVA_URL_ENTRY);
const { extractSafeCheckoutUrl } = requireCompiled(COMPRAR_BUTTON_ENTRY);

test("extractSafeCanvaUrl: aceita https://www.canva.com e subdomínios de canva.com", () => {
  assert.equal(
    extractSafeCanvaUrl("https://www.canva.com/design/abc/edit"),
    "https://www.canva.com/design/abc/edit",
  );
  assert.equal(
    extractSafeCanvaUrl("https://link.canva.com/view/abc"),
    "https://link.canva.com/view/abc",
  );
});

test("extractSafeCanvaUrl: rejeita host fora de canva.com, mesmo parecido", () => {
  assert.equal(extractSafeCanvaUrl("https://canva.com.evil.com/x"), null);
  assert.equal(extractSafeCanvaUrl("https://notcanva.com/x"), null);
  assert.equal(extractSafeCanvaUrl("https://evilcanva.com/x"), null);
});

test("extractSafeCanvaUrl: aceita canva.link (domínio oficial de link curto do Canva, usado pelo Template Link) — 2026-11-23, preparação do primeiro lote", () => {
  assert.equal(
    extractSafeCanvaUrl("https://canva.link/jci1un7qk9er2ij"),
    "https://canva.link/jci1un7qk9er2ij",
  );
});

test("extractSafeCanvaUrl: rejeita subdomínio de canva.link (ex.: [nome].canva.link, a função 'Link in Bio' — página pública arbitrária, nunca um Template Link) — host exato, sem wildcard", () => {
  assert.equal(extractSafeCanvaUrl("https://meunegocio.canva.link/qualquer-coisa"), null);
  assert.equal(extractSafeCanvaUrl("https://evil.canva.link/x"), null);
});

// --- Testes adversariais (auditoria independente) ---

test("extractSafeCanvaUrl: rejeita o truque de userinfo (\"https://www.canva.com@evil.com/\") — url.hostname já é 'evil.com', corretamente rejeitado", () => {
  assert.equal(extractSafeCanvaUrl("https://www.canva.com@evil.com/x"), null);
  assert.equal(extractSafeCanvaUrl("https://www.canva.com:1337@evil.com/x"), null);
});

test("extractSafeCanvaUrl: rejeita qualquer URL canva.com legítima que carregue usuário/senha embutidos (defesa em profundidade, achado da auditoria)", () => {
  assert.equal(extractSafeCanvaUrl("https://user:pass@www.canva.com/x"), null);
});

test("extractSafeCanvaUrl: query string contendo 'canva.com' não engana a validação — só o host real importa", () => {
  assert.equal(extractSafeCanvaUrl("https://evil.com/?redirect=www.canva.com"), null);
});

test("extractSafeCanvaUrl: aceita independente de maiúsculas/minúsculas no host (normalização padrão do WHATWG URL)", () => {
  assert.equal(
    extractSafeCanvaUrl("HTTPS://WWW.CANVA.COM/design/abc/view"),
    "HTTPS://WWW.CANVA.COM/design/abc/view",
  );
});

test("extractSafeCanvaUrl: rejeita host com ponto final (FQDN) — limitação conhecida, não insegurança (falso negativo, nunca falso positivo)", () => {
  assert.equal(extractSafeCanvaUrl("https://www.canva.com./x"), null);
});

test("extractSafeCanvaUrl: rejeita protocolos perigosos (data:, javascript:, file:)", () => {
  assert.equal(extractSafeCanvaUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(extractSafeCanvaUrl("javascript:alert(document.cookie)"), null);
  assert.equal(extractSafeCanvaUrl("file:///etc/passwd"), null);
});

test("extractSafeCanvaUrl: rejeita protocolo não-https e valor não-string", () => {
  assert.equal(extractSafeCanvaUrl("http://www.canva.com/x"), null);
  assert.equal(extractSafeCanvaUrl("javascript:alert(1)"), null);
  assert.equal(extractSafeCanvaUrl(null), null);
  assert.equal(extractSafeCanvaUrl(undefined), null);
  assert.equal(extractSafeCanvaUrl(123), null);
  assert.equal(extractSafeCanvaUrl("não é uma url"), null);
});

test("extractSafeCheckoutUrl: aceita mercadopago.com e mercadopago.com.br, com subdomínio", () => {
  assert.equal(
    extractSafeCheckoutUrl("https://www.mercadopago.com.br/checkout/v1/x"),
    "https://www.mercadopago.com.br/checkout/v1/x",
  );
  assert.equal(
    extractSafeCheckoutUrl("https://sandbox.mercadopago.com/x"),
    "https://sandbox.mercadopago.com/x",
  );
});

test("extractSafeCheckoutUrl: rejeita host fora de mercadopago.com(.br), mesmo parecido", () => {
  assert.equal(extractSafeCheckoutUrl("https://mercadopago.com.br.evil.com/x"), null);
  assert.equal(extractSafeCheckoutUrl("https://mercadopago-fake.com/x"), null);
  assert.equal(extractSafeCheckoutUrl("https://notmercadopago.com.br/x"), null);
});

test("extractSafeCheckoutUrl: rejeita protocolo não-https e valor não-string", () => {
  assert.equal(extractSafeCheckoutUrl("http://www.mercadopago.com/x"), null);
  assert.equal(extractSafeCheckoutUrl("javascript:alert(1)"), null);
  assert.equal(extractSafeCheckoutUrl(null), null);
  assert.equal(extractSafeCheckoutUrl(undefined), null);
  assert.equal(extractSafeCheckoutUrl({}), null);
});
