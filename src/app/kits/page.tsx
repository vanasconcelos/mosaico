import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { KitCatalogCard } from "@/components/kits/KitCatalogCard";
import { CatalogSearchBox } from "@/components/kits/CatalogSearchBox";
import { getAllKits, getAllTemplates } from "@/lib/catalog";
import { buildCatalogSearchIndex } from "@/lib/catalog-search";
import { formatMosaicoPrice } from "@/lib/pricing";

/**
 * Metadados próprios do catálogo (Fase 4.3, item 1) — contagens reais,
 * calculadas do mesmo jeito que o corpo da página já calcula (nunca um
 * número hardcoded). Sem imagem própria: herda o fallback institucional
 * de src/app/opengraph-image.tsx (nenhuma arte representaria "todos os
 * kits" sem favorecer um produto específico).
 *
 * `generateMetadata` (async) em vez de `export const metadata` — Fase 2
 * (integração do catálogo real via src/lib/catalog.ts): a leitura do
 * Supabase é assíncrona, e `const metadata` só aceita um valor estático.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [kits, templates] = await Promise.all([getAllKits(), getAllTemplates()]);
  return {
    title: "Catálogo de kits",
    description: `${kits.length} coleções de templates organizadas por profissão, somando ${templates.length} templates editáveis no Canva.`,
  };
}

/**
 * Catálogo (`/kits`, novo em 2026-10-20) — antes não existia: a única
 * listagem de todos os kits era a antiga `KitsSection` na própria home.
 * Agora home e catálogo têm funções distintas: a home faz curadoria
 * (3 kits em destaque), o catálogo lista os `getAllKits()`
 * completos, carregados dinamicamente — nenhuma lista fixa paralela.
 *
 * Três lacunas do brief original, resolvidas explicitamente em vez de
 * deixadas em aberto:
 * - Preço/informação comercial: não existe campo de preço por kit no tipo
 *   `Kit` (o valor é da plataforma, não por kit) — esta página mostra o
 *   valor único logo na introdução, e cada card com conteúdo real (ver
 *   `KitCatalogCard`) mostra a mesma informação, nunca um "N/A" nem um
 *   preço inventado por kit.
 * - Filtro por categoria/profissão: resolvido pela busca por texto
 *   (`CatalogSearchBox`, 2026-11-30) — ver seção 8 de
 *   `docs/mosaico-plano-de-lancamento.md` para o porquê de não ter sido
 *   construído antes (catálogo público real ainda pequeno demais) e por
 *   que deixou de se aplicar (11 kits/323 templates já cadastrados).
 * - Loading/vazio/erro: não aplicável — `getAllKits()` é síncrono, sem
 *   I/O, nunca vazio; fingir esses estados simularia uma infraestrutura
 *   assíncrona que não existe no projeto.
 */
export default async function KitsCatalogPage() {
  const [kits, templates] = await Promise.all([getAllKits(), getAllTemplates()]);
  const totalTemplates = templates.length;
  const searchIndex = buildCatalogSearchIndex(kits, templates);

  return (
    // `<main>` em vez de `<section>` (Fase 4.9, item 2 da auditoria de
    // acessibilidade) — landmark principal da página, mesma classe/layout
    // de antes, só a tag muda. `/`, `/login`, `/cadastro`, `/recuperar-
    // senha`, `/atualizar-senha` e `/conta` já tinham `<main>` próprio;
    // esta era uma das 3 páginas sem nenhum.
    <main className="bg-grid-paper bg-mosaico-bg py-20 lg:py-28">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-sans text-xs font-semibold tracking-[0.2em] text-mosaico-accent-deep uppercase">
            Catálogo
          </p>
          <h1 className="mt-3 font-serif text-4xl text-mosaico-ink sm:text-5xl">
            Todos os kits do Mosaico
          </h1>
          <p className="mt-4 font-sans text-base text-mosaico-ink-soft">
            {kits.length} coleções organizadas por profissão, somando{" "}
            {totalTemplates} templates já cadastrados. Cada uma reúne o que
            faz sentido pra quem trabalha naquela área — do post de feed ao
            material pra apresentar pro cliente.
          </p>
          <p className="mt-3 font-sans text-sm text-mosaico-ink-soft">
            Um único pagamento de{" "}
            <span className="font-semibold text-mosaico-ink">{formatMosaicoPrice()}</span>{" "}
            dá acesso à plataforma inteira — o preço que aparece em cada kit abaixo não é
            cobrado por kit, é o mesmo valor de acesso repetido.
          </p>
        </div>

        <div className="mt-12">
          <CatalogSearchBox searchIndex={searchIndex}>
            {kits.map((kit, i) => (
              <div key={kit.id} data-kit-slug={kit.slug}>
                <KitCatalogCard
                  kit={kit}
                  tilt={i % 2 === 0 ? -1 : 1}
                  priority={i === 0}
                  index={i}
                />
              </div>
            ))}
          </CatalogSearchBox>
        </div>
      </Container>
    </main>
  );
}
