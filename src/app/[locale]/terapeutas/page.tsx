import { PriorityGuideLinks } from "@/components/PriorityGuideLinks";
import { PublicCount } from "@/components/PublicCount";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { Card, styles } from "@/components/ui";
import { CrisisContacts } from "@/components/CrisisContacts";
import { JournalLink, RegisterLink } from "./register-link";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import { getCurrentUser } from "@/lib/session";
import { seesNewExperience } from "@/lib/audience";
import { intro } from "./intro";
import { THERAPIST_PROFILE } from "@/lib/entry";
import { InterestForm } from "./interest-form";
import { safeSource } from "@/lib/therapist-interest";
import { forwardedQuery } from "@/lib/attribution";

const ptHeading = "Escolhe com o cliente uma pergunta para a semana";
const ptAnswer = "Explora reflexões por tema sem enviar convites. Para trabalhar a autocrítica, experimenta perguntar «O que dirias a um amigo na mesma situação?»";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("forTherapists");
  const visitor = (await getCurrentUser()) === null;
  const enPage = (await getLocale()) === "en";
  const pt = CANONICAL_URL + "/terapeutas";
  const en = CANONICAL_URL + "/en/terapeutas";
  return {
    alternates: {
      canonical: (await getLocale()) === "en" ? en : pt,
      languages: { "pt-PT": pt, en, "x-default": pt },
    },
    title: visitor
      ? enPage ? "Between-session prompts for therapists" : "Perguntas entre sessões para terapeutas"
      : t("metaTitle"),
    description: visitor
      ? enPage
        ? "Browse reflections by theme and pick a question with your client for the week. Explore before inviting anyone. Your client’s journal stays private."
        : "Explora reflexões por tema e escolhe com o cliente uma pergunta para a semana. Podes começar sem enviar convites. O diário do cliente fica privado."
      : t("intro"),
    ...(isCanonicalDeploy() ? {} : { robots: { index: false, follow: false } }),
  };
}

// Página pública para terapeutas. sem nomes, sem validação clínica.
// Só afirma o que o código cumpre (ver docs/MINDWINK.md).
export default async function TherapistsPage({ searchParams }: { searchParams?: Promise<{ qa?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string }> }) {
  const t = await getTranslations("forTherapists");
  const landing = await getTranslations("landing");

  const user = await getCurrentUser();
  const locale = await getLocale();
  // utm_* da campanha (lista fechada) seguem até ao registo; sem campanha o botão não muda.
  const forwarded = forwardedQuery((await searchParams) ?? {});
  const copy = seesNewExperience(user)
    ? intro[locale === "en" ? "en" : "pt-PT"]
    : null;
  const changeRole = user?.onboardedAt && user.role !== "THERAPIST";

  const startHere = user === null && locale === "pt-PT";
  const steps = startHere ? [
    { n: "01", title: "Escolham um tema", body: "Pergunta ao cliente «O que gostarias de explorar esta semana?» Se escolher a autocrítica, procurem juntos uma reflexão sobre esse tema." },
    { n: "02", title: "Combinem uma pergunta", body: "Por exemplo, «O que diria a um amigo na mesma situação?» O cliente pode experimentar responder no diário privado, sem te enviar o texto." },
    { n: "03", title: "Retomem na sessão seguinte", body: "Pergunta «Houve algum momento em que te lembraste da pergunta?» Deixa o cliente decidir se quer contar o que aconteceu ou passar a outro tema." },
  ] : [1, 2, 3].map((n) => ({
    n: `0${n}`,
    title: t(`step${n}Title`),
    body: t(`step${n}Body`),
  }));
  // [linha, a pessoa vê, tu vês]
  const rows: Array<[string, string, string]> = [
    [t("rowJournal"), t("yes"), t("no")],
    [t("rowMood"), t("yes"), t("no")],
    [t("rowRead"), t("yes"), t("no")],
    [t("rowThemes"), t("themesClient"), t("yes")],
    [t("rowName"), t("yes"), t("yes")],
    [t("rowDate"), t("no"), t("yes")],
  ];
  const data = [1, 2, 3, 4, 5].map((n) => t(`data${n}`));
  const before = [1, 2, 3].map((n) => t(`before${n}`));
  const notYet = [1, 2].map((n) => t(`notYet${n}`));
  const faq = [1, 2, 3, 4, 5].map((n) => ({
    q: t(`q${n}`),
    a: startHere && n === 5
      ? "Criar conta, explorar as reflexões e ligar-te a clientes é gratuito."
      : t(`a${n}`),
  }));

  // Direct visits by founders keep the original page, including its links.
  const action = !copy || !user
    ? { href: { pathname: "/register", query: { perfil: THERAPIST_PROFILE } }, label: t("cta") }
    : !user.onboardedAt
      ? { href: { pathname: "/onboarding", query: { perfil: THERAPIST_PROFILE } }, label: copy.resume }
      : changeRole
        ? { href: "/settings", label: copy.settings }
        : { href: "/therapist/pecas", label: copy.library };

  const cta = !user && copy ? <RegisterLink label={action.label} forwarded={forwarded} {...(startHere ? { acquisition: true } : {})} /> : (
    <Link
      href={action.href}
      className={styles.btnPrimary}
    >
      {action.label}
    </Link>
  );

  return (
    <div className={copy
      ? "flex min-h-dvh flex-col [&>header>div]:flex-wrap [&>header>div]:gap-y-3"
      : "flex min-h-dvh flex-col"}>
      <PublicHeader />
      {copy && <PublicCount event="terapeutas_view" />}
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="dawn pointer-events-none absolute inset-x-0 top-0 h-3/4"
          />
          <div className={copy && !user ? "rise relative mx-auto w-full max-w-3xl space-y-4 px-6 py-6 sm:py-12" : "rise relative mx-auto w-full max-w-3xl space-y-6 px-6 py-16 sm:py-24"}>
            <p className="font-serif text-sm tracking-wide text-accent-strong">
              {t("kicker")}
            </p>
            <h1 className="font-serif text-4xl leading-[1.13] text-ink">
              {copy && !user
                ? locale === "en" ? "Choose a question with your client for the week" : ptHeading
                : copy?.title ?? t("title")}
            </h1>
            {copy && !user ? (
              <p className="text-lg leading-relaxed text-muted">
                {locale === "en"
                  ? "Browse reflections by theme before inviting anyone. For self-criticism, try asking “What would you say to a friend in the same situation?”"
                  : ptAnswer}
              </p>
            ) : <p className="text-lg leading-relaxed text-muted">{copy?.benefit ?? t("intro")}</p>}
            {copy && <p className="text-sm leading-relaxed text-ink">{copy.consent}</p>}
            {startHere ? (
              <ul className="space-y-2 leading-relaxed text-ink">
                <li>Terapeutas e psicólogos podem explorar reflexões por tema antes da consulta.</li>
                <li>Escolham em conjunto uma pergunta para levar para a semana.</li>
                <li>Com o plano grátis, o cliente pode ler uma reflexão por dia e escrever num diário privado.</li>
                <li>Criar conta e ligar-te a clientes é gratuito.</li>
              </ul>
            ) : cta}
            {startHere ? (
              <>
                {cta}
                <script type="application/ld+json" dangerouslySetInnerHTML={{
                  __html: JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "WebPage",
                    url: CANONICAL_URL + "/terapeutas",
                    name: ptHeading,
                    description: ptAnswer,
                    inLanguage: "pt-PT",
                  }).replace(/</g, "\\u003c"),
                }} />
              </>
            ) : null}
            {copy && locale === "pt-PT" && <JournalLink qa={(await searchParams)?.qa === "1"} />}
            {copy && (
              <div className="space-y-3 rounded-2xl bg-accent-soft p-5 text-sm leading-relaxed text-ink">
                <h2 className="font-serif text-xl">{copy.join}</h2>
                {!user?.onboardedAt && <p>{copy.start}</p>}
                {changeRole && <p>{copy.change}</p>}
                <p>{copy.review}</p>
              </div>
            )}
          </div>
        </section>

        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-3xl px-6 py-14">
            <h2 className="font-serif text-2xl text-ink">{startHere ? "Como começar em 3 passos" : t("howTitle")}</h2>
            {copy && !startHere && <p className="mt-4 leading-relaxed text-muted">{copy.example}</p>}
            <div className="mt-8 grid gap-8 sm:grid-cols-3">
              {steps.map((s) => (
                <div key={s.n} className="space-y-2">
                  <span className="block font-serif text-2xl text-accent/60">
                    {s.n}
                  </span>
                  <h3 className="font-serif text-lg text-ink">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{s.body}</p>
                </div>
              ))}
            </div>
            {startHere && (
              <details className="mt-6 text-sm leading-relaxed text-ink">
                <summary className="cursor-pointer">Como funciona o convite na aplicação?</summary>
                {[1, 2, 3].map((n) => <p key={n} className="mt-3">{t(`step${n}Body`)}</p>)}
              </details>
            )}
          </div>
        </section>

        {user === null && (
          <section id="acesso-antecipado" className="border-t border-line">
            <div className="mx-auto w-full max-w-3xl space-y-4 px-6 py-12">
              <h2 className="font-serif text-2xl text-ink">
                {locale === "en" ? "Request early access as a therapist" : "Pede acesso antecipado como terapeuta"}
              </h2>
              <p className="text-sm leading-relaxed text-muted">
                {locale === "en"
                  ? "Leave your details and we will write to you about early access. Nothing else."
                  : "Deixa os teus dados e escrevemos-te sobre o acesso antecipado. Nada mais."}
              </p>
              <InterestForm
                sitekey={process.env.TURNSTILE_SITEKEY || ""}
                locale={locale === "en" ? "en" : "pt-PT"}
                source={safeSource((await searchParams)?.utm_source)}
              />
            </div>
          </section>
        )}

        <section className="border-t border-line">
          <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-14">
            <h2 className="font-serif text-2xl text-ink">{t("tableTitle")}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-ink">
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("colInfo")}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-medium">
                      {t("colClient")}
                    </th>
                    <th scope="col" className="py-2 font-medium">
                      {t("colYou")}
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted">
                  {rows.map(([info, client, you]) => (
                    <tr key={info} className="border-b border-line/60">
                      <th scope="row" className="py-2.5 pr-3 font-normal text-ink">
                        {info}
                      </th>
                      <td className="py-2.5 pr-3">{client}</td>
                      <td className="py-2.5">{you}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Card className="space-y-3 p-6">
                <h3 className="font-serif text-lg text-ink">{t("dataTitle")}</h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {data.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </Card>
              <Card className="space-y-3 p-6">
                <h3 className="font-serif text-lg text-ink">
                  {t("beforeTitle")}
                </h3>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                  {before.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
                <h3 className="pt-2 font-serif text-lg text-ink">
                  {t("noAskTitle")}
                </h3>
                <p className="text-sm text-muted">{t("noAskBody")}</p>
              </Card>
            </div>
            <Card className="space-y-3 p-6">
              <h3 className="font-serif text-lg text-ink">{t("notYetTitle")}</h3>
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
                {notYet.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </Card>
            <div className="space-y-2">
              <p className="text-sm text-muted">{t("crisisLead")}</p>
              <CrisisContacts />
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-14">
            <h2 className="font-serif text-2xl text-ink">{t("faqTitle")}</h2>
            <dl className="space-y-5">
              {faq.map((f) => (
                <div key={f.q}>
                  <dt className="font-medium text-ink">{f.q}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted">
                    {f.a}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="rounded-2xl border border-clay/25 bg-clay/5 p-6">
              <h3 className="font-serif text-lg text-ink">
                {landing("disclaimerTitle")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {landing("disclaimerBody")}
              </p>
            </div>
            {startHere && <PriorityGuideLinks page="terapeutas" />}
            {!startHere && (
              <div className="space-y-3">
                <h3 className="font-serif text-lg text-ink">
                  {t("contactTitle")}
                </h3>
                <p className="text-sm text-muted">{copy?.contact ?? t("contactBody")}</p>
                <div className="flex flex-wrap gap-3">
                  {cta}
                  <Link href="/support" className={styles.btnGhost}>
                    {t("contactCta")}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap gap-4 px-6 py-7 text-sm text-muted">
          <Link href="/support" className="hover:text-ink">
            {landing("footerSupport")}
          </Link>
          <Link href="/privacy" className="hover:text-ink">
            {landing("footerPrivacy")}
          </Link>
          <Link href="/terms" className="hover:text-ink">
            {landing("footerTerms")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
