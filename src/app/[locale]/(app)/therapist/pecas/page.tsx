import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { pickText } from "@/lib/content";
import { isFounderAccount } from "@/lib/audience";
import { Card, PageHeader } from "@/components/ui";

// «Peças por tema» — só leitura, para contas de terapeuta.
// O terapeuta lê o que o cliente pode receber antes de semear um tema.
// Esta página só consulta temas e peças: nunca lê ligações, entregas, diário,
// humor ou qualquer dado de clientes.
// Regra dos amigos: contas que já existiam não veem nada novo (voltam a /therapist).

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("therapistPieces");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default async function TherapistPiecesPage({
  params,
  searchParams,
}: PageProps<"/[locale]/therapist/pecas">) {
  const { locale } = await params;
  const user = await requireOnboardedUser(locale);
  if (user.role !== "THERAPIST") redirect({ href: "/today", locale });
  if (isFounderAccount(user)) redirect({ href: "/therapist", locale });

  const activeLocale = await getLocale();
  const t = await getTranslations("therapistPieces");
  const pt = await getTranslations("pieceType");

  const [themes, pieces] = await Promise.all([
    prisma.theme.findMany({ orderBy: { slug: "asc" } }),
    prisma.contentPiece.findMany({
      where: { themeId: { not: null } },
      orderBy: [{ day: "asc" }],
      select: { id: true, themeId: true, type: true, bodyI18n: true },
    }),
  ]);

  const groups = themes
    .map((th) => ({
      slug: th.slug,
      name: pickText(th.nameI18n, activeLocale),
      pieces: pieces.filter((p) => p.themeId === th.id),
    }))
    .filter((g) => g.pieces.length > 0);

  const sp = await searchParams;
  const wanted = typeof sp?.tema === "string" ? sp.tema : undefined;
  const selected = groups.find((g) => g.slug === wanted) ?? groups[0];

  return (
    <div className="space-y-7">
      <Link
        href="/therapist"
        className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
      >
        ← {t("back")}
      </Link>

      <PageHeader kicker={t("kicker")} title={t("title")} subtitle={t("subtitle")} />

      <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
        {t("readOnlyNote")}
      </p>

      {!selected ? (
        <p className="text-sm text-muted">{t("empty")}</p>
      ) : (
        <>
          <nav aria-label={t("themesLabel")}>
            <p className="text-xs tracking-wide text-muted uppercase">
              {t("themesLabel")}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {groups.map((g) => {
                const current = g.slug === selected.slug;
                return (
                  <li key={g.slug}>
                    <Link
                      href={`/therapist/pecas?tema=${encodeURIComponent(g.slug)}`}
                      aria-current={current ? "page" : undefined}
                      className={
                        current
                          ? "inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent-soft px-3 py-1.5 text-sm text-ink"
                          : "inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted transition hover:border-accent hover:text-ink"
                      }
                    >
                      {g.name}
                      <span className="text-xs text-muted/70">{g.pieces.length}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <section className="space-y-4" aria-labelledby="pecas-tema">
            <h2 id="pecas-tema" className="font-serif text-xl text-ink">
              {selected.name}{" "}
              <span className="text-sm font-normal text-muted">
                {t("count", { count: selected.pieces.length })}
              </span>
            </h2>
            <ul className="space-y-3">
              {selected.pieces.map((p) => (
                <Card as="li" key={p.id} className="space-y-2 p-5">
                  <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] tracking-[0.08em] text-accent-strong uppercase">
                    {pt(p.type)}
                  </span>
                  <p className="font-serif leading-relaxed whitespace-pre-line text-ink">
                    {pickText(p.bodyI18n, activeLocale)}
                  </p>
                </Card>
              ))}
            </ul>
          </section>
        </>
      )}

      <p className="text-xs text-muted">{t("reviewNote")}</p>
    </div>
  );
}
