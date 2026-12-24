import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect, Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicCount } from "@/components/PublicCount";
import { Card, styles } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { isFounder } from "@/lib/plan";
import { CANONICAL_URL, isCanonicalDeploy } from "@/lib/site";
import { parseAttribution, DEFAULT_SOURCE } from "@/lib/attribution";
import { RegisterCta } from "./cta";
import { copy, SITE_PATH } from "./copy";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
    alternates: { canonical: CANONICAL_URL + SITE_PATH },
    // Só o domínio canónico é indexável; prévias e cópias locais ficam de fora.
    ...(isCanonicalDeploy() ? {} : { robots: { index: false, follow: false } }),
  };
}

const link = "font-medium text-accent-strong underline underline-offset-4";

export default async function LivingAbroadPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Página só em português de Portugal: a versão inglesa da app não a tem.
  if ((await getLocale()) !== "pt-PT") redirect({ href: SITE_PATH, locale: "pt-PT" });

  const t = await getTranslations("pricing");
  const user = await getCurrentUser().catch(() => null);
  // Regra fixa: as contas dos amigos (founder) não veem preços nem convites ao plano pago.
  const showPrices = !(user && isFounder(user));
  // Quem chega sem utm_source (pesquisa direta) conta como «pagina»; a campanha é sempre esta.
  const attribution = parseAttribution(await searchParams) ?? { source: DEFAULT_SOURCE, campaign: "diaspora" as const };
  const cta = user ? (
    <Link href="/today" className={styles.btnPrimary}>Abrir o Mindwink</Link>
  ) : (
    <RegisterCta label={copy.cta} attribution={attribution} />
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      <PublicCount event="diaspora_view" />
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div aria-hidden className="dawn pointer-events-none absolute inset-x-0 top-0 h-3/4" />
          <div className="rise relative mx-auto w-full max-w-3xl space-y-6 px-6 py-16 sm:py-24">
            <p className="font-serif text-sm tracking-wide text-accent-strong">{copy.kicker}</p>
            <h1 className="font-serif text-4xl leading-[1.13] text-ink">{copy.title}</h1>
            <p className="text-lg leading-relaxed text-muted">{copy.intro}</p>
            <div className="space-y-2">
              {cta}
              {user ? null : <p className="text-sm text-muted">{copy.ctaNote}</p>}
            </div>
          </div>
        </section>

        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto grid w-full max-w-3xl gap-10 px-6 py-14 sm:grid-cols-2">
            <div className="space-y-3">
              <h2 className="font-serif text-2xl text-ink">{copy.forWhoTitle}</h2>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed text-ink">
                {copy.forWho.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="font-serif text-2xl text-ink">{copy.whatTitle}</h2>
              <ul className="list-disc space-y-2 pl-5 leading-relaxed text-ink">
                {copy.what.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto w-full max-w-3xl space-y-4 px-6 py-14">
            <h2 className="font-serif text-2xl text-ink">{copy.notTitle}</h2>
            <p className="font-medium text-ink">{t("safetyTitle")}. {t("safetyBody")}</p>
            <ul className="list-disc space-y-2 pl-5 leading-relaxed text-ink">
              {copy.not.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        </section>

        <section id="ajuda" className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-14">
            <h2 className="font-serif text-2xl text-ink">{copy.helpTitle}</h2>
            <p className="leading-relaxed text-muted">{copy.helpIntro}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {copy.help.map((c) => (
                <Card key={c.country} as="section" className="space-y-2 p-5">
                  <h3 className="font-serif text-lg text-ink">{c.country}</h3>
                  <ul className="space-y-2 text-sm leading-relaxed text-ink">
                    {c.lines.map((l) => (
                      <li key={l.text}>
                        <a href={`tel:${l.tel}`} className={link}>{l.text}</a>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted">
                    Fonte:{" "}
                    <a href={c.source.url} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">{c.source.label}</a>
                    {"source2" in c && c.source2 ? (
                      <>
                        {", "}
                        <a href={c.source2.url} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">{c.source2.label}</a>
                      </>
                    ) : null}
                  </p>
                </Card>
              ))}
            </div>
            <p className="text-xs text-muted">{copy.helpChecked}</p>
          </div>
        </section>

        {showPrices ? (
          <section className="border-t border-line">
            <div className="mx-auto w-full max-w-3xl space-y-3 px-6 py-14">
              <h2 className="font-serif text-2xl text-ink">{copy.priceTitle}</h2>
              <p className="leading-relaxed text-ink">{copy.priceFree}</p>
              <p className="leading-relaxed text-ink">
                {t("plus.name")}: {t("plus.price")} /mês ou {t("plus.priceYear")} /ano. {t("plus.tagline")}
              </p>
              <p className="text-sm leading-relaxed text-muted">{t("priceNote")}</p>
              <p>
                <Link href="/precos" className={link}>{copy.priceLinkLabel}</Link>
              </p>
            </div>
          </section>
        ) : null}

        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto w-full max-w-3xl space-y-4 px-6 py-14">
            <h2 className="font-serif text-2xl text-ink">{copy.startTitle}</h2>
            <p className="leading-relaxed text-muted">{copy.startBody}</p>
            {cta}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-7 text-sm text-muted">
          <span>Mindwink</span>
          <span className="flex gap-4">
            <Link href="/support" className="hover:text-ink">Suporte</Link>
            <Link href="/privacy" className="hover:text-ink">Privacidade</Link>
            <Link href="/terms" className="hover:text-ink">Termos</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
