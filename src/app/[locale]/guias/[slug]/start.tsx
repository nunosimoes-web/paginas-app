"use client";

import { PublicCount, countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";

export function GuideStart({ href }: { href: string }) {
  return <>
    <PublicCount event="view" />
    <a className={styles.btnPrimary} href={href} onClick={() => countPublic("entry_click")}>Começar grátis</a>
  </>;
}

export function JournalLinks({ lang, start, plus, slug }: {
  lang: "pt" | "en"; start: string; plus: string; slug: string;
}) {
  const prefix = lang === "en" ? "/en" : "";
  const query = new URLSearchParams({ utm_source: "mindwink", utm_medium: "internal", utm_campaign: "guias", utm_content: slug });
  return <div className="flex flex-wrap items-center gap-5 pt-4">
    <PublicCount event={`journal_${lang}_view`} />
    <a className={styles.btnPrimary} href={prefix + "/register?perfil=terapeuta&" + query}
      onClick={() => countPublic(`journal_${lang}_register`)}>{start}</a>
    <a className="text-accent-strong underline" href={prefix + "/precos?" + query}
      onClick={() => countPublic(`journal_${lang}_plus`)}>{plus}</a>
  </div>;
}
