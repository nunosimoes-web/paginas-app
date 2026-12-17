"use client";

import { countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { THERAPIST_PROFILE } from "@/lib/entry";

export function RegisterLink({ label }: { label: string }) {
  return (
    <Link
      href={{ pathname: "/register", query: { perfil: THERAPIST_PROFILE } }}
      className={styles.btnPrimary}
      onClick={() => {
        countPublic("entry_click");
        countPublic("therapist_click");
      }}
    >
      {label}
    </Link>
  );
}
