"use client";

import { PublicCount, countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";

export function GuideStart({ href }: { href: string }) {
  return <>
    <PublicCount event="view" />
    <a className={styles.btnPrimary} href={href} onClick={() => countPublic("entry_click")}>Começar grátis</a>
  </>;
}
