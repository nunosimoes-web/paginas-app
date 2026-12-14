// Cabeçalho público (/precos, /corpo, /terms, …): com sessão mostra «Hoje» e
// «Sair»; sem sessão mostra «Entrar». Antes mostrava sempre «Entrar».
// A conta founder (amigos) continua sem a entrada de preços.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";

const state = vi.hoisted(() => ({ user: null as unknown }));

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({
      locale: "pt-PT",
      messages: pt,
      namespace: namespace as never,
    }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  usePathname: () => "/precos",
  useRouter: () => ({ replace() {} }),
}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => state.user,
}));

const { PublicHeader } = await import("../src/components/PublicHeader");

async function html(user: unknown): Promise<string> {
  state.user = user;
  const tree = await PublicHeader();
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="pt-PT" messages={pt}>
      {tree}
    </NextIntlClientProvider>,
  );
}

const base = {
  id: "u1",
  email: "pessoa@example.com",
  createdAt: new Date("2026-12-01"),
  plan: "FREE",
};

describe("PublicHeader: Entrar / Sair", () => {
  it("sem sessão: mostra «Entrar» e não «Sair»", async () => {
    const out = await html(null);
    expect(out).toContain('href="/login"');
    expect(out).toContain(">Entrar<");
    expect(out).not.toContain(">Sair<");
    expect(out).toContain('href="/precos"');
  });

  it("com sessão: mostra «Sair» e «Hoje», não «Entrar»", async () => {
    const out = await html(base);
    expect(out).toContain(">Sair<");
    expect(out).toContain('href="/today"');
    expect(out).not.toContain('href="/login"');
    expect(out).not.toContain(">Entrar<");
    expect(out).toContain('href="/precos"');
  });

  it("founder com sessão: mostra «Sair» e continua sem preços", async () => {
    const out = await html({ ...base, planSource: "founder" });
    expect(out).toContain(">Sair<");
    expect(out).not.toContain('href="/precos"');
  });
});

it.each([null, base, { ...base, planSource: "founder" }])(
  "permite mudar de linha sem esconder os controlos em ecrãs estreitos (%#)",
  async (user) => {
    const out = await html(user);
    expect(out).toMatch(/<header[^>]*><div class="[^"]*\bflex-wrap\b/);
    expect(out).toContain('href="/corpo"');
    expect(out).toContain("English");
    expect(out).toContain(user ? ">Sair<" : ">Entrar<");
  },
);
