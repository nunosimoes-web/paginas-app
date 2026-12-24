// Kit «30 metáforas terapêuticas»: seleção, textos iguais aos de content_365.json,
// sem linguagem clínica, 3–4 por tema, e página noindex em prévia, 404 para amigos.
import { readFileSync } from "node:fs";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import { KIT_FOLLOW_UP, KIT_ITEMS, KIT_PDF_PATH, KIT_THEMES } from "../src/lib/metaforas-kit";

const content = JSON.parse(readFileSync(new URL("../data/content_365.json", import.meta.url), "utf-8")) as {
  pieces: Array<{ id: string; theme: string; body: Record<string, string> }>;
};
const CLINICAL = /diagn[óo]s|sintom|perturba[çc]|depress|trauma|ptsd|patolog|doen[çc]a|transtorn|tratament|terapi|medica[çc]|psicos|psiqui|cl[íi]nic|sistema nervoso|c[ée]rebro|disfun|tdah|burnout|crise|vagal/i;

describe("seleção do kit", () => {
  it("tem 30 peças únicas, 9 temas e 3–4 por tema", () => {
    expect(KIT_ITEMS).toHaveLength(30);
    expect(new Set(KIT_ITEMS.map((i) => i.id)).size).toBe(30);
    expect(KIT_THEMES).toHaveLength(9);
    for (const t of KIT_THEMES) {
      expect(t.items.length).toBeGreaterThanOrEqual(3);
      expect(t.items.length).toBeLessThanOrEqual(4);
    }
  });
  it.each(KIT_ITEMS)("$id: texto igual à fonte, tema certo, sem linguagem clínica, uma pergunta", (i) => {
    const p = content.pieces.find((x) => x.id === i.id);
    expect(p?.theme).toBe(i.theme);
    expect(i.body).toBe(p?.body["pt-PT"]);
    expect(i.body + " " + i.question).not.toMatch(CLINICAL);
    expect(i.question.match(/\?/g)).toHaveLength(1);
  });
});

const current = vi.hoisted(() => ({ user: null as null | { createdAt: Date; planSource: string } }));
beforeEach(() => { current.user = null; delete process.env.NEXTAUTH_URL; });
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => current.user }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "pt-PT",
  getTranslations: async (namespace: string) => createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: unknown; children: ReactNode; className?: string }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} className={className}>{children}</a>
  ),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); } }));

const mod = await import("../src/app/[locale]/terapeutas/metaforas/page");
const props = (locale: string) => ({ params: Promise.resolve({ locale }) });
async function html() {
  const tree = (await mod.default(props("pt-PT"))) as ReactElement;
  return renderToStaticMarkup(<NextIntlClientProvider locale="pt-PT" messages={pt}>{tree}</NextIntlClientProvider>);
}

describe("/terapeutas/metaforas", () => {
  it("diz que as peças não foram revistas, tem PDF sem registo e ligação com UTM", async () => {
    const out = await html();
    expect(out).toContain("ainda não revistas clinicamente");
    expect(out).toContain("Bem-estar, não tratamento");
    expect(out).toContain(`href="${KIT_PDF_PATH}"`);
    expect(out).toContain("utm_source");
    expect(out).toContain('&quot;utm_source&quot;:&quot;kit&quot;');
    expect(out).toContain('&quot;utm_content&quot;:&quot;metaforas&quot;');
    expect(out).toContain(KIT_FOLLOW_UP);
    expect(out).not.toMatch(/€|Plus|4,99|Gymboree|checkout|Assinar/i);
  });
  it("é noindex fora da produção e indexável na produção", async () => {
    expect(await mod.generateMetadata(props("pt-PT"))).toMatchObject({ robots: { index: false, follow: false } });
    process.env.NEXTAUTH_URL = "https://mindwink.cognixhub.com";
    expect((await mod.generateMetadata(props("pt-PT"))).robots).toBeUndefined();
  });
  it("devolve 404 em inglês e aos amigos (founders)", async () => {
    await expect(mod.default(props("en"))).rejects.toThrow("NEXT_NOT_FOUND");
    current.user = { createdAt: new Date("2026-12-10"), planSource: "founder" };
    await expect(mod.default(props("pt-PT"))).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(mod.generateMetadata(props("pt-PT"))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("PDF do kit", () => {
  it("existe em public/, é um PDF e vem de um endereço sem pontos finais de rota", () => {
    const pdf = readFileSync(new URL("../public" + KIT_PDF_PATH, import.meta.url));
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(50_000);
  });
});
