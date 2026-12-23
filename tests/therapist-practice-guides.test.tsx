// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import Guide, { generateMetadata } from "@/app/[locale]/guias/[slug]/page";
import sitemap from "@/app/sitemap";
import { CANONICAL_URL } from "@/lib/site";
import { therapistPracticeGuides } from "@/lib/therapist-practice-guides";

const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getCurrentUser: current }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const props = (slug: string, locale = "pt-PT") => ({ params: Promise.resolve({ slug, locale }) });

it.each(therapistPracticeGuides)("$slug answers the title question and links to the therapist entry", async guide => {
  current.mockResolvedValue(null);
  const { container, getByRole } = render(await Guide(props(guide.slug)));
  expect(getByRole("heading", { level: 1 }).textContent).toBe(guide.title);
  expect(guide.title.endsWith("?")).toBe(true);
  expect(container.querySelector("article h1 + p")?.textContent).toBe(guide.answer);
  expect(getByRole("link", { name: "Criar conta de terapeuta" }).getAttribute("href")).toBe("/register?perfil=terapeuta");
  for (const { href, label } of guide.sources) {
    expect(getByRole("link", { name: label }).getAttribute("href")).toBe(href);
  }
  expect(container.querySelector("form")).toBeNull();
  expect(container.textContent).not.toMatch(/€|\bPlus\b|Gymboree|\bpreços?\b/i);
  const url = CANONICAL_URL + "/guias/" + guide.slug;
  expect(sitemap().filter(entry => entry.url === url)).toHaveLength(1);
  vi.stubEnv("NEXTAUTH_URL", "http://127.0.0.1:3109");
  expect(await generateMetadata(props(guide.slug))).toMatchObject({
    title: { absolute: guide.title },
    description: guide.answer,
    alternates: { canonical: url },
    robots: { index: false, follow: false },
  });
  vi.stubEnv("NEXTAUTH_URL", CANONICAL_URL);
  expect(await generateMetadata(props(guide.slug))).not.toHaveProperty("robots");
});

it.each(therapistPracticeGuides)("$slug excludes founders, legacy accounts and unsupported locales", async ({ slug }) => {
  for (const account of [
    { planSource: "founder", createdAt: new Date("2026-12-23") },
    { planSource: "free", createdAt: new Date("2026-11-01") },
  ]) {
    current.mockResolvedValue(account);
    await expect(Guide(props(slug))).rejects.toThrow(/404/);
    await expect(generateMetadata(props(slug))).rejects.toThrow(/404/);
  }
  current.mockResolvedValue(null);
  await expect(Guide(props(slug, "en"))).rejects.toThrow(/404/);
});
