// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import sitemap from "@/app/sitemap";
import EmotionDiaryCbt, { generateMetadata } from "@/app/[locale]/guias/diario-de-emocoes-tcc/page";
import { guideIndex } from "@/lib/guide-index";
import { CANONICAL_URL } from "@/lib/site";
import {
  emotionDiaryCbtDescription, emotionDiaryCbtPath, emotionDiaryCbtTitle,
} from "@/lib/emotion-diary-cbt";

const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getCurrentUser: current }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const props = (locale = "pt-PT") => ({ params: Promise.resolve({ locale }) });
const founder = { createdAt: new Date("2026-01-01"), planSource: "founder" };
const fresh = { createdAt: new Date("2027-01-02"), planSource: null };

it("renders the Portuguese page with a print control and one sign-up link", async () => {
  current.mockResolvedValue(null);
  const print = vi.fn();
  vi.stubGlobal("print", print);
  const { container } = render(await EmotionDiaryCbt(props()));
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Diário de emoções na TCC");
  const button = screen.getByRole("button", { name: "Imprimir ficha" });
  fireEvent.click(button);
  expect(print).toHaveBeenCalledTimes(1);
  const signup = [...container.querySelectorAll("a")].filter(a => a.getAttribute("href")?.startsWith("/register"));
  expect(signup).toHaveLength(1);
  const url = new URL(signup[0].getAttribute("href")!, CANONICAL_URL);
  expect(url.pathname).toBe("/register");
  expect(url.searchParams.get("utm_content")).toBe("diario-de-emocoes-tcc");
  expect(container.querySelectorAll("section li")).toHaveLength(4);
  expect(container.textContent).toMatch(/não substitui acompanhamento profissional/);
  expect(container.querySelector("script[type='application/ld+json']")).not.toBeNull();
});

it("hides the guide heading in print and keeps the worksheet heading", async () => {
  current.mockResolvedValue(null);
  render(await EmotionDiaryCbt(props()));
  const guide = screen.getByRole("heading", { level: 1 });
  const worksheet = screen.getByRole("heading", { name: "Ficha para imprimir" });
  expect(guide.classList.contains("print:hidden")).toBe(true);
  expect(worksheet.closest(".print\\:hidden")).toBeNull();
});

it("shows no price, Plus, founder or banned brand", async () => {
  current.mockResolvedValue(null);
  const { container } = render(await EmotionDiaryCbt(props()));
  const text = container.textContent + emotionDiaryCbtTitle + emotionDiaryCbtDescription;
  expect(text).not.toMatch(/€|\bEUR\b|\bPlus\b|4,99|preço|pre[cç]os|fundador|founder|amigo|Gymboree|\/precos/i);
  expect(container.innerHTML).not.toMatch(/\/precos|Gymboree/i);
});

it("is indexable, canonical to itself, with title and description within limits", async () => {
  current.mockResolvedValue(null);
  vi.stubEnv("NEXTAUTH_URL", CANONICAL_URL);
  const meta = await generateMetadata(props());
  expect(meta.robots).toBeUndefined();
  expect(meta.alternates?.canonical).toBe(CANONICAL_URL + emotionDiaryCbtPath);
  expect(meta.alternates).not.toHaveProperty("languages");
  expect(emotionDiaryCbtTitle.length).toBeLessThanOrEqual(60);
  expect(emotionDiaryCbtDescription.length).toBeLessThanOrEqual(155);
  expect(meta.description).toBe(emotionDiaryCbtDescription);
});

it("is noindex outside the canonical deployment", async () => {
  current.mockResolvedValue(null);
  vi.stubEnv("NEXTAUTH_URL", "https://preview.example.com");
  expect((await generateMetadata(props())).robots).toEqual({ index: false, follow: false });
});

it("is listed in the sitemap and the guide index exactly once, Portuguese only", () => {
  const url = CANONICAL_URL + emotionDiaryCbtPath;
  expect(sitemap().filter(entry => entry.url === url)).toHaveLength(1);
  expect(guideIndex.filter(entry => entry.url === url)).toHaveLength(1);
  expect(sitemap().find(entry => entry.url === url)?.alternates).toBeUndefined();
});

it("does not exist in English and stays invisible to existing (founder) accounts", async () => {
  current.mockResolvedValue(null);
  await expect(EmotionDiaryCbt(props("en"))).rejects.toThrow();
  current.mockResolvedValue(founder);
  await expect(EmotionDiaryCbt(props())).rejects.toThrow();
  await expect(generateMetadata(props())).rejects.toThrow();
  current.mockResolvedValue(fresh);
  await expect(EmotionDiaryCbt(props())).resolves.toBeTruthy();
});
