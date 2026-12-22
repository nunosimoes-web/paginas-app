// @vitest-environment jsdom
// Quatro páginas para terapeutas (22/12/2026): nada para amigos (404), sem preços/Plus/€, formulário só por ligação.
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import Guide, { generateMetadata } from "@/app/[locale]/guias/[slug]/page";
import sitemap from "@/app/sitemap";
import { GET } from "@/app/llms.txt/route";
import { PriorityGuideLinks } from "@/components/PriorityGuideLinks";
import { CANONICAL_URL } from "@/lib/site";

const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getCurrentUser: current }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
const props = (slug: string, locale = "pt-PT") => ({ params: Promise.resolve({ slug, locale }) });

const SLUGS = ["software-para-psicologos", "tarefas-terapeuticas-entre-sessoes", "diario-emocional-com-clientes", "registo-de-humor-e-escalas-de-humor"];
const founder = { planSource: "founder", createdAt: new Date("2026-12-10") };
const oldAccount = { planSource: "free", createdAt: new Date("2026-11-01") };

it.each(SLUGS)("%s: 404 para amigos e contas anteriores, página e metadados", async slug => {
  for (const account of [founder, oldAccount, { planSource: "free", createdAt: new Date(NaN) }]) {
    current.mockResolvedValue(account);
    await expect(Guide(props(slug))).rejects.toThrow(/404/);
    await expect(generateMetadata(props(slug))).rejects.toThrow(/404/);
  }
  current.mockResolvedValue(null);
  await expect(Guide(props(slug, "en"))).rejects.toThrow(/404/);
});

it.each(SLUGS)("%s: sem €, Plus, preços, Gymboree nem promessas; sem popups", async slug => {
  current.mockResolvedValue(null);
  const { container } = render(await Guide(props(slug)));
  const text = container.textContent ?? "";
  expect(text).not.toMatch(/€|\bEUR\b|\bplus\b|gymboree|\bpre[çc]os?\b|\bgr[aá]tis\b|\bgratuit/i);
  expect(text).not.toMatch(/\b(cura|curar|garante|comprovad|testemunho)/i);
  expect(container.querySelector('a[href^="/precos"], a[href*="/register"], dialog, [role="dialog"], [aria-modal]')).toBeNull();
  expect(text).toMatch(/Última revisão: 22 de dezembro de 2026/);
  expect(text).toContain("Não é aconselhamento clínico nem jurídico");
  expect(text).toContain("Ainda não existe um passo próprio para autorizar o tratamento do diário e do humor");
});

it.each(SLUGS)("%s: JSON-LD igual ao texto visível, canonical, sitemap e llms.txt", async slug => {
  current.mockResolvedValue(null);
  const url = CANONICAL_URL + "/guias/" + slug;
  const { container } = render(await Guide(props(slug)));
  const title = container.querySelector("article h1")!.textContent;
  const answer = container.querySelector("article h1 + p")!.textContent;
  const graph = JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"];
  expect(graph[0]).toMatchObject({ "@type": "Article", headline: title, description: answer, url, inLanguage: "pt-PT", dateModified: "2026-12-22" });
  expect(graph[1].mainEntity).toEqual([{ "@type": "Question", name: title, acceptedAnswer: { "@type": "Answer", text: answer } }]);
  expect(title!.endsWith("?")).toBe(true);
  expect((await generateMetadata(props(slug))).alternates).toEqual({ canonical: url });
  expect(sitemap().filter(entry => entry.url === url)).toHaveLength(1);
  vi.stubEnv("NEXTAUTH_URL", CANONICAL_URL);
  expect(await GET().text()).toContain(`](${url}): ${answer}`);
});

it.each(SLUGS)("%s: termina com ligação ao formulário de /terapeutas e tem 3 fontes ou mais", async slug => {
  current.mockResolvedValue(null);
  const { container } = render(await Guide(props(slug)));
  const links = [...container.querySelectorAll("article a")];
  const last = links[links.length - 1];
  expect(last.getAttribute("href")).toBe("/terapeutas?utm_source=guia-terapeuta&utm_campaign=mindwink&utm_content=" + slug + "#acesso-antecipado");
  expect(links.length).toBeGreaterThanOrEqual(4);
  expect(container.querySelectorAll("article h2").length).toBeGreaterThanOrEqual(5);
});

it("/terapeutas e dois guias existentes ligam às novas páginas", () => {
  for (const page of ["terapeutas", "registos-clinicos-psicologia-online", "terapia-cognitivo-comportamental"]) {
    const { container, unmount } = render(<PriorityGuideLinks page={page} />);
    const hrefs = [...container.querySelectorAll("a")].map(a => a.getAttribute("href"));
    expect(hrefs.some(h => SLUGS.some(slug => h === "/guias/" + slug))).toBe(true);
    unmount();
  }
});
