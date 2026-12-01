"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { unlinkTherapist } from "@/app/[locale]/(app)/settings/actions";
import { styles } from "@/components/ui";

/**
 * Definições → «O teu terapeuta»: uma ligação ativa. Desligar pede uma
 * confirmação (como apagar a conta) e não envia nada a ninguém. Depois de
 * desligar, o item inteiro passa a mostrar só a confirmação.
 */
export function TherapistLinkItem({
  linkId,
  name,
}: {
  linkId: string;
  name: string;
}) {
  const t = useTranslations("settings");
  const c = useTranslations("common");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUnlink() {
    setBusy(true);
    setError(null);
    try {
      const r = await unlinkTherapist({ linkId });
      if (!("ok" in r)) {
        setError(c("somethingWrong"));
        setBusy(false);
        return;
      }
      setDone(true);
    } catch {
      setError(c("somethingWrong"));
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="text-sm text-ink">
        {t("therapistUnlinked", { name })}
      </p>
    );
  }

  const intro = (
    <>
      <p className="text-sm text-ink">{t("therapistLinked", { name })}</p>
      <p className="text-sm text-muted">{t("therapistSees", { name })}</p>
    </>
  );

  if (!confirming) {
    return (
      <div className="space-y-3">
        {intro}
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={`${styles.btnGhost} w-fit`}
        >
          {t("therapistUnlink")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {intro}
      <p className="text-sm text-ink">{t("therapistUnlinkConfirm", { name })}</p>
      {error ? (
        <p role="alert" className="text-sm text-clay">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={handleUnlink}
          className={styles.btnPrimary}
        >
          {busy ? c("loading") : t("therapistUnlinkYes")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirming(false)}
          className={styles.btnGhost}
        >
          {c("cancel")}
        </button>
      </div>
    </div>
  );
}
