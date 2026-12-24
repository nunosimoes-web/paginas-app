// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, fireEvent } from "@testing-library/react";
import Guide, { generateMetadata } from "@/app/[locale]/guias/[slug]/page";
import { guides } from "@/lib/guides";
import { psychologyGuides } from "@/lib/psychology-guides";
import { localizedGuideUrls, localizedPsychologyGuides } from "@/lib/localized-psychology-guides";
import sitemap from "@/app/sitemap";
import { fichaFor, fichaPath, fichaSignupHref } from "@/lib/fichas";

const current = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getCurrentUser: current }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const props = (slug: string, locale = "pt-PT") => ({ params: Promise.resolve({ slug, locale }) });

function expectGuideSchema(container: HTMLElement, url: string, locale: string) {
  const title = container.querySelector("article h1")?.textContent;
  const answer = container.querySelector("article h1 + p")?.textContent;
  const script = container.querySelector('script[type="application/ld+json"]');
  const schema = JSON.parse(script?.textContent ?? "");
  expect(schema["@context"]).toBe("https://schema.org");
  expect(schema["@graph"]).toEqual([
    expect.objectContaining({ "@type": "Article", headline: title, description: answer, url, inLanguage: locale }),
    expect.objectContaining({
      "@type": "FAQPage",
      "@id": url,
      inLanguage: locale,
      mainEntity: [{
        "@type": "Question",
        name: title,
        acceptedAnswer: { "@type": "Answer", text: answer },
      }],
    }),
  ]);
}

it.each(guides)("publishes $slug and counts anonymous views and clicks", async g => {
  current.mockResolvedValue(null);
  const post = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", post);
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com" });
  const page = render(await Guide(props(g.slug)));
  expect(page.getByRole("heading", { level: 1 }).nextElementSibling?.textContent).toBe(g.answer);
  const url = (await generateMetadata(props(g.slug))).alternates.canonical;
  expect(sitemap().filter(s => s.url === url)).toHaveLength(1);
  expectGuideSchema(page.container, url, "pt-PT");
  const a = page.getByText("Começar grátis");
  const target = new URL(a.getAttribute("href")!, url);
  expect(target.pathname).toBe("/register");
  expect(target.searchParams.get("utm_content")).toBe(g.slug);
  expect(target.searchParams.get("perfil")).toBe(g.therapist ? "terapeuta" : null);
  a.addEventListener("click", e => e.preventDefault());
  fireEvent.click(a);
  expect(post.mock.calls.map(([, opts]) => JSON.parse(opts.body).event)).toEqual(["view", "entry_click"]);
  expect(post.mock.calls.every(([, opts]) => opts.credentials === "omit")).toBe(true);
});

it.each(guides)("hides $slug and metadata from founders", async g => {
  current.mockResolvedValue({ planSource: "founder", createdAt: new Date("2026-12-10") });
  await expect(Guide(props(g.slug))).rejects.toThrow(/404/);
  await expect(generateMetadata(props(g.slug))).rejects.toThrow(/404/);
});

it("rejects untranslated and unknown guides", async () => {
  current.mockResolvedValue(null);
  await expect(Guide(props(guides[0].slug, "en"))).rejects.toThrow(/404/);
  await expect(Guide(props("missing"))).rejects.toThrow(/404/);
});

it.each([
  ["pt-PT", "diario-entre-sessoes-de-terapia", "", "pt"],
  ["en", "journaling-between-therapy-sessions", "/en", "en"],
])("serves the %s journal only to eligible readers", async (locale, slug, prefix, lang) => {
  const input = props(slug, locale);
  current.mockResolvedValue({ planSource: "founder", createdAt: new Date("2026-12-10") });
  await expect(Guide(input)).rejects.toThrow(/404/);
  await expect(generateMetadata(input)).rejects.toThrow(/404/);
  current.mockResolvedValue(null);
  const post = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", post);
  vi.stubGlobal("location", { origin: "https://mindwink.cognixhub.com" });
  const meta = await generateMetadata(input);
  const url = "https://mindwink.cognixhub.com" + prefix + "/guias/" + slug;
  expect(meta.alternates.canonical).toBe(url);
  expect(meta.alternates.languages).toEqual({
    "pt-PT": "https://mindwink.cognixhub.com/guias/diario-entre-sessoes-de-terapia",
    en: "https://mindwink.cognixhub.com/en/guias/journaling-between-therapy-sessions",
  });
  expect(sitemap().filter(s => s.url === url)).toHaveLength(1);
  const page = render(await Guide(input));
  expect(page.getByRole("heading", { level: 1 }).nextElementSibling?.textContent).toBe(meta.description);
  expectGuideSchema(page.container, url, locale);
  const links = Array.from(page.container.querySelectorAll("article a"));
  expect(links.map(a => new URL(a.getAttribute("href")!, url).pathname)).toEqual([prefix + "/register", prefix + "/precos"]);
  expect(links[0].getAttribute("href")).toContain("perfil=terapeuta");
  for (const a of links) {
    a.addEventListener("click", e => e.preventDefault());
    fireEvent.click(a);
  }
  expect(post.mock.calls.map(([, opts]) => JSON.parse(opts.body).event))
    .toEqual(["view", "register", "plus"].map(action => "journal_" + lang + "_" + action));
});

it("publishes one sourced Portuguese therapy note with no commercial links", async () => {
  const { default: Notes, generateMetadata: metadata } = await import(
    "@/app/[locale]/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia/page"
  );
  const input = props("o-que-escrever-no-diario-entre-sessoes-de-terapia");
  current.mockResolvedValue(null);
  const page = render(await Notes(input));
  const meta = await metadata(input);
  expect(page.getByRole("heading", { level: 1 }).nextElementSibling?.textContent).toBe(meta.description);
  expectGuideSchema(page.container, "https://mindwink.cognixhub.com/guias/o-que-escrever-no-diario-entre-sessoes-de-terapia", "pt-PT");
  expect(meta.robots).toEqual({ index: false, follow: false });
  expect(sitemap().filter(s => s.url === meta.alternates?.canonical)).toHaveLength(1);
  const links = Array.from(page.container.querySelectorAll("article a"));
  expect(links).toHaveLength(1);
  expect(new URL(links[0].getAttribute("href")!).hostname).toBe("www.nhs.uk");
  await expect(Notes(props("", "en"))).rejects.toThrow(/404/);
  current.mockResolvedValue({ planSource: "founder", createdAt: new Date("2026-12-10") });
  await expect(Notes(input)).rejects.toThrow(/404/);
  await expect(metadata(input)).rejects.toThrow(/404/);
});

it.each(psychologyGuides)("publishes $slug with official sources and the intended signup link", async g => {
  current.mockResolvedValue(null);
  const input = props(g.slug);
  const url = "https://mindwink.cognixhub.com/guias/" + g.slug;
  const { container, getByRole } = render(await Guide(input));
  expect(getByRole("heading", { level: 1 }).nextElementSibling?.textContent).toBe(g.answer);
  expect((await generateMetadata(input)).alternates).toEqual({ canonical: url });
  expect(sitemap().filter(entry => entry.url === url)).toHaveLength(1);
  expectGuideSchema(container, url, "pt-PT");
  const signup = "signup" in g;
  const form = "therapistForm" in g;
  const sourceLinks = g.sources.map(source => source.href);
  const ficha = fichaFor(g.slug);
  const fichaLinks = ficha ? [fichaPath(ficha), fichaSignupHref(ficha)] : []; // worksheet block: PDF + soft sign-up line
  const signupHref = g.slug === "mapa-corporal-de-sintomas" ? "/register?utm_source=guia" : "/register";
  const formHref = "/terapeutas?utm_source=guia-terapeuta&utm_campaign=mindwink&utm_content=" + g.slug + "#acesso-antecipado";
  expect([...container.querySelectorAll("article a")].map(link => link.getAttribute("href")))
    .toEqual([...fichaLinks, ...(signup ? [...sourceLinks, signupHref] : form ? [...sourceLinks, formHref] : sourceLinks)]);
  const relatedLinks = g.related.map(guide => guide.href);
  expect([...container.querySelectorAll("nav a")].map(link => link.getAttribute("href")))
    .toEqual(signup || form ? relatedLinks : [("therapistLink" in g ? "/terapeutas?utm_source=guia-terapeuta&utm_campaign=mindwink" : "/terapeutas"), ...relatedLinks]);
  expect(container.querySelector('a[href^="/precos"]')).toBeNull();
  expect(container.textContent).not.toMatch(/gymboree|€|\b(?:EUR|Plus)\b/i);

  if (g.reviewed) {
    expect(container.querySelector("time")?.getAttribute("datetime")).toBe(g.reviewed);
    expect(container.textContent).toMatch(/Última revisão: \d{1,2} de \w+ de 2026/);
    if ("audience" in g) {
      expect(container.textContent).toContain("Não é aconselhamento clínico nem jurídico");
    } else {
      expect(container.textContent).toContain("não substitui aconselhamento clínico");
      expect(container.textContent).toContain("808 24 24 24");
      expect(container.textContent).toContain("112");
    }
    expect(container.textContent).not.toMatch(/\b(cura|curar|garante|comprovad|testemunho)/i);
    expect(g.sources.length).toBeGreaterThanOrEqual(3);
    expect(JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"][0].dateModified).toBe(g.reviewed);
  }

  await expect(Guide(props(g.slug, "en"))).rejects.toThrow(/404/);
  current.mockResolvedValue({ planSource: "founder", createdAt: new Date("2026-12-10") });
  await expect(Guide(input)).rejects.toThrow(/404/);
  await expect(generateMetadata(input)).rejects.toThrow(/404/);
});

it("lists Portuguese guides in the hub for visitors and excludes founder sessions", async () => {
  current.mockResolvedValue(null);
  const input = props("indice");
  const { container, getByRole } = render(await Guide(input));
  const heading = getByRole("heading", { name: "Guias do Mindwink" });
  expect(JSON.parse(container.querySelector('script[type="application/ld+json"]')!.textContent!)).toEqual({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: "https://mindwink.cognixhub.com/guias",
    inLanguage: "pt-PT",
    name: heading.textContent,
  });
  expect(getByRole("link", { name: "Mindwink para terapeutas" }).getAttribute("href")).toBe("/terapeutas");
  expect([...container.querySelectorAll("ul a")].map(link => link.getAttribute("href"))).toEqual(
    sitemap().map(entry => new URL(entry.url).pathname).filter(path => path.startsWith("/guias/")),
  );
  expect(getByRole("link", { name: "Como fazer um diário do sono?" }).getAttribute("href"))
    .toBe("/guias/diario-do-sono");
  expect(getByRole("link", { name: "Psicólogo ou psiquiatra: por onde começar?" }).getAttribute("href"))
    .toBe("/guias/psicologo-ou-psiquiatra");
  expect(getByRole("link", { name: "Consulta de psicologia online: como funciona?" }).getAttribute("href"))
    .toBe("/guias/consulta-de-psicologia-online");
  expect(getByRole("link", { name: "Como encontrar um psicólogo com ADSE?" }).getAttribute("href"))
    .toBe("/guias/psicologo-com-adse");

  expect(getByRole("link", { name: "O que digo ao psicólogo fica em sigilo?" }).getAttribute("href"))
    .toBe("/guias/sigilo-profissional-psicologo");

  expect(getByRole("link", { name: "Como guardar os registos clínicos de psicologia online?" }).getAttribute("href"))
    .toBe("/guias/registos-clinicos-psicologia-online");

  expect(getByRole("link", { name: "De quanto em quanto tempo devo ir ao psicólogo?" }).getAttribute("href"))
    .toBe("/guias/frequencia-consultas-psicologia");

  expect(getByRole("link", { name: "Quanto tempo dura uma consulta de psicologia?" }).getAttribute("href"))
    .toBe("/guias/quanto-tempo-dura-consulta-de-psicologia");

  expect(getByRole("link", { name: "Como saber se preciso de um psicólogo?" }).getAttribute("href"))
    .toBe("/guias/como-saber-se-preciso-de-um-psicologo");

  expect(getByRole("link", { name: "O que é a terapia cognitivo-comportamental?" }).getAttribute("href"))
    .toBe("/guias/terapia-cognitivo-comportamental");

  expect(getByRole("link", { name: "Psicólogo ou psicoterapeuta: qual é a diferença?" }).getAttribute("href"))
    .toBe("/guias/psicologo-ou-psicoterapeuta");

  expect(getByRole("link", { name: "O que faz um psicólogo clínico?" }).getAttribute("href"))
    .toBe("/guias/o-que-faz-um-psicologo-clinico");

  expect(getByRole("link", { name: "O que é uma avaliação psicológica?" }).getAttribute("href"))
    .toBe("/guias/avaliacao-psicologica");

  expect(getByRole("link", { name: "Como funciona a terapia de casal?" }).getAttribute("href"))
    .toBe("/guias/como-funciona-a-terapia-de-casal");

  expect(getByRole("link", { name: "Como funciona a terapia de grupo?" }).getAttribute("href"))
    .toBe("/guias/como-funciona-a-terapia-de-grupo");

  expect(getByRole("link", { name: "Como lidar com o luto?" }).getAttribute("href"))
    .toBe("/guias/como-lidar-com-o-luto");

  expect(getByRole("link", { name: "Como lidar com o stress no trabalho?" }).getAttribute("href"))
    .toBe("/guias/como-lidar-com-o-stress-no-trabalho");

  expect(getByRole("link", { name: "Como usar um mapa corporal para registar sintomas?" }).getAttribute("href"))
    .toBe("/guias/mapa-corporal-de-sintomas");

  for (const [slug, title] of [
    ["roda-das-emocoes", "O que é a roda das emoções e como a usar?"],
    ["sinais-do-stress-no-corpo", "Que sinais dá o corpo quando estás stressado?"],
    ["respiracao-para-acalmar", "Como fazer um exercício de respiração para acalmar?"],
  ]) expect(getByRole("link", { name: title }).getAttribute("href")).toBe("/guias/" + slug);

  await expect(Guide(props("indice", "en"))).rejects.toThrow(/404/);
  current.mockResolvedValue({ planSource: "free", createdAt: new Date("2026-12-10") });
  const signedIn = render(await Guide(input));
  expect(signedIn.container.querySelector('a[href="/terapeutas"]')).toBeNull();
  current.mockResolvedValue({ planSource: "founder", createdAt: new Date("2026-12-10") });
  await expect(Guide(input)).rejects.toThrow(/404/);
  await expect(generateMetadata(input)).rejects.toThrow(/404/);
});

it("links the five indexed guides to priority Portuguese articles", async () => {
  current.mockResolvedValue(null);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({}));
  const knownUrls = new Set(sitemap().map(({ url }) => url));
  const sources = [
    ["diario-entre-sessoes-de-terapia", "pt-PT", 3],
    ["journaling-between-therapy-sessions", "en", 3],
    ["confirmar-inscricao-psicologo-ordem", "pt-PT", 3],
    ["como-marcar-consulta-de-psicologia-pelo-sns", "pt-PT", 4],
    ["diario-do-sono", "pt-PT", 3],
  ] as const;

  for (const [slug, locale, count] of sources) {
    const { container, unmount } = render(await Guide(props(slug, locale)));
    const links = Array.from(container.querySelectorAll<HTMLAnchorElement>("#priority-guide-links a"));
    expect(links).toHaveLength(count);
    expect(new Set(links.map(link => link.getAttribute("href"))).size).toBe(count);
    for (const link of links) {
      expect(link.hreflang).toBe("pt-PT");
      expect(knownUrls.has(new URL(link.getAttribute("href")!, "https://mindwink.cognixhub.com").href)).toBe(true);
    }
    if (locale === "en") expect(container.textContent).toContain("Related guides in Portuguese");
    unmount();
  }
});


it("links the SNS psychology guide to the current ULS referral instructions", async () => {
  current.mockResolvedValue(null);
  const { getByRole } = render(await Guide(props("como-marcar-consulta-de-psicologia-pelo-sns")));
  expect(getByRole("link", { name: /Informação ao utente sobre consultas de psicologia/ }).getAttribute("href"))
    .toBe("https://www.ulslo.min-saude.pt/index.php/informacao-ao-utente/descomplicarcsp");
});

it.each(localizedPsychologyGuides)("publishes and protects both languages of $en.slug", async pair => {
  current.mockResolvedValue(null);
  const languages = localizedGuideUrls(pair);
  for (const locale of ["pt-PT", "en"] as const) {
    const guide = pair[locale];
    const page = render(await Guide(props(guide.slug, locale)));
    expect(page.getByRole("heading", { level: 1 }).textContent).toBe(guide.title);
    expectGuideSchema(page.container, languages[locale], locale);
    expect((await generateMetadata(props(guide.slug, locale))).alternates).toEqual({
      canonical: languages[locale], languages,
    });
    expect(sitemap().filter(entry => entry.url === languages[locale])).toEqual([
      { url: languages[locale], alternates: { languages } },
    ]);
    const therapistLink = page.getByText(locale === "en" ? "Mindwink for therapists" : "Mindwink para terapeutas");
    expect(therapistLink.getAttribute("href")).toBe("/terapeutas");
    for (const related of guide.related) {
      expect(page.getByRole("link", { name: related.label }).getAttribute("href")).toBe(related.href);
    }
    expect(page.container.textContent).not.toMatch(/gymboree|\bplus\b|4[,.]99|39\s*€/i);
    page.unmount();
  }
  current.mockResolvedValue({ planSource: "founder", createdAt: new Date("2026-12-10") });
  for (const locale of ["pt-PT", "en"] as const) {
    const input = props(pair[locale].slug, locale);
    await expect(Guide(input)).rejects.toThrow(/404/);
    await expect(generateMetadata(input)).rejects.toThrow(/404/);
  }
});
