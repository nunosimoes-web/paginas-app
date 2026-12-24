// @vitest-environment jsdom
// 1661: o botão «Criar conta de terapeuta» de /terapeutas leva a utm da ficha até ao registo.
import type { ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RegisterLink } from "../src/app/[locale]/terapeutas/register-link";
import { forwardedQuery } from "../src/lib/attribution";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, href }: { children: React.ReactNode; href: { pathname: string; query?: Record<string, string> } } & Omit<ComponentProps<"a">, "href">) =>
    <a href={`${href.pathname}?${new URLSearchParams(href.query)}`}>{children}</a>,
}));
vi.mock("@/components/PublicCount", () => ({ countPublic: () => {} }));
afterEach(() => cleanup());

const href = () => new URL(screen.getByRole<HTMLAnchorElement>("link").getAttribute("href")!, "https://x.test");
const query = () => Object.fromEntries(href().searchParams);
const ficha = { utm_source: "ficha", utm_medium: "partilha", utm_campaign: "terapeutas-ficha" };

it("visita com a utm da ficha: o botão reencaminha-a para /register (mantém perfil=terapeuta)", () => {
  render(<RegisterLink label="Criar conta" acquisition forwarded={forwardedQuery(ficha)} />);
  expect(href().pathname).toBe("/register");
  expect(query()).toEqual({ perfil: "terapeuta", ...ficha });
});

it("sem campanha da lista (ou campanha desconhecida) o botão fica como estava", () => {
  render(<RegisterLink label="Criar conta" acquisition forwarded={forwardedQuery({ utm_source: "x", utm_campaign: "capterra" })} />);
  expect(query()).toEqual({ perfil: "terapeuta", utm_source: "terapeutas", utm_medium: "internal", utm_campaign: "therapist_acquisition" });
  cleanup();
  render(<RegisterLink label="Criar conta" acquisition />);
  expect(query()).toEqual({ perfil: "terapeuta", utm_source: "terapeutas", utm_medium: "internal", utm_campaign: "therapist_acquisition" });
  cleanup();
  render(<RegisterLink label="Criar conta" />);
  expect(query()).toEqual({ perfil: "terapeuta" });
});

it("também reencaminha na versão sem acquisition (EN)", () => {
  render(<RegisterLink label="Create account" forwarded={forwardedQuery(ficha)} />);
  expect(query()).toEqual({ perfil: "terapeuta", ...ficha });
});
