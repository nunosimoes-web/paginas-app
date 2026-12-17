import { ContactText } from "@/components/ContactText";
import { seesNewExperience } from "@/lib/audience";
import { PublicCount } from "@/components/PublicCount";
import { plusFaq } from "./plus-faq";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PublicHeader } from "@/components/PublicHeader";
import { Card, PageHeader, styles } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { isFounder, subscriptionAction } from "@/lib/plan";
import { stripeConfigured } from "@/lib/stripe";
import { Link } from "@/i18n/navigation";
import { FreeStartLink, PricingActions } from "@/components/PricingActions";
import { syncCheckoutSession } from "@/lib/stripe-sync";
import { isCanonicalDeploy } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  return {
    title: t("title"), description: t("intro"),
    ...(!isCanonicalDeploy() ? { robots: { index: false, follow: false } } : {}),
  };
}

type Tier = {
  key: "free" | "plus";
  name: string;
  tagline: string;
  price: string;
  priceYear?: string;
  perLabel: string;
  items: string[];
  highlight?: boolean;
};

type Faq = { q: string; a: string };

function PlanComparison({ en, free, plus, perYear }: {
  en: boolean;
  free: Tier;
  plus: Tier;
  perYear: string;
}) {
  const yes = en ? "Yes" : "Sim";
  const no = en ? "No" : "Não";
  const rows = [
    [en ? "Daily reading" : "Leitura diária", yes, yes],
    [en ? "Private journal and mood check-in" : "Diário privado e registo de humor", yes, yes],
    [en ? "Body map" : "Mapa do corpo", yes, yes],
    [en ? "21-day journeys" : "Percursos de 21 dias", no, yes],
    [en ? "Journal export to PDF" : "Exportação do diário em PDF", no, yes],
    [en ? "Weekly journal summary" : "Resumo semanal do diário", no, yes],
    [en ? "Body journal and 30-day summary" : "Diário do corpo e resumo de 30 dias", no, yes],
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-6 pb-10">
      <table className="w-full table-fixed text-left text-sm text-ink">
        <caption className="pb-4 text-left font-serif text-2xl">
          {en ? "Free vs Plus" : "Grátis vs Plus"}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-[45%] py-3">{en ? "Plan" : "Plano"}</th>
            <th scope="col" className="w-1/5">{free.name}</th>
            <th scope="col">{plus.name}</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-line">
            <th scope="row" className="py-3 font-medium">{en ? "Price" : "Preço"}</th>
            <td>{free.price}</td>
            <td>{plus.price}{plus.perLabel}<br />{plus.priceYear}{perYear}</td>
          </tr>
          {rows.map(([label, freeValue, plusValue]) => (
            <tr key={label} className="border-t border-line">
              <th scope="row" className="py-3 pr-3 font-medium">{label}</th>
              <td>{freeValue}</td>
              <td>{plusValue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function PrecosPage({
  params,
  searchParams,
}: PageProps<"/[locale]/precos">) {
  const { locale } = await params;
  const t = await getTranslations("pricing");
  let user = await getCurrentUser();
  const canCheckout = stripeConfigured();
  const sp = await searchParams;
  let confirmed = false;
  if (user && !isFounder(user) && canCheckout && sp?.status === "ok" && typeof sp.session_id === "string") {
    try {
      confirmed = await syncCheckoutSession(sp.session_id, user.id);
      if (confirmed) user = await getCurrentUser();
    } catch (error) {
      console.error("[precos] sync checkout", error);
    }
  }

  const founder = user ? isFounder(user) : false;
  const plusAction = subscriptionAction(
    user?.stripeSubscriptionId ? { status: user.stripeSubscriptionStatus } : null,
  );
  const allTiers: Tier[] = [
    {
      key: "free",
      name: t("free.name"),
      tagline: t("free.tagline"),
      price: t("free.price"),
      perLabel: "",
      items: (t.raw("free.items") as string[]) ?? [],
    },
    {
      key: "plus",
      name: t("plus.name"),
      tagline: t("plus.tagline"),
      price: t("plus.price"),
      priceYear: t("plus.priceYear"),
      perLabel: t("perMonth"),
      items: (t.raw("plus.items") as string[]) ?? [],
      highlight: true,
    },
  ];
  // Regra fixa: founder (amigos) nunca vê preços.
  const tiers = founder ? [] : allTiers;
  const faq = founder ? [] : [
    ...plusFaq[locale === "en" ? "en" : "pt-PT"],
    ...(t.raw("faq") as Faq[]),
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <PublicHeader />
      {seesNewExperience(user) && <PublicCount event="precos_view" />}
      <main className="flex-1">
        <section className="border-b border-line">
          <div className="mx-auto w-full max-w-5xl px-6 py-14">
            <PageHeader kicker={t("kicker")} title={t("title")} subtitle={t(founder ? "intro" : "offerIntro")} />
          </div>
        </section>

        {confirmed ? (
          <section className="border-b border-line">
            <div className="mx-auto w-full max-w-5xl px-6 py-6">
              <Card className="p-5">
                <p className="text-ink">{locale === "en" ? "Payment confirmed. Your purchase is available." : "Pagamento confirmado. A tua compra está disponível."}</p>
                <Link href="/today" className={`${styles.btnPrimary} mt-3 w-fit`}>
                  {locale === "en" ? "Open Mindwink" : "Abrir o Mindwink"}
                </Link>
              </Card>
            </div>
          </section>
        ) : null}

        {founder ? (
          <section className="border-b border-line">
            <div className="mx-auto w-full max-w-5xl px-6 py-10">
              <Card className="space-y-2 p-6">
                <h2 className="font-serif text-xl text-ink">{t("founderTitle")}</h2>
                <p className="text-muted">{t("founderBody")}</p>
              </Card>
            </div>
          </section>
        ) : null}

        {founder ? null : (
        <section className="border-b border-line">
          <div className="mx-auto grid w-full max-w-5xl gap-6 px-6 py-12 sm:grid-cols-2">
            {tiers.map((tier) => (
              <Card
                key={tier.key}
                className={`flex h-full flex-col justify-between p-6 ${
                  tier.highlight ? "ring-1 ring-accent" : ""
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <h3 id={tier.key} className="font-serif text-xl text-ink">{tier.name}</h3>
                    <p className="text-sm text-muted">{tier.tagline}</p>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif text-3xl text-ink">
                      {tier.price}
                    </span>
                    <span className="text-xs text-muted">{tier.perLabel}</span>
                  </div>
                  {tier.priceYear ? (
                    <p className="text-xs text-muted">
                      {tier.priceYear}
                      {t("perYear")}
                    </p>
                  ) : null}
                  <ul className="space-y-2 text-sm text-ink">
                    {tier.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          aria-hidden
                          className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent-strong"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5">
                  {tier.key === "free" ? (
                    user ? (
                      <Link href="/today" className={styles.btnGhost}>
                        Mindwink
                      </Link>
                    ) : (
                      <FreeStartLink locale={locale} />
                    )
                  ) : !canCheckout && plusAction !== "subscribe" ? (
                    <Link href="/settings" className={styles.btnGhost}>
                      {locale === "en" ? "Manage your existing subscription" : "Gerir a subscrição existente"}
                    </Link>
                  ) : canCheckout ? (
                    <PricingActions
                      plan="plus_month"
                      action={plusAction}
                      planYear="plus_year"
                      countIntent={seesNewExperience(user)}
                      locale={locale}
                      subscribeLabel={t("subscribe")}
                      requireLogin={!user}
                    />
                  ) : (
                    <div className="space-y-1">
                      <span className="inline-flex items-center rounded-full border border-line px-3 py-1 text-xs text-muted">
                        {t("comingSoon")}
                      </span>
                      <p className="text-xs text-muted">
                        {t("comingSoonHelp")}
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
          <p className="mx-auto w-full max-w-5xl px-6 pb-10 text-xs leading-relaxed text-muted">
            {t("priceNote")}
          </p>
          <PlanComparison en={locale === "en"} free={allTiers[0]} plus={allTiers[1]} perYear={t("perYear")} />
        </section>

        )}

        {founder ? null : (
        <section className="border-b border-line bg-surface/40">
          <div className="mx-auto w-full max-w-5xl px-6 py-12">
            <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-serif text-lg text-ink">
                  {t("body.reportName")}
                </h3>
                <p className="text-sm text-muted">{t("body.reportTagline")}</p>
                <p className="mt-2 font-serif text-2xl text-ink">
                  {t("body.reportPrice")}{" "}
                  <span className="text-xs text-muted">{t("oneOff")}</span>
                </p>
              </div>
              {founder ? (
                <p className="text-sm text-muted">—</p>
              ) : canCheckout ? (
                <PricingActions
                  plan="body_report"
                  locale={locale}
                  subscribeLabel={t("buyReport")}
                  requireLogin={!user}
                />
              ) : (
                <span className="rounded-full border border-line px-3 py-1 text-xs text-muted">
                  {t("comingSoon")}
                </span>
              )}
            </Card>
          </div>
        </section>
        )}

        {faq.length > 0 ? (
          <section className="border-b border-line">
            <div className="mx-auto w-full max-w-3xl space-y-5 px-6 py-12">
              <h2 className="font-serif text-2xl text-ink">{t("faqTitle")}</h2>
              <div className="space-y-3">
                {faq.map((item) => (
                  <details key={item.q} className="rounded-2xl border border-line p-5">
                    <summary className="cursor-pointer font-serif text-lg text-ink">{item.q}</summary>
                    <p className="mt-2 text-sm leading-relaxed text-muted"><ContactText text={item.a} /></p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section>
          <div className="mx-auto w-full max-w-5xl px-6 py-14">
            <div className="rounded-2xl border border-clay/25 bg-clay/5 p-6">
              <h3 className="font-serif text-lg text-ink">{t("safetyTitle")}</h3>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
                {t("safetyBody")}
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-7 text-sm text-muted">
          <span>{t("safety")}</span>
          <span className="flex gap-4">
            <Link href="/privacy" className="hover:text-ink">
              {locale === "en" ? "Privacy" : "Privacidade"}
            </Link>
            <Link href="/terms" className="hover:text-ink">
              {locale === "en" ? "Terms" : "Termos"}
            </Link>
            <a
              href="https://www.livroreclamacoes.pt/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-ink"
            >
              {t("complaintsBook")}
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
