// Caminho de quem quer comprar: carregar em «Assinar» sem sessão leva a criar
// conta e devolve a pessoa às camadas (antes ia parar a /today e perdia-se).
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import {
  afterAuthPath,
  entryQuery,
  parseEntry,
  signedInPath,
} from "../src/lib/entry";

const captured = vi.hoisted(() => ({ nextPath: "" }));

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
  }: {
    href: string | { pathname: string; query?: Record<string, string> };
    children: ReactNode;
  }) => {
    const query = typeof href === "string" ? "" : new URLSearchParams(href.query).toString();
    const url = typeof href === "string" ? href : href.pathname + (query ? `?${query}` : "");
    return <a href={url}>{children}</a>;
  },
}));
vi.mock("@/components/AuthForm", () => ({
  AuthForm: ({ nextPath }: { nextPath: string }) => {
    captured.nextPath = nextPath;
    return null;
  },
}));
vi.mock("@/components/LocaleSwitcher", () => ({ LocaleSwitcher: () => null }));

const { AuthScreen } = await import("../src/components/AuthScreen");
const { PricingActions } = await import("../src/components/PricingActions");

async function screen(mode: "login" | "register", params: Record<string, string>) {
  const tree = (await AuthScreen({ mode, entry: parseEntry(params) })) as ReactElement;
  return renderToStaticMarkup(tree).replaceAll("&amp;", "&");
}

describe("comprar sem sessão", () => {
  it("«Assinar» leva a criar conta e guarda o regresso às camadas", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider locale="pt-PT" messages={pt}>
        <PricingActions plan="plus_month" locale="pt-PT" subscribeLabel="Assinar" requireLogin />
      </NextIntlClientProvider>,
    );
    expect(html).toContain('href="/register?next=%2Fprecos"');
    expect(html).toContain(">Assinar<");
  });

  it.each([
    ["pt-PT", "cria uma conta gratuita ou entra", "mensal ou anual"],
    ["en", "Create a free account or sign in", "monthly or yearly"],
  ])("explica o passo antes do pagamento apenas no Plus sem sessão (%s)", (locale, account, period) => {
    const render = (plan: "plus_month" | "body_report", requireLogin: boolean) =>
      renderToStaticMarkup(
        <PricingActions plan={plan} locale={locale} subscribeLabel="Plus" requireLogin={requireLogin} />,
      );
    const html = render("plus_month", true);
    expect(html).toContain(account);
    expect(html).toContain(period);
    expect(html).toContain('href="/register?next=%2Fprecos"');
    expect(render("plus_month", false)).not.toContain(account);
    expect(render("body_report", true)).not.toContain(account);
  });

  it("depois de criar conta ou de entrar, a pessoa volta a /precos", async () => {
    for (const mode of ["register", "login"] as const) {
      await screen(mode, { next: "/precos" });
      expect(captured.nextPath).toBe("/precos");
    }
  });

  it("o regresso sobrevive à troca entre «Criar conta» e «Entrar»", async () => {
    expect(await screen("register", { next: "/precos" })).toContain('href="/login?next=%2Fprecos"');
    expect(await screen("login", { next: "/precos" })).toContain('href="/register?next=%2Fprecos"');
  });

  it("o ecrã diz para onde a pessoa volta", async () => {
    expect(await screen("register", { next: "/precos" })).toContain(pt.auth.pricingSignUpSubtitle);
    expect(await screen("login", { next: "/precos" })).toContain(pt.auth.pricingSignInSubtitle);
    expect(en.auth.pricingSignUpSubtitle).not.toBe(pt.auth.pricingSignUpSubtitle);
  });

  it("quem já tem sessão vai direto às camadas", () => {
    expect(signedInPath(parseEntry({ next: "/precos" }))).toBe("/precos");
    expect(signedInPath(parseEntry({}))).toBe("/today");
    expect(signedInPath(parseEntry({ convite: "abcd-2345" }))).toBe("/convite/ABCD-2345");
  });

  it("só aceita o caminho fixo: nenhum redirecionamento aberto", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/precos/../today",
      "/precos?x=//evil.example",
      "/PRECOS",
      "/settings",
      "precos",
      ["/precos"],
      undefined,
    ]) {
      const e = parseEntry({ next: bad as never });
      expect(e.pricing).toBe(false);
      expect(afterAuthPath(e)).toBe("/today");
      expect(entryQuery(e)).toEqual({});
    }
  });

  it("convite e perfil de terapeuta continuam a ter prioridade", () => {
    const invite = parseEntry({ convite: "abcd-2345", next: "/precos" });
    expect(afterAuthPath(invite)).toBe("/convite/ABCD-2345");
    expect(entryQuery(invite)).toEqual({ convite: "ABCD-2345" });
    const therapist = parseEntry({ perfil: "terapeuta", next: "/precos" });
    expect(afterAuthPath(therapist)).toBe("/onboarding?perfil=terapeuta");
  });

  it("sem intenção de compra nada muda", async () => {
    await screen("register", {});
    expect(captured.nextPath).toBe("/today");
    expect(await screen("register", {})).toContain(pt.auth.signUpSubtitle);
    expect(await screen("login", {})).toContain('href="/register"');
  });
});
