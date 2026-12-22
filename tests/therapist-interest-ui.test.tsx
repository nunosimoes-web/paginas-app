// Formulário de acesso antecipado em /terapeutas: só visitantes sem sessão.
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";

const MESSAGES = { "pt-PT": pt, en } as const;
type Loc = keyof typeof MESSAGES;
const current = vi.hoisted(() => ({ locale: "pt-PT" as string }));
type Account = { createdAt: Date; planSource: string; role: string; onboardedAt: Date | null };
const session = vi.hoisted(() => ({ user: null as Account | null }));
beforeEach(() => { session.user = null; vi.stubEnv("TURNSTILE_SITEKEY", "site-key"); });
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => session.user }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: current.locale, messages: MESSAGES[current.locale as Loc], namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: unknown; children: ReactNode }) => <a href={typeof href === "string" ? href : JSON.stringify(href)}>{children}</a>,
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
const { default: Therapists } = await import("../src/app/[locale]/terapeutas/page");

async function render(locale: Loc, sp?: { utm_source?: string }): Promise<string> {
  current.locale = locale;
  const tree = (await Therapists({ searchParams: Promise.resolve(sp ?? {}) })) as ReactElement;
  return renderToStaticMarkup(<NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>{tree}</NextIntlClientProvider>);
}
const member = { createdAt: new Date("2026-12-10"), planSource: "free", role: "INDIVIDUAL", onboardedAt: new Date("2026-12-11") };

describe.each(["pt-PT", "en"] as const)("formulário de terapeutas (%s)", (locale) => {
  it("visitante sem sessão vê o formulário com consentimento e sem opt-in de marketing", async () => {
    const out = await render(locale, { utm_source: "guia-terapeuta" });
    for (const field of ['name="name"', 'name="profession"', 'name="orderNumber"', 'name="email"', 'name="practice"', 'name="consent"', 'name="website"']) {
      expect(out).toContain(field);
    }
    expect(out).toContain(locale === "en" ? "contact me by email about early access" : "contacte por email sobre o acesso antecipado");
    expect(out).toContain('name="src" value="guia-terapeuta"');
    const form = out.split('id="acesso-antecipado"')[1].split("</section>")[0];
    expect(form).not.toMatch(/newsletter|marketing|promo|subscri/i);
  });
  it("origem inválida não entra no formulário", async () => {
    expect(await render(locale, { utm_source: "<x>" })).toContain('name="src" value=""');
  });
  it.each([
    { ...member, planSource: "founder", role: "THERAPIST" },
    { ...member, createdAt: new Date("2026-11-01") },
    { ...member, createdAt: new Date(NaN) },
    member,
  ])("amigos, datas incertas e contas existentes não veem o formulário", async (account) => {
    session.user = account;
    const out = await render(locale);
    expect(out).not.toContain('name="consent"');
    expect(out).not.toContain("acesso-antecipado");
  });
});

it("os três guias novos para terapeutas ligam a /terapeutas com a origem combinada", async () => {
  const { psychologyGuides } = await import("../src/lib/psychology-guides");
  const slugs = ["consentimento-informado-psicologia", "contrato-terapeutico-psicologia", "relatorio-psicologico-quem-pode-receber"];
  for (const slug of slugs) expect(psychologyGuides.find(g => g.slug === slug)).toMatchObject({ therapistLink: true });
});
