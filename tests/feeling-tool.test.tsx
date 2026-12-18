// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import Tool, { generateMetadata } from "@/app/[locale]/ferramentas/da-nome-ao-que-sentes/page";
import { quadrants } from "@/app/[locale]/ferramentas/da-nome-ao-que-sentes/words";
import { cardLines, shareCard } from "@/app/[locale]/ferramentas/da-nome-ao-que-sentes/card";
import { toolUrls } from "@/lib/feeling-tool";
import { CANONICAL_URL } from "@/lib/site";
import sitemap from "@/app/sitemap";

const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getCurrentUser: current }));
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

for (const locale of ["pt-PT", "en"] as const) {
  const props = { params: Promise.resolve({ locale }) };
  it(`has four distinct quadrants and 24 × 3 private reflections in ${locale}`, () => {
    const groups = quadrants(locale);
    expect(groups.map(g => [g.energy, g.pleasant, g.words.length])).toEqual([
      ["high", true, 6], ["high", false, 6], ["low", true, 6], ["low", false, 6],
    ]);
    expect(groups.map(g => g.words[0][0])).toEqual(locale === "en"
      ? ["Joy", "Anger", "Calm", "Sadness"] : ["Alegria", "Raiva", "Calma", "Tristeza"]);
    const words = groups.flatMap(g => g.words);
    expect(new Set(words.map(w => w[0])).size).toBe(24);
    const lines = words.flatMap(w => w.slice(1));
    expect(lines.every(s => s.trim() && s.length < 110)).toBe(true);
    expect(new Set(lines).size).toBe(72);
    expect((cardLines[locale].join(" ") + " Mindwink").split(/\s+/).length).toBeLessThanOrEqual(14);
  });

  it(`only exposes the ${locale} page and metadata to eligible visitors`, async () => {
    current.mockResolvedValue({ planSource: "founder", createdAt: new Date() });
    await expect(Tool(props)).rejects.toThrow(/404/);
    await expect(generateMetadata(props)).rejects.toThrow(/404/);
    current.mockResolvedValue(null);
    vi.stubEnv("NEXTAUTH_URL", "http://localhost:3000");
    const meta = await generateMetadata(props);
    expect(meta.robots.index).toBe(false);
    expect(meta.title.absolute.length).toBeLessThanOrEqual(60);
    expect(meta.description.length).toBeLessThanOrEqual(155);
    expect(meta.alternates).toEqual({ canonical: toolUrls[locale], languages: toolUrls });
    expect(sitemap()).toContainEqual({ url: toolUrls[locale], alternates: { languages: toolUrls } });
    vi.stubEnv("NEXTAUTH_URL", CANONICAL_URL);
    expect((await generateMetadata(props)).robots.index).toBe(true);
  });

  it(`keeps ${locale} answers private across steps, sharing and restart`, async () => {
    current.mockResolvedValue(null);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const post = vi.fn().mockResolvedValue({});
    vi.stubGlobal("fetch", post);
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const view = render(await Tool(props));
    const word = quadrants(locale)[1].words[2];
    fireEvent.click(view.getByText(word[0]));
    expect(document.activeElement?.textContent).toContain(word[0]);
    fireEvent.click(view.getByRole("button", { name: /^3 ·/ }));
    expect(view.getByText(word[3])).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: /^(Partilhar|Share)$/ }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(3));
    expect(writeText).toHaveBeenCalledWith(toolUrls[locale] + "?utm_source=ferramenta-1&utm_medium=share&utm_campaign=microtools");
    const cta = view.getByText(/Receber uma peça por dia|Get a daily piece/);
    expect(cta.getAttribute("href")).toBe((locale === "en" ? "/en" : "") + "/register?utm_source=ferramenta-1");
    cta.addEventListener("click", e => e.preventDefault());
    fireEvent.click(cta);
    fireEvent.click(view.getByText(/Recomeçar|Start over/));
    expect(view.queryByText(word[3])).toBeNull();
    fireEvent.click(view.getByText(word[0]));
    expect(post.mock.calls.map(([, opts]) => opts.headers["X-Tool-Event"])).toEqual([
      "tool_start", "tool_complete", "tool_share", "tool_cta", "tool_start",
    ]);
    for (const [url, opts] of post.mock.calls) {
      expect(url).toBe("/api/track/tool");
      expect(opts.credentials).toBe("omit");
      expect(opts.body).toBeUndefined();
      expect(Object.keys(opts.headers)).toEqual(["X-Tool-Event"]);
    }
  });
}

it("shares the file when possible, respects cancellation and offers manual copy on failure", async () => {
  const file = new File([], "mindwink.png");
  const url = toolUrls.en;
  const share = vi.fn().mockResolvedValueOnce(undefined)
    .mockRejectedValueOnce(new DOMException("cancel", "AbortError")).mockRejectedValueOnce(new Error());
  const writeText = vi.fn().mockRejectedValue(new Error());
  vi.stubGlobal("navigator", { share, canShare: () => true, clipboard: { writeText } });
  expect(await shareCard(url, file)).toBe("shared");
  expect(share).toHaveBeenCalledWith({ url, files: [file] });
  expect(await shareCard(url, file)).toBe("cancelled");
  expect(writeText).not.toHaveBeenCalled();
  expect(await shareCard(url, null)).toBe("manual");
  expect(writeText).toHaveBeenCalledWith(url);
});
