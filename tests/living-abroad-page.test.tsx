// Página /a-viver-fora: preços só vistos por quem não é founder, mesmos valores que a página de preços,
// CTA de registo com a campanha, contactos de ajuda com fontes, sem promessas de terapia.
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";

const MESSAGES = { "pt-PT": pt, en } as const;
type Loc = keyof typeof MESSAGES;
const current = vi.hoisted(() => ({ locale: "pt-PT" as string }));
const redirected = vi.hoisted(() => ({ to: null as unknown }));
type Account = { createdAt: Date; planSource: string | null; role: string; onboardedAt: Date | null };
const session = vi.hoisted(() => ({ user: null as Account | null }));
beforeEach(() => { session.user = null; redirected.to = null; current.locale = "pt-PT"; });
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => session.user }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: current.locale, messages: MESSAGES[current.locale as Loc], namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: unknown; children: ReactNode; className?: string }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} className={className}>{children}</a>
  ),
  redirect: (arg: unknown) => { redirected.to = arg; },
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/components/PublicCount", () => ({ PublicCount: () => null, countPublic: () => {} }));

const { default: Page, generateMetadata } = await import("../src/app/[locale]/a-viver-fora/page");

async function render(search: Record<string, string> = {}): Promise<string> {
  const tree = (await Page({ searchParams: Promise.resolve(search) })) as ReactElement;
  return renderToStaticMarkup(<NextIntlClientProvider locale="pt-PT" messages={pt}>{tree}</NextIntlClientProvider>);
}
const member: Account = { createdAt: new Date("2026-12-23T10:00:00Z"), planSource: null, role: "INDIVIDUAL", onboardedAt: null };

describe("/a-viver-fora", () => {
  it("mostra os preços lidos das mensagens da página de preços (4,99 €/mês, 39 €/ano)", async () => {
    const out = await render();
    expect(out).toContain(pt.pricing.plus.price);
    expect(out).toContain(pt.pricing.plus.priceYear);
    expect(pt.pricing.plus.price).toBe("4,99 €");
    expect(pt.pricing.plus.priceYear).toBe("39 €");
    expect(out).toContain('href="/precos"');
  });

  it("founders (planSource=founder) não veem preços, Plus nem ligação a /precos", async () => {
    session.user = { ...member, planSource: "founder" };
    const out = await render();
    expect(out).not.toMatch(/€|Plus|\/precos|Preços/);
    expect(out).toContain('href="/today"');
    expect(out).not.toContain("/register");
  });

  it("o CTA leva utm_source e utm_campaign=diaspora; sem fonte usa «pagina»; campanhas desconhecidas não passam", async () => {
    expect(await render({ utm_source: "lusojornal", utm_campaign: "diaspora" })).toContain(
      JSON.stringify({ pathname: "/register", query: { utm_source: "lusojornal", utm_campaign: "diaspora" } }).replace(/"/g, "&quot;"));
    expect(await render()).toContain("utm_source&quot;:&quot;pagina&quot;,&quot;utm_campaign&quot;:&quot;diaspora");
    const odd = await render({ utm_source: "x", utm_campaign: "<script>" });
    expect(odd).not.toContain("script");
    expect(odd).toContain("utm_campaign&quot;:&quot;diaspora");
  });

  it("diz o que não é, com as linhas de ajuda de cada país e a fonte", async () => {
    const out = await render();
    expect(out).toContain("Não é terapia, não é um psicólogo");
    expect(out).toContain("Bem-estar, não tratamento");
    for (const tel of ["tel:808242424", "tel:3114", "tel:143", "tel:116123", "tel:112", "tel:999"]) expect(out).toContain(tel);
    for (const host of ["sns24.gov.pt", "3114.fr", "143.ch", "112.public.lu", "nhs.uk", "samaritans.org"]) expect(out).toContain(host);
    expect(out).toContain("23/12/2026");
  });

  it("sem marca Gymboree, sem testemunhos e sem versão inglesa (redireciona para a portuguesa)", async () => {
    expect(await render()).not.toMatch(/gymboree|testemunho/i);
    current.locale = "en";
    await render();
    expect(redirected.to).toEqual({ href: "/a-viver-fora", locale: "pt-PT" });
  });

  it("metadados: título e descrição; canónico sempre; noindex fora do domínio canónico", async () => {
    const prev = process.env.NEXTAUTH_URL;
    process.env.NEXTAUTH_URL = "http://localhost:3109";
    const preview = await generateMetadata();
    expect(preview.robots).toEqual({ index: false, follow: false });
    expect(preview.alternates?.canonical).toBe("https://mindwink.cognixhub.com/a-viver-fora");
    process.env.NEXTAUTH_URL = "https://mindwink.cognixhub.com";
    expect((await generateMetadata()).robots).toBeUndefined();
    process.env.NEXTAUTH_URL = prev;
  });
});
