"use client";

import { countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { attributionQuery, type Attribution } from "@/lib/attribution";

/** Entrada para o registo: leva a campanha (já validada no servidor) até à conta. */
export function RegisterCta({ label, attribution }: { label: string; attribution: Attribution }) {
  return (
    <Link
      href={{ pathname: "/register", query: attributionQuery(attribution) }}
      className={styles.btnPrimary}
      onClick={() => {
        countPublic("entry_click");
        countPublic("diaspora_cta_click");
      }}
    >
      {label}
    </Link>
  );
}
