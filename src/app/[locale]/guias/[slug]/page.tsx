import { PriorityGuideLinks } from "@/components/PriorityGuideLinks";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/session";
import { seesNewExperience } from "@/lib/audience";
import { THERAPIST_PROFILE } from "@/lib/entry";
import { guideIndex } from "@/lib/guide-index";
import { guides } from "@/lib/guides";
import { localizedGuideUrls, localizedPsychologyGuides } from "@/lib/localized-psychology-guides";
import { psychologyGuides } from "@/lib/psychology-guides";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import { journal, journalUrls } from "@/lib/journal-guide";
import { FichaDownload } from "@/components/FichaDownload";
import { fichaEvent, fichaFor, fichaPath, fichaSignupHref } from "@/lib/fichas";
import { GuideStructuredData } from "../guide-structured-data";
import { GuideStart, JournalLinks } from "./start";

type Props = { params: Promise<{ locale: string; slug: string }> };

async function guideFor({ params }: Props) {
  const { locale, slug } = await params;
  if (!seesNewExperience(await getCurrentUser())) notFound();
  if ((locale === "pt-PT" || locale === "en") && journal[locale].slug === slug) {
    return { ...journal[locale], locale } as const;
  }
  if (locale === "pt-PT" || locale === "en") {
    const pair = localizedPsychologyGuides.find(guide => guide[locale].slug === slug);
    if (pair) return { ...pair[locale], translation: { locale, urls: localizedGuideUrls(pair) } } as const;
  }
  const guide = guides.find(g => g.slug === slug) ?? psychologyGuides.find(g => g.slug === slug);
  if (!guide || locale !== "pt-PT") notFound();
  return guide;
}

export async function generateMetadata(props: Props) {
  const { locale, slug } = await props.params;
  if (slug === "indice") {
    if (locale !== "pt-PT" || !seesNewExperience(await getCurrentUser())) notFound();
    return {
      title: { absolute: "Guias do Mindwink" },
      description: "Guias em português sobre o diário, o sono e as consultas de psicologia.",
      alternates: { canonical: CANONICAL_URL + "/guias" },
      ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
    };
  }
  const g = await guideFor(props);
  return {
    title: { absolute: g.title }, description: g.answer,
    alternates: "translation" in g
      ? { canonical: g.translation.urls[g.translation.locale], languages: g.translation.urls }
      : "locale" in g
        ? { canonical: journalUrls[g.locale], languages: journalUrls }
        : { canonical: CANONICAL_URL + "/guias/" + g.slug },
    ...(!isCanonicalDeploy() && { robots: { index: false, follow: false } }),
  };
}

export default async function Guide(props: Props) {
  const { locale, slug } = await props.params;
  if (slug === "indice") {
    const user = await getCurrentUser();
    if (locale !== "pt-PT" || !seesNewExperience(user)) notFound();
    return <GuidesHub showTherapistLink={user === null} />;
  }
  const g = await guideFor(props);
  if ("locale" in g) {
    const english = g.locale === "en";
    const other = english ? "pt-PT" : "en";
    return <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
      <header className="flex items-center justify-between">
        <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
        <a href={journalUrls[other]} lang={other} className="underline">{english ? "Português" : "English"}</a>
      </header>
      <article className="space-y-5">
        <GuideStructuredData url={journalUrls[g.locale]} locale={g.locale} title={g.title} answer={g.answer} />
        <h1 className="font-serif text-4xl leading-tight">{g.title}</h1>
        <p className="text-xl leading-8">{g.answer}</p>
        <h2 className="pt-3 font-serif text-2xl">{g.invitation}</h2>
        <p>{g.prompt}</p>
        <h2 className="pt-3 font-serif text-2xl">{g.example}</h2>
        <blockquote className="border-l-2 border-accent pl-5 text-lg">{g.note}</blockquote>
        <h2 className="pt-3 font-serif text-2xl">{g.followUp}</h2>
        <p>{g.question}</p>
        <p>{g.privacy}</p>
        <JournalLinks lang={english ? "en" : "pt"} start={g.start} plus={g.plus} slug={g.slug} />
      </article>
      <PriorityGuideLinks page={slug} />
    </main>;
  }
  if ("sections" in g) {
    const translation = "translation" in g ? g.translation : undefined;
    const english = translation?.locale === "en";
    const otherLocale = english ? "pt-PT" : "en";
    const reviewed = "reviewed" in g ? g.reviewed : undefined;
    return <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
      <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
      {translation && <a href={translation.urls[otherLocale]} lang={otherLocale} className="ml-4 underline">{english ? "Português" : "English"}</a>}
      <article className="space-y-5">
        <GuideStructuredData
          url={translation?.urls[translation.locale] ?? CANONICAL_URL + "/guias/" + g.slug}
          locale={translation?.locale ?? "pt-PT"}
          title={g.title}
          answer={g.answer}
          reviewed={reviewed}
        />
        <h1 className="font-serif text-4xl leading-tight">{g.title}</h1>
        <p className="text-xl leading-8">{g.answer}</p>
        {reviewed && <p className="text-sm">Última revisão: <time dateTime={reviewed}>{reviewedLabel(reviewed)}</time></p>}
        {g.sections.map(({ heading, paragraphs }) => <section key={heading} className="space-y-2">
          <h2 className="pt-4 font-serif text-2xl">{heading}</h2>
          {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </section>)}
        {(ficha => ficha && <section aria-labelledby="ficha-titulo" className="space-y-3 rounded-2xl border border-line p-5">
          <h2 id="ficha-titulo" className="font-serif text-2xl">Ficha para imprimir</h2>
          <p>{ficha.teaser}</p>
          <p><FichaDownload href={fichaPath(ficha)} event={fichaEvent(ficha)} pages={ficha.pages.length} /></p>
          <p>Se preferires escrever no telemóvel, podes manter o mesmo exercício no diário do Mindwink: <Link href={fichaSignupHref(ficha)} className="text-accent-strong underline">criar conta</Link>.</p>
        </section>)(fichaFor(g.slug))}
        {reviewed && ("audience" in g ? <section className="space-y-2">
          <h2 className="pt-4 font-serif text-2xl">Aviso</h2>
          <p>Esta página é informação geral para psicólogos e psicoterapeutas. Não é aconselhamento clínico nem jurídico e não substitui o Código Deontológico, as orientações da Ordem dos Psicólogos Portugueses nem o parecer de um especialista em proteção de dados.</p>
          <p>O Mindwink não faz diagnóstico, não é um registo clínico e não promete resultados.</p>
        </section> : <section className="space-y-2">
          <h2 className="pt-4 font-serif text-2xl">Aviso e ajuda</h2>
          <p>Este guia é informação geral e não substitui aconselhamento clínico. Não serve para diagnosticar nem para decidir tratamentos.</p>
          <p>Se precisas de falar com alguém, liga para o SNS 24 (808 24 24 24) e escolhe a opção 4, aconselhamento psicológico, disponível 24 horas por dia. Numa situação grave ou de risco de vida, liga 112 (INEM).</p>
          <p className="text-sm">Números confirmados em sns24.gov.pt a {reviewedLabel(reviewed)}.</p>
        </section>)}
        <section>
          <h2 className="pt-4 font-serif text-2xl">{english ? "Sources" : "Fontes"}</h2>
          <ul className="space-y-2">
            {g.sources.map(({ href, label }) => <li key={href}>
              <a href={href} className="text-accent-strong underline">{label}</a>
            </li>)}
          </ul>
        </section>
        {"therapistForm" in g && <p>
          <Link href={"/terapeutas?utm_source=guia-terapeuta&utm_campaign=mindwink&utm_content=" + g.slug + "#acesso-antecipado"} className="text-accent-strong underline">Pede acesso antecipado ao Mindwink para terapeutas</Link>
        </p>}
        {"therapistInvite" in g && <section className="space-y-2 border-t border-line pt-4">
          <h2 className="font-serif text-2xl">Mindwink para terapeutas</h2>
          <p>Na área de terapeuta, podes gerar um código para convidar um cliente. A ligação só se cria depois de o cliente aceitar, e o diário fica privado.</p>
          <Link href={`/register?perfil=${THERAPIST_PROFILE}`} className="text-accent-strong underline">Criar conta de terapeuta</Link>
        </section>}
        {"signup" in g && <p>
          <Link href={typeof g.signup === "string" ? g.signup : "/register"} className="text-accent-strong underline">Criar conta no Mindwink</Link>
        </p>}
      </article>
      <nav aria-label={english ? "Related guides" : "Guias relacionados"} className="grid gap-3 border-t border-line pt-6">
        {!("signup" in g) && !("therapistForm" in g) && !("therapistInvite" in g) &&
          <Link href={"therapistLink" in g ? "/terapeutas?utm_source=guia-terapeuta&utm_campaign=mindwink" : "/terapeutas"} className="text-accent-strong underline">{"therapistLink" in g ? "Mindwink para terapeutas: pede acesso antecipado" : english ? "Mindwink for therapists" : "Mindwink para terapeutas"}</Link>}
        {g.related.map(({ href, label }) => english
          ? <a key={href} href={href} hrefLang="pt-PT" className="text-accent-strong underline">{label}</a>
          : <Link key={href} href={href} className="text-accent-strong underline">{label}</Link>)}
      </nav>
      <PriorityGuideLinks page={slug} />
    </main>;
  }
  const query = new URLSearchParams({ utm_source: "mindwink", utm_medium: "internal", utm_campaign: "guias", utm_content: g.slug });
  if (g.therapist) query.set("perfil", "terapeuta");
  return <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
    <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
    <article className="space-y-5">
      <GuideStructuredData url={CANONICAL_URL + "/guias/" + g.slug} locale="pt-PT" title={g.title} answer={g.answer} />
      <h1 className="font-serif text-4xl leading-tight">{g.title}</h1>
      <p className="text-xl leading-8">{g.answer}</p>
      <h2 className="pt-4 font-serif text-2xl">{g.heading}</h2>
      <blockquote className="border-l-2 border-accent pl-5 text-lg">{g.example}</blockquote>
      <p>{g.detail}</p><p>{g.next}</p>
      <GuideStart key={g.slug} href={"/register?" + query} />
    </article>
    <nav aria-label="Outras perguntas" className="grid gap-3 border-t border-line pt-6">
      {guides.filter(other => other !== g).map(other =>
        <Link key={other.slug} href={"/guias/" + other.slug} className="text-accent-strong underline">{other.title}</Link>)}
    </nav>
  </main>;
}

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function reviewedLabel(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} de ${MONTHS[month - 1]} de ${year}`;
}

function GuidesHub({ showTherapistLink }: { showTherapistLink: boolean }) {
  return <main className="mx-auto max-w-2xl space-y-7 px-6 py-10 leading-7">
    <Link href="/" className="font-serif text-xl text-accent-strong">Mindwink</Link>
    <h1 className="font-serif text-4xl leading-tight">Guias do Mindwink</h1>
    {showTherapistLink && (
      <Link href="/terapeutas" className="text-accent-strong underline">Mindwink para terapeutas</Link>
    )}
    <ul className="space-y-3">
      {guideIndex.filter(({ url }) => url.startsWith(CANONICAL_URL + "/guias/")).map(({ url, title }) =>
        <li key={url}>
          <Link href={new URL(url).pathname} className="text-accent-strong underline">{title}</Link>
        </li>)}
    </ul>
  </main>;
}
