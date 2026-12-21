"use client";

import { countPublic } from "@/components/PublicCount";
import { styles } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { THERAPIST_PROFILE } from "@/lib/entry";

export function RegisterLink({ label, acquisition = false }: { label: string; acquisition?: boolean }) {
  const query = acquisition
    ? { perfil: THERAPIST_PROFILE, utm_source: "terapeutas", utm_medium: "internal", utm_campaign: "therapist_acquisition" }
    : { perfil: THERAPIST_PROFILE };
  return (
    <Link
      href={{ pathname: "/register", query }}
      className={styles.btnPrimary}
      onClick={() => countPublic("entry_click")}
    >
      {label}
    </Link>
  );
}

export function JournalLink({ qa }: { qa: boolean }) {
  return (
    <p className="text-sm leading-relaxed text-ink">
      Como propor um diário sem pedir à pessoa que mostre o que escreveu?{" "}
      <Link
        className="font-medium text-accent-strong underline underline-offset-4"
        href={`/guias/diario-entre-sessoes-de-terapia?utm_source=terapeutas&utm_medium=internal&utm_campaign=diario_entre_sessoes${qa ? "&qa=1" : ""}`}
        onClick={() => countPublic("terapeutas_guia_click")}
      >
        Ler o guia sobre o diário entre sessões
      </Link>
    </p>
  );
}

export function PlusLink({ qa, children }: { qa: boolean; children: string }) {
  return (
    <Link
      className="font-medium text-accent-strong underline underline-offset-4"
      href={qa ? "/precos?qa=1" : "/precos"}
      onClick={() => countPublic("terapeutas_plus_click")}
    >
      {children}
    </Link>
  );
}
