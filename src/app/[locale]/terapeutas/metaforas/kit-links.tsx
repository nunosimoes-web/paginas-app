"use client";

import { countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { THERAPIST_PROFILE } from "@/lib/entry";
import { KIT_PDF_PATH, KIT_UTM } from "@/lib/metaforas-kit";

/** Descarga direta, sem registo. Conta o clique no contador público sem cookies. */
export function KitDownloadLink({ label }: { label: string }) {
  return (
    <a
      href={KIT_PDF_PATH}
      download
      className={styles.btnPrimary}
      onClick={() => countPublic("kit_metaforas_download")}
    >
      {label}
    </a>
  );
}

/** Criar conta de terapeuta, com a origem «kit / metaforas» no endereço. */
export function KitAccountLink({ label }: { label: string }) {
  return (
    <Link
      href={{ pathname: "/register", query: { perfil: THERAPIST_PROFILE, ...KIT_UTM } }}
      className={styles.btnPrimary}
      onClick={() => countPublic("kit_metaforas_register_click")}
    >
      {label}
    </Link>
  );
}
