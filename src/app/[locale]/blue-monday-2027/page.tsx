import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { CrisisContacts } from "@/components/CrisisContacts";
import { styles } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { campaignView, copyFor, registerHref } from "@/lib/blue-monday-2027";

// Rascunho: nunca indexável, em nenhum domínio, enquanto o Nuno não publicar.
// Para publicar: remover `robots` daqui e acrescentar o caminho ao sitemap (PR à parte).
export async function generateMetadata(): Promise<Metadata> {
  const c = copyFor(await getLocale());
  return { title: c.title, description: c.description, robots: { index: false, follow: false } };
}

export default async function BlueMonday2027Page() {
  const locale = await getLocale();
  const c = copyFor(locale);

  const user = await getCurrentUser();
  const view = campaignView(user);
  // Amigos (founder): sem conteúdo, sem mensagem. Voltam à app.
  if (view === "redirect") redirect({ href: "/today", locale });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-5xl items-center px-6 py-4">
          <Link href="/" className="font-serif text-lg font-medium text-accent-strong">Mindwink</Link>
        </div>
      </header>
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div aria-hidden className="dawn pointer-events-none absolute inset-x-0 top-0 h-3/4" />
          <div className="rise relative mx-auto w-full max-w-3xl space-y-6 px-6 py-12 sm:py-20">
            <p className="font-serif text-sm tracking-wide text-accent-strong">{c.eyebrow}</p>
            <h1 className="font-serif text-4xl leading-[1.13] text-ink sm:text-5xl">{c.h1}</h1>
            <p className="max-w-2xl text-lg leading-relaxed text-muted">{c.lead}</p>

            <section aria-labelledby="mito" className="max-w-2xl space-y-3">
              <h2 id="mito" className="font-serif text-2xl text-ink">{c.mythTitle}</h2>
              {c.myth.map((p) => (
                <p key={p} className="leading-relaxed text-muted">{p}</p>
              ))}
            </section>

            <section
              aria-labelledby="exercicio"
              className="rounded-2xl border border-line bg-surface p-7 shadow-[0_18px_50px_-16px_rgba(47,43,38,0.22)]"
            >
              <h2 id="exercicio" className="text-sm font-medium text-ink">{c.exerciseTitle}</h2>
              <p className="mt-1 text-sm text-muted">{c.exerciseIntro}</p>
              <p className="mt-5 font-serif text-2xl leading-relaxed text-ink">{c.exerciseText}</p>
              <div className="mt-5 space-y-2 border-t border-line pt-4">
                {view === "member" ? (
                  <Link href="/today" className={styles.btnPrimary}>{c.ctaMember}</Link>
                ) : (
                  <Link href={registerHref()} className={styles.btnPrimary}>{c.cta}</Link>
                )}
                <p className="text-xs text-muted">{c.ctaNote}</p>
              </div>
            </section>
          </div>
        </section>
        <section className="mx-auto w-full max-w-3xl space-y-4 px-6 pb-16">
          <p className="text-sm leading-relaxed text-muted">{c.disclaimer}</p>
          <CrisisContacts />
          <p className="text-xs leading-relaxed text-muted">
            {c.sourcesTitle}:{" "}
            {c.sources.map((s, i) => (
              <span key={s.href}>
                {i > 0 ? " · " : ""}
                <a href={s.href} lang={s.lang} rel="noopener noreferrer" className="underline underline-offset-2">
                  {s.name}
                </a>{" "}
                ({s.date})
              </span>
            ))}
          </p>
        </section>
      </main>
    </div>
  );
}
