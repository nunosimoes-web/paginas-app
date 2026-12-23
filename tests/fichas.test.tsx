// @vitest-environment jsdom
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import Guide from "@/app/[locale]/guias/[slug]/page";
import { fichas, fichaEvent, fichaSignupHref } from "@/lib/fichas";
import { psychologyGuides } from "@/lib/psychology-guides";
import { notice } from "../scripts/fichas/build.mjs";

const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getCurrentUser: current }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const props = (slug: string) => ({ params: Promise.resolve({ slug, locale: "pt-PT" }) });
const everyText = JSON.stringify(fichas) + JSON.stringify(notice);

it("has 3 to 5 worksheets, each tied to an existing guide, with a real A4 PDF", () => {
  expect(fichas.length).toBeGreaterThanOrEqual(3);
  expect(fichas.length).toBeLessThanOrEqual(5);
  for (const f of fichas) {
    expect(psychologyGuides.some(g => g.slug === f.guide)).toBe(true);
    const path = join(process.cwd(), "public/fichas", f.file);
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeGreaterThan(5000);
    expect(statSync(path).size).toBeLessThan(400_000);
    const pdf = readFileSync(path).toString("latin1");
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect(pdf).toMatch(/\/StructTreeRoot/);        // tagged
    expect(pdf).toMatch(/\/Marked true/);
    expect(pdf).toMatch(/\/Lang\s*\(pt-PT\)/);       // document language
    // A clipped final page loses its linked footer even when the file is tagged.
    expect(pdf.split("https://mindwink.cognixhub.com/guias/" + f.guide).length - 1).toBe(f.pages.length);
    expect(f.sources.length).toBeGreaterThan(0);
  }
  expect(new Set(fichas.map(f => f.guide)).size).toBe(fichas.length);
});

it("mentions no price, Plus, founders or banned brand", () => {
  expect(everyText).not.toMatch(/€|\bEUR\b|\bPlus\b|4,99|39 ?€|preço|pre[cç]os|grátis|gratuit|fundador|founder|Gymboree|desconto|cupão/i);
});

it("uses Portuguese from Portugal and no clinical claims", () => {
  expect(everyText).not.toMatch(/\b(você|vocês|celular|tela|usuário|café da manhã)\b/i);
  expect(everyText).not.toMatch(/diagn[óo]stic(a|o) (de|da|do)|trata(r|mento de) (a |o )?(depress|ansiedade)|cura\b|garant/i);
  expect(notice.paragraphs.join(" ")).toMatch(/Não serve para diagnosticar/);
  expect(notice.paragraphs.join(" ")).toMatch(/808 24 24 24/);
});

it.each(fichas)("$slug: guide shows the download button, the soft sign-up line and counts only the slug", async f => {
  current.mockResolvedValue(null);
  const post = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", post);
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com", search: "" });
  const { container } = render(await Guide(props(f.guide)));
  const button = screen.getByRole("link", { name: /Descarregar a ficha \(PDF\)/ });
  expect(button.getAttribute("href")).toBe("/fichas/" + f.file);
  expect(button.hasAttribute("download")).toBe(true);
  const signup = [...container.querySelectorAll("section a")].find(a => a.textContent === "criar conta")!;
  const url = new URL(signup.getAttribute("href")!, "https://mindwink.cognixhub.com");
  expect(url.pathname).toBe("/register");
  expect(Object.fromEntries(url.searchParams)).toEqual({ utm_source: "guia", utm_medium: "ficha", utm_content: f.slug });
  expect(fichaSignupHref(f)).toBe("/register?utm_source=guia&utm_medium=ficha&utm_content=" + f.slug);
  expect(container.querySelector("section[aria-labelledby=ficha-titulo]")?.textContent).not.toMatch(/€|Plus|preço|fundador/i);
  fireEvent.click(button);
  expect(post).toHaveBeenCalledTimes(1);
  const [endpoint, options] = post.mock.calls[0];
  expect(endpoint).toBe("https://metrics.cognixhub.com/v1/count");
  expect(JSON.parse(options.body)).toEqual({ project: "mindwink", event: fichaEvent(f) });
  expect(options).toMatchObject({ credentials: "omit", referrerPolicy: "no-referrer" });
});

it("respects the existing statistics opt-out", async () => {
  current.mockResolvedValue(null);
  const post = vi.fn();
  vi.stubGlobal("fetch", post);
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com", search: "" });
  localStorage.setItem("cognixhub.mindwink.statistics-disabled", "1");
  render(await Guide(props(fichas[0].guide)));
  fireEvent.click(screen.getByRole("link", { name: /Descarregar a ficha/ }));
  expect(post).not.toHaveBeenCalled();
  localStorage.clear();
});

it("keeps guides without a worksheet unchanged", async () => {
  current.mockResolvedValue(null);
  const other = psychologyGuides.find(g => !fichas.some(f => f.guide === g.slug))!;
  const { container } = render(await Guide(props(other.slug)));
  expect(container.querySelector("#ficha-titulo")).toBeNull();
  expect(screen.queryByText(/Descarregar a ficha/)).toBeNull();
});

it("the Worker accepts exactly the worksheet events", () => {
  const worker = readFileSync(join(process.cwd(), "ops/public-metrics/worker.js"), "utf8");
  for (const f of fichas) expect(worker).toContain(`'${fichaEvent(f)}'`);
});
