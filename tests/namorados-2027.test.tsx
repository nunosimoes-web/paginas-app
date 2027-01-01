// «Perguntas para fazer a dois» (brief 1725): página pública de aquisição, em rascunho.
// Provas: sem preço nem email nem formulário; amigos (founder) nunca a veem nem a contam;
// sem ligação em menus ou cabeçalhos; indexável e no sitemap desde o job 2360; UTM e eventos de medição.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { CAMPAIGN, CAMPAIGN_PATH, THEMES, campaignView, registerHref } from "../src/lib/namorados-2027";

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

const { default: Page, generateMetadata } = await import("../src/app/[locale]/namorados-2027/page");

const founder: Account = { id: "f1", createdAt: new Date("2026-10-01"), planSource: "founder" };
const founderNoColumn: Account = { id: "f2", createdAt: new Date("2026-10-01"), planSource: null };
const fresh: Account = { id: "n1", createdAt: new Date("2026-12-24"), planSource: null };

async function render(): Promise<string> {
  const tree = (await Page()) as ReactElement;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="pt-PT" messages={pt}>{tree}</NextIntlClientProvider>,
  );
}

describe("página sem preço, sem email e sem formulário", () => {
  it("mostra a pergunta e liga ao registo gratuito com UTM", async () => {
    const out = await render();
    expect(out).toContain("Perguntas para fazer a dois");
    expect(out).toContain(THEMES[0].questions[0].text);
    const href = out.match(/href="(\/register\?[^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
    expect(href).toBeTruthy();
    const q = new URL(href!, "https://x.test").searchParams;
    expect(q.get("utm_campaign")).toBe("namorados-2027");
    expect(q.get("utm_source")).toBe("pagina-namorados");
    expect(q.get("utm_medium")).toBe("organico");
    expect(q.get("utm_content")).toBe(THEMES[0].id);
  });

  it("não tem preço, upsell, campo de email, formulário nem ligação a /precos", async () => {
    const out = await render();
    expect(out).not.toMatch(/€|\$|\/precos|\/pricing|\bPlus\b|Terapeuta Pro|Assinar|subscri|checkout|stripe|desconto|promo/i);
    expect(out).not.toMatch(/<form|<input|<textarea|type="email"|newsletter|mailto:/i);
    expect(out).not.toMatch(/Gymboree/i);
  });

  it("mostra os contactos de crise oficiais", async () => {
    const out = await render();
    expect(out).toContain("tel:808242424");
    expect(out).toContain("tel:112");
  });

  it("cada tema gera o seu utm_content e um id desconhecido cai na primeira", () => {
    for (const t of THEMES) {
      expect(new URL(registerHref(t.id), "https://x.test").searchParams.get("utm_content")).toBe(t.id);
    }
    expect(new URL(registerHref("../../x"), "https://x.test").searchParams.get("utm_content")).toBe(THEMES[0].id);
    expect(CAMPAIGN).toBe("namorados-2027");
  });

  it("é indexável (publicada, job 2360) e só existe em português", async () => {
    expect(generateMetadata().title).toBe("Perguntas para fazer a dois"); // o layout acrescenta «· Mindwink»
    expect(generateMetadata().robots).toBeUndefined();
    current.locale = "en";
    await expect(Page()).rejects.toThrow();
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

  it("founder com sessão é reencaminhado para /today antes de qualquer conteúdo", async () => {
    session.user = founder;
    await expect(render()).rejects.toThrow("REDIRECT:/today");
    session.user = founderNoColumn;
    await expect(render()).rejects.toThrow("REDIRECT:/today");
  });

  it("conta nova com sessão vê a página mas sem registo nem contagem", async () => {
    session.user = fresh;
    const out = await render();
    expect(out).toContain("Perguntas para fazer a dois");
    expect(out).toContain('href="/today"');
    expect(out).not.toContain("/register");
  });
});

// Ficheiros de código (não testes) da aplicação.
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
  it("só a própria campanha refere o caminho; nenhum menu, cabeçalho, banner ou mensagem a liga", () => {
    const allowed = [
      join("lib", "namorados-2027.ts"),
      join("app", "[locale]", "namorados-2027"),
    ];
    const hits = sources(SRC).filter((f) => {
      const rel = f.slice(SRC.length + 1);
      if (allowed.some((a) => rel.startsWith(a))) return false;
      return /namorados-2027|namorados_/.test(readFileSync(f, "utf8"));
    }).map((f) => f.slice(SRC.length + 1));
    // Fora da campanha só a nomeiam o tipo dos eventos de contagem, o sitemap (publicada, job 2360)
    // e a lista de origens de registo permitidas (utm_content, já em main).
    expect([...hits].sort()).toEqual([join("app", "sitemap.ts"), join("components", "PublicCount.tsx"), join("lib", "registration-origin.ts")].sort());
    expect(JSON.stringify(pt) + JSON.stringify(en)).not.toMatch(/namorados-2027|namorados_/);
  });

  it("está no sitemap", async () => {
    const { default: sitemap } = await import("../src/app/sitemap");
    expect(JSON.stringify(sitemap())).toContain("/namorados-2027");
    expect(CAMPAIGN_PATH).toBe("/namorados-2027");
  });

  it("a campanha não importa email, Stripe, base de dados nem faz pedidos ao servidor", () => {
    const files = sources(join(SRC, "app", "[locale]", "namorados-2027")).concat(join(SRC, "lib", "namorados-2027.ts"));
    expect(files).toHaveLength(3);
    for (const f of files) {
      const code = readFileSync(f, "utf8");
      expect(code, f).not.toMatch(/lib\/email|lib\/stripe|lib\/prisma|from "resend"|nodemailer|\bfetch\(|sendBeacon|sessionStorage|localStorage|\/api\//);
    }
  });
});

describe("as perguntas são peças que já existem na app, sem alterações", () => {
  const raw = JSON.parse(readFileSync(join(__dirname, "..", "data", "content_365.json"), "utf-8")) as {
    pieces: { id: string; body: Record<string, string> }[];
  };
  const byId = new Map(raw.pieces.map((p) => [p.id, p.body["pt-PT"]]));

  it("cada pergunta é igual, letra a letra, à peça de data/content_365.json", () => {
    const all = THEMES.flatMap((t) => t.questions);
    expect(all.length).toBeGreaterThanOrEqual(8);
    for (const q of all) expect(q.text, q.pieceId).toBe(byId.get(q.pieceId));
    expect(new Set(all.map((q) => q.pieceId)).size).toBe(all.length);
  });

  it("a página mostra o primeiro tema e o texto não promete o que a app não tem", async () => {
    const out = await render();
    expect(out).toContain(THEMES[0].theme);
    // Nenhuma peça da app fala de «casal»: a página não afirma conteúdo exclusivo para casais.
    expect(out).not.toMatch(/exclusiv|terapia de casal|terapeuta de casal|diagn[oó]stic|cura/i);
  });
});
