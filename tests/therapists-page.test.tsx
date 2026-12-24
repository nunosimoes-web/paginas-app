// Página pública /terapeutas e contactos de crise: sem marca de
// terceiros, números oficiais (SNS 24 e 112) presentes em PT e EN.
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { EMERGENCY_TEL, SNS24_TEL } from "../src/components/CrisisContacts";

const MESSAGES = { "pt-PT": pt, en } as const;
type Loc = keyof typeof MESSAGES;
const current = vi.hoisted(() => ({ locale: "pt-PT" as string }));

type Account = { createdAt: Date; planSource: string; role: string; onboardedAt: Date | null };
const session = vi.hoisted(() => ({ user: null as Account | null }));
beforeEach(() => { session.user = null; });
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => session.user }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => current.locale,
  getTranslations: async (namespace: string) =>
    createTranslator({
      locale: current.locale,
      messages: MESSAGES[current.locale as Loc],
      namespace: namespace as never,
    }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: unknown; children: ReactNode; className?: string }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} className={className}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));

const { default: Therapists } = await import("../src/app/[locale]/terapeutas/page");

async function render(locale: Loc): Promise<string> {
  current.locale = locale;
  const tree = (await Therapists({})) as ReactElement;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      {tree}
    </NextIntlClientProvider>,
  );
}

const PRICE = /€|\$|\/precos|\/pricing|\bPlus\b|Terapeuta Pro|Assinar|subscri|checkout|stripe|grátis|free\b/i;

describe.each(["pt-PT", "en"] as const)("/terapeutas (%s)", (locale) => {
  it("apresenta uma pergunta prática antes do registo e preserva os metadados dos founders", async () => {
    const out = await render(locale);
    const { generateMetadata } = await import("../src/app/[locale]/terapeutas/page");
    const meta = await generateMetadata();
    expect(meta.title).toContain(locale === "en" ? "for therapists" : "para terapeutas");
    expect(meta.description).toContain(locale === "en" ? "journal stays private" : "diário do cliente fica privado");
    expect(out.split("/register")[0]).toContain(locale === "en" ? "a friend" : "um amigo");
    session.user = { ...member, planSource: "founder" };
    const m = MESSAGES[locale].forTherapists;
    expect(await generateMetadata()).toMatchObject({ title: m.metaTitle, description: m.intro });
  });
  const member = { createdAt: new Date("2026-12-10"), planSource: "free",
    role: "INDIVIDUAL", onboardedAt: new Date("2026-12-11") };
  it("reserva os três passos a visitantes PT sem sessão", async () => {
    const title = "Como começar em 3 passos";
    const section = (await render(locale)).split("<section")[2];
    expect(section.includes(title)).toBe(locale === "pt-PT");
    expect(section.match(/<h3 /g)).toHaveLength(3);
    expect(section).not.toMatch(PRICE);
    if (locale === "pt-PT") expect(section).toContain("diário privado");
    session.user = member;
    expect(await render(locale)).not.toContain(title);
    session.user = { ...member, planSource: "founder" };
    expect(await render(locale)).not.toContain(title);
  });

  const heading = locale === "en" ? "How to join" : "Como aderir";

  it("usa a cor de maior contraste nos três passos para visitantes", async () => {
    const out = await render(locale);
    expect(out.match(/class="block font-serif text-2xl text-accent-strong">0[123]<\/span>/g)).toHaveLength(3);
  });

  it("explica consentimento e retirada antes do registo e liga os dois idiomas", async () => {
    const out = await render(locale);
    const consent = locale === "en" ? "explicit consent" : "consentimento explícito";
    expect(out.split("/register")[0]).toContain(consent);
    expect(out).toContain(locale === "en" ? "disconnect" : "desligar");
    const { generateMetadata } = await import("../src/app/[locale]/terapeutas/page");
    const { alternates } = await generateMetadata();
    expect(alternates?.languages).toMatchObject({
      "pt-PT": "https://mindwink.cognixhub.com/terapeutas",
      en: "https://mindwink.cognixhub.com/en/terapeutas",
    });
    expect(alternates?.canonical).toBe(alternates?.languages?.[locale]);
  });

  it("explica o primeiro passo e leva o perfil até ao registo", async () => {
    const out = await render(locale);
    expect(out).toContain(heading);
    expect(out).toContain(MESSAGES[locale].therapist.piecesLink);
    expect(out).toContain("/register");
    expect(out).toContain("terapeuta");
    expect(out).not.toContain(locale === "en" ? "Como aderir" : "How to join");
  });

  it.each([
    { ...member, planSource: "founder", role: "THERAPIST" },
    { ...member, createdAt: new Date("2026-11-01") },
    { ...member, createdAt: new Date(NaN) },
  ])("preserva a página original para amigos e datas incertas", async (account) => {
    session.user = account;
    const out = await render(locale);
    if (account.planSource === "founder") {
    expect((await import("node:crypto")).createHash("sha256").update(out).digest("hex")).toBe(
      locale === "en" ? "4e3b69446dc34bb8740cae349f0aa588e4693c0809de707dd3aa0c8a2d1ba6f1" : "b35862e0dc13f4eab9d8eb64a29e6096e8f26f20bb8d079ce1a0799ba4834fdd",
    );
    }
    const original = MESSAGES[locale].forTherapists;
    for (const text of [original.title, original.intro, original.contactBody, original.cta]) {
      expect(out).toContain(text.replaceAll("'", "&#x27;"));
    }
    expect(out).not.toContain(heading);
    expect(out).not.toContain("application/ld+json");
    expect(out).not.toContain("utm_campaign");
    expect(out).not.toMatch(/\/settings|\/therapist\/pecas|\/onboarding/);
    expect(out).not.toMatch(PRICE);
  });

  it.each([
    [{ ...member, onboardedAt: null }, "/onboarding"],
    [member, "/settings"],
    [{ ...member, role: "THERAPIST" }, "/therapist/pecas"],
  ] as const)("orienta uma conta existente sem pedir outro registo", async (account, path) => {
    session.user = account;
    const out = await render(locale);
    expect(out).toContain(path);
    expect(out).not.toContain("application/ld+json");
    expect(out).not.toContain("/register");
    expect(out).not.toMatch(PRICE);
  });

  it("a página anónima de terapeutas não mostra preços nem o plano Plus", async () => {
    const out = await render(locale);
    expect(out).not.toMatch(/€|\bPlus\b|\/precos|\/pricing|4,99|\b39\b/);
    expect(out).not.toMatch(/gymboree/i);
    expect(out).not.toMatch(/\bOPP\b|Ordem dos Psic|recomendad[oa] por|endorsed|clinically (proven|validated)|clinicamente (comprovad|validad)/i);
    if (locale === "pt-PT") {
      expect(out).toContain("Criar conta e ligar-te a clientes é gratuito.");
      expect(out.split("</ul>")[0].match(/<li>/g)).toHaveLength(4);
    }
  });

  it("mostra contactos de crise oficiais com ligação tel:", async () => {
    const out = await render(locale);
    expect(out).toContain(`href="tel:${SNS24_TEL}"`);
    expect(out).toContain(`href="tel:${EMERGENCY_TEL}"`);
    expect(out).toContain("808 24 24 24");
  });

  it("é honesta sobre o estado do conteúdo e o que o terapeuta vê", async () => {
    const m = MESSAGES[locale].forTherapists;
    const out = await render(locale);
    expect(out).toContain(m.data4);
    expect(out).toContain(m.rowJournal);
    expect(out).toContain(m.kicker);
    expect(out).toContain(m.step1Body);
    expect(out).toContain(m.rowDate);
    expect(out).toContain(m.data3);
    expect(m.notYet1).not.toMatch(/humor e a ligação|check-ins and the connection/);
  });
});

it("publica um único registo de terapeuta com UTM e dados estruturados em PT", async () => {
  const out = await render("pt-PT");
  expect(out.match(/href="[^"]*\/register/g)).toHaveLength(1);
  expect(out).toContain("&quot;perfil&quot;:&quot;terapeuta&quot;");
  expect(out).toContain("&quot;utm_source&quot;:&quot;terapeutas&quot;");
  expect(out).toContain("&quot;utm_medium&quot;:&quot;internal&quot;");
  expect(out).toContain("&quot;utm_campaign&quot;:&quot;therapist_acquisition&quot;");
  const schema = JSON.parse(out.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)![1]);
  expect(schema).toMatchObject({
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: "https://mindwink.cognixhub.com/terapeutas",
    name: "Escolhe com o cliente uma pergunta para a semana",
    inLanguage: "pt-PT",
  });
  expect(out).toContain("Criar conta, explorar as reflexões e ligar-te a clientes é gratuito.");
  expect(out).not.toContain("Não há preços nesta página");
  const english = await render("en");
  expect(english.match(/href="[^"]*\/register/g)).toHaveLength(2);
  const englishSchema = JSON.parse(english.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)![1]);
  expect(englishSchema).toEqual({
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: "https://mindwink.cognixhub.com/en/terapeutas",
    name: "Choose a question with your client for the week",
    description: "Browse reflections by theme before inviting anyone. For self-criticism, try asking “What would you say to a friend in the same situation?”",
    inLanguage: "en",
  });
  expect(english).toContain(englishSchema.name);
  expect(english).toContain(englishSchema.description);
  expect(english).not.toContain("utm_campaign");
});

describe("números de crise nos textos", () => {
  it.each(["pt-PT", "en"] as const)("%s: SNS 24 opção 4 e 112", (locale) => {
    const c = MESSAGES[locale].crisis;
    expect(c.sns24).toContain("<tel>808 24 24 24</tel>");
    expect(c.sns24).toMatch(/op(ção|tion) 4/);
    expect(c.emergency).toContain("<tel>112</tel>");
    expect(MESSAGES[locale].landing.faq4a).toContain("808 24 24 24");
  });

  it("o número tel: corresponde ao texto", () => {
    expect(SNS24_TEL).toBe("808 24 24 24".replaceAll(" ", ""));
    expect(EMERGENCY_TEL).toBe("112");
  });
});

it("destaca o guia apenas em português para o público elegível", async () => {
  const path = "/guias/diario-entre-sessoes-de-terapia";
  expect(await render("pt-PT")).toContain(path + "?utm_source=terapeutas");
  expect(await render("en")).not.toContain(path);
  session.user = { createdAt: new Date("2026-12-10"), planSource: "founder",
    role: "THERAPIST", onboardedAt: null };
  expect(await render("pt-PT")).not.toContain(path);
});

it("adds clinical reading links only to the anonymous Portuguese therapist page", async () => {
  const publicPage = await render("pt-PT");
  expect(publicPage).toContain('id="priority-guide-links"');
  expect(publicPage).toContain('href="/guias/registos-clinicos-psicologia-online"');
  expect(publicPage).toContain('href="/guias/quais-perguntas-fazer-ao-paciente-na-terapia"');
  expect(publicPage).toContain('href="/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia"');
  expect(await render("en")).not.toContain('id="priority-guide-links"');
  session.user = { createdAt: new Date("2026-12-10"), planSource: "founder", role: "THERAPIST", onboardedAt: null };
  expect(await render("pt-PT")).not.toContain('id="priority-guide-links"');
});
