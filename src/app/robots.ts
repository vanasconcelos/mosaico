import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/lib/server/site-url";

/**
 * Páginas de autenticação/conta (`/login`, `/cadastro`, `/conta`,
 * `/recuperar-senha`, `/atualizar-senha`) não ficam em `disallow` aqui —
 * de propósito (Fase 4.3, item 3): bloquear no robots.ts impediria o
 * Googlebot de sequer rastrear essas páginas e ler a diretiva `noindex`
 * que cada uma já declara no próprio `metadata.robots` (ver cada
 * page.tsx). Bloquear E marcar noindex ao mesmo tempo é a combinação que
 * a própria documentação do Google desaconselha — a diretiva no HTML
 * nunca chega a ser lida.
 */
export default function robots(): MetadataRoute.Robots {
  // `resolveSiteUrl()` (achado da auditoria de 2026-12-08): mesma
  // validação já usada no fluxo de autenticação — nunca mais um
  // `process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"`
  // cru. Diferente de actions.ts, aqui não há como falhar
  // explicitamente pra um visitante (robots.txt não tem "erro" pra
  // mostrar) — por isso, só nesse caso excepcional (produção com a
  // variável ausente ou inválida, nunca observado nesta auditoria),
  // cai no mesmo localhost de antes, mas agora LOGADO, nunca
  // silencioso.
  const resolved = resolveSiteUrl();
  if (!resolved) {
    console.error("robots.ts: NEXT_PUBLIC_SITE_URL ausente ou inválida — sitemap apontaria para localhost");
  }
  const baseUrl = resolved ?? "http://localhost:3000";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
