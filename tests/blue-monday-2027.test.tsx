// «Blue Monday» (brief 1766): página pública de aquisição, em rascunho.
// Provas: sem preço nem email nem formulário; amigos (founder) nunca a veem;
// sem ligação em menus ou cabeçalhos; indexável e no sitemap desde o job 2360; UTM; exercício = peça existente.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { CAMPAIGN, CAMPAIGN_PATH, COPY, EXERCISE_PIECE_ID, campaignView, registerHref } from "../src/lib/blue-monday-2027";

const current = vi.hoisted(() => ({ locale: "pt-PT" as string }));
type Account = { id: string; createdAt: Date; planSource: string | null };
const session = vi.hoisted(() => ({ user: null as Account | null }));
beforeEach(() => { session.user = null; current.locale = "pt-PT"; });

vi.mock("@/lib/session", () => ({ getCurrentUser: async () => session.user }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: unknown; children: ReactNode; className?: string }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} className={className}>{children}</a>
  ),
  redirect: ({ href }: { href: string }) => { throw new Error("REDIRECT:" + href); },
}));

const { default: Page, generateMetadata } = await import("../src/app/[locale]/blue-monday-2027/page");

const founder: Account = { id: "f1", createdAt: new Date("2026-10-01"), planSource: "founder" };
const founderNoColumn: Account = { id: "f2", createdAt: new Date("2026-10-01"), planSource: null };
const fresh: Account = { id: "n1", createdAt: new Date("2026-12-24"), planSource: null };

async function render(locale = "pt-PT"): Promise<string> {
  current.locale = locale;
  const tree = (await Page()) as ReactElement;
  const messages = locale === "en" ? en : pt;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messages}>{tree}</NextIntlClientProvider>,
  );
}

describe("página sem preço, sem email e sem formulário", () => {
  it("PT: explica o mito, mostra o exercício e liga ao registo gratuito com UTM", async () => {
    const out = await render();
    expect(out).toContain("Blue Monday: o dia mais triste do ano?");
    expect(out).toContain(COPY["pt-PT"].exerciseText);
    const href = out.match(/href="(\/register\?[^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
    expect(href).toBeTruthy();
    const q = new URL(href!, "https://x.test").searchParams;
    expect(q.get("utm_campaign")).toBe("blue-monday-2027");
    expect(q.get("utm_source")).toBe("pagina-blue-monday");
    expect(q.get("utm_medium")).toBe("organico");
    expect(q.get("utm_content")).toBe("exercicio-1-minuto");
    expect(CAMPAIGN).toBe("blue-monday-2027");
    expect(registerHref()).toContain("utm_campaign=blue-monday-2027");
  });

  it("EN: mesma estrutura, mesma campanha, texto inglês do exercício", async () => {
    const out = (await render("en")).replaceAll("&#x27;", "'");
    expect(out).toContain("Blue Monday: the saddest day of the year?");
    expect(out).toContain(COPY.en.exerciseText);
    expect(out).toContain("utm_campaign=blue-monday-2027");
    expect(out).toContain("tel:808242424");
  });

  it.each(["pt-PT", "en"])("(%s) sem preço, upsell, campo de email, formulário ou ligação a /precos", async (loc) => {
    const out = await render(loc);
    expect(out).not.toMatch(/€|\$|£|\/precos|\/pricing|\bPlus\b|Terapeuta Pro|Assinar|subscri|checkout|stripe|desconto|discount|promo/i);
    expect(out).not.toMatch(/<form|<input|<textarea|type="email"|newsletter|mailto:/i);
    expect(out).not.toMatch(/Gymboree/i);
  });

  it.each(["pt-PT", "en"])("(%s) não promete tratar, curar nem diagnosticar", async (loc) => {
    const out = await render(loc);
    expect(out).not.toMatch(/depress|diagn[oó]stic|diagnos|\bcura\b|\bcure\b|tratamento|treatment|terapia|therapy|ansiedade|anxiety|\d+ ?%/i);
  });

  it("mostra os contactos de crise oficiais", async () => {
    const out = await render();
    expect(out).toContain("tel:808242424");
    expect(out).toContain("tel:112");
  });

  it("as duas fontes citadas têm data e ligação segura", async () => {
    const out = await render();
    expect(out).toContain("https://observador.pt/2018/01/15/");
    expect(out).toContain("(15/01/2018)");
    expect(out).toContain("https://pplware.sapo.pt/internet/afinal-a-blue-monday-nao-e-o-dia-mais-triste-do-ano/");
    expect(out).toContain("(19/01/2026)");
    expect(out).toContain('rel="noopener noreferrer"');
  });

  it("é indexável em PT e EN (publicada, job 2360)", async () => {
    current.locale = "pt-PT";
    expect((await generateMetadata()).title).toBe("Blue Monday: o dia mais triste do ano?"); // o layout acrescenta «· Mindwink»
    expect((await generateMetadata()).robots).toBeUndefined();
    current.locale = "en";
    expect((await generateMetadata()).robots).toBeUndefined();
  });
});

describe("amigos (founder) nunca a veem", () => {
  it("campaignView: visitante vê, conta nova vê, founder e dúvida são reencaminhados", () => {
    expect(campaignView(null)).toBe("visitor");
    expect(campaignView(fresh)).toBe("member");
    expect(campaignView(founder)).toBe("redirect");
    expect(campaignView(founderNoColumn)).toBe("redirect"); // criada antes de 27/11/2026
    expect(campaignView({ id: "x", createdAt: new Date("invalid"), planSource: null })).toBe("redirect");
  });

  it.each(["pt-PT", "en"])("(%s) founder com sessão é reencaminhado para /today antes de qualquer conteúdo", async (loc) => {
    session.user = founder;
    await expect(render(loc)).rejects.toThrow("REDIRECT:/today");
    session.user = founderNoColumn;
    await expect(render(loc)).rejects.toThrow("REDIRECT:/today");
  });

  it("conta nova com sessão vê a página mas sem ligação de registo", async () => {
    session.user = fresh;
    const out = await render();
    expect(out).toContain("Blue Monday");
    expect(out).toContain('href="/today"');
    expect(out).not.toContain("/register");
  });
});

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(tsx?|json|mjs)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}
const SRC = join(__dirname, "..", "src");

describe("publicada: sem ligação em menus, no sitemap, sem mensagens", () => {
  it("só a própria campanha refere o caminho; nenhum menu, cabeçalho, banner, componente ou mensagem a liga", () => {
    const allowed = [join("lib", "blue-monday-2027.ts"), join("app", "[locale]", "blue-monday-2027")];
    const hits = sources(SRC).filter((f) => {
      const rel = f.slice(SRC.length + 1);
      if (allowed.some((a) => rel.startsWith(a))) return false;
      return /blue-monday-2027|blue_monday/i.test(readFileSync(f, "utf8"));
    }).map((f) => f.slice(SRC.length + 1));
    // Fora da campanha só a nomeiam o sitemap e a lista fechada de origens de registo (job 2360).
    expect([...hits].sort()).toEqual([join("app", "sitemap.ts"), join("lib", "registration-origin.ts")].sort());
    expect(JSON.stringify(pt) + JSON.stringify(en)).not.toMatch(/blue-monday|blue_monday/i);
  });

  it("está no sitemap", async () => {
    const { default: sitemap } = await import("../src/app/sitemap");
    expect(JSON.stringify(sitemap())).toContain("/blue-monday");
    expect(CAMPAIGN_PATH).toBe("/blue-monday-2027");
  });

  it("a campanha não importa email, Stripe, base de dados nem faz pedidos ao servidor", () => {
    const files = sources(join(SRC, "app", "[locale]", "blue-monday-2027")).concat(join(SRC, "lib", "blue-monday-2027.ts"));
    expect(files).toHaveLength(2);
    for (const f of files) {
      const code = readFileSync(f, "utf8");
      expect(code, f).not.toMatch(/lib\/email|lib\/stripe|lib\/prisma|from "resend"|nodemailer|\bfetch\(|sendBeacon|sessionStorage|localStorage|\/api\/|"use client"/);
    }
  });
});

describe("o exercício é uma peça que já existe na app, sem alterações", () => {
  const raw = JSON.parse(readFileSync(join(__dirname, "..", "data", "content_365.json"), "utf-8")) as {
    pieces: { id: string; type: string; body: Record<string, string> }[];
  };
  const piece = raw.pieces.find((p) => p.id === EXERCISE_PIECE_ID);

  it("existe, é um EXERCISE e é igual, letra a letra, em PT e EN", () => {
    expect(piece?.type).toBe("EXERCISE");
    expect(COPY["pt-PT"].exerciseText).toBe(piece?.body["pt-PT"]);
    expect(COPY.en.exerciseText).toBe(piece?.body.en);
  });
});
