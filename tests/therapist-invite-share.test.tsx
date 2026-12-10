// O terapeuta consegue voltar a copiar o link de um convite pendente e tem uma
// mensagem pronta a enviar. Os amigos (contas que já existiam) veem a lista
// como sempre foi; e quem está no gratuito passa a ter «Percursos» no menu.
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { invitePath } from "../src/components/InviteShare";
import sitemap from "../src/app/sitemap";

const state = vi.hoisted(() => ({ user: null as unknown, links: [] as unknown[] }));

vi.mock("next-intl/server", () => ({
  getLocale: async () => "pt-PT",
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)}>{children}</a>
  ),
  redirect: ({ href }: { href: unknown }) => {
    throw new Error(`redirect ${JSON.stringify(href)}`);
  },
  usePathname: () => "/today",
  useRouter: () => ({ refresh() {}, replace() {} }),
}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => state.user,
  requireOnboardedUser: async () => state.user,
}));
vi.mock("@/app/[locale]/(app)/therapist/actions", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: { clientLink: { findMany: async () => state.links } },
}));

const { default: Therapist } = await import("../src/app/[locale]/(app)/therapist/page");
const { default: Layout } = await import("../src/app/[locale]/(app)/layout");

const props = { params: Promise.resolve({ locale: "pt-PT" }), searchParams: Promise.resolve({}) };
type Page = (p: never) => Promise<ReactElement>;
async function html(page: Page, user: unknown): Promise<string> {
  state.user = user;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="pt-PT" messages={pt}>
      {await page(props as never)}
    </NextIntlClientProvider>,
  );
}

const base = {
  id: "t1",
  email: "terapeuta@example.invalid",
  displayName: "Terapeuta",
  role: "THERAPIST",
  onboardedAt: new Date("2026-12-05"),
  plan: "FREE",
};
const NEW = { ...base, createdAt: new Date("2026-12-05"), planSource: null };
const FOUNDERS = [
  { ...base, createdAt: new Date("2026-06-13"), planSource: null },
  { ...base, createdAt: new Date("2026-12-05"), planSource: "founder" },
];
const PENDING = [
  { id: "l1", status: "pending", inviteCode: "ABCD-2345", createdAt: new Date("2026-12-06"), client: null },
];

describe("convites pendentes", () => {
  it("conta nova: cada convite pendente tem link e mensagem para copiar", async () => {
    state.links = PENDING;
    const out = await html(Therapist as Page, NEW);
    expect(out).toContain("ABCD-2345");
    expect(out).toContain(pt.therapist.copyLink);
    expect(out).toContain(pt.therapist.copyMessage);
    expect(out).toContain(pt.therapist.pendingHelp);
  });

  it.each(FOUNDERS)("amigo: a lista de pendentes fica como era", async (founder) => {
    state.links = PENDING;
    const out = await html(Therapist as Page, founder);
    expect(out).toContain("ABCD-2345");
    expect(out).not.toContain(pt.therapist.copyLink);
    expect(out).not.toContain(pt.therapist.copyMessage);
    expect(out).not.toContain(pt.therapist.pendingHelp);
  });

  it("o link do convite respeita o idioma", () => {
    expect(invitePath("ABCD-2345", "pt-PT")).toBe("/convite/ABCD-2345");
    expect(invitePath("ABCD-2345", "en")).toBe("/en/convite/ABCD-2345");
  });

  it.each([
    ["pt-PT", pt],
    ["en", en],
  ])("%s: a mensagem leva o link e diz o que o terapeuta não vê, sem preços", (_l, m) => {
    const text = m.therapist.inviteMessage;
    expect(text).toContain("{link}");
    expect(text).toMatch(/diário|journal/);
    expect(text).toMatch(/facultativo|optional/);
    expect(text).not.toMatch(/€|\bPlus\b|Gymboree/i);
    expect(text.length).toBeLessThan(500);
  });
});

describe("menu da app", () => {
  it("conta nova no gratuito vê «Percursos» (página que explica o Plus), não «Semana»", async () => {
    state.links = [];
    const nav = await html(Layout as unknown as Page, { ...NEW, role: "INDIVIDUAL" });
    expect(nav).toContain('href="/percursos"');
    expect(nav).not.toContain('href="/semana"');
    expect(nav).not.toMatch(/€|\/precos/);
  });

  it.each(FOUNDERS)("amigo: continua sem «Percursos» nem «Semana»", async (founder) => {
    const nav = await html(Layout as unknown as Page, founder);
    expect(nav).not.toContain('href="/percursos"');
    expect(nav).not.toContain('href="/semana"');
  });
});

describe("sitemap", () => {
  it("inclui as páginas públicas de preços e do corpo", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain("https://mindwink.cognixhub.com/precos");
    expect(urls).toContain("https://mindwink.cognixhub.com/corpo");
  });
});
