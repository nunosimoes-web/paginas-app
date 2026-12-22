"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { connectWithCode } from "@/app/[locale]/(app)/connect/actions";
import { Link } from "@/i18n/navigation";
import { styles } from "@/components/ui";
import { therapistConsentText, type TherapistConsentPreview } from "@/legal/consents/therapist-link-v1";

export function TherapistConsentForm({ preview, onBack, onConnected }: {
  preview: TherapistConsentPreview;
  onBack: () => void;
  onConnected: (pioneerUntil?: string) => void;
}) {
  const text = therapistConsentText[preview.locale];
  const t = useTranslations("connect");
  const c = useTranslations("common");
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!accepted || pending) return;
    setError(false);
    startTransition(async () => {
      try {
        const result = await connectWithCode({
          code: preview.code,
          consent: {
            accepted: true, linkId: preview.linkId, therapistId: preview.therapistId,
            locale: preview.locale, textVersion: preview.textVersion,
          },
        });
        if ("ok" in result) onConnected(result.pioneerUntil);
        else setError(true);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <form onSubmit={submit} className={`${styles.card} space-y-4 p-7`}>
      <h2 ref={heading} tabIndex={-1} className="font-serif text-xl text-ink">{text.title}</h2>
      <p className="break-words font-medium text-ink">{preview.therapistName}</p>
      <p className="text-sm text-muted">{text.introduction}</p>
      <p className="text-sm text-muted">{text.visible}</p>
      <p className="text-sm font-medium text-ink">{text.private}</p>
      <p className="text-sm text-muted">{text.withdrawal}</p>
      <p className="text-sm text-muted">{text.proof}</p>
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" required checked={accepted} disabled={pending}
          onChange={(e) => setAccepted(e.target.checked)} className="mt-1 shrink-0" />
        <span className="min-w-0 break-words">{text.checkbox.replace("{name}", preview.therapistName)}</span>
      </label>
      {error ? <p role="alert" className="text-sm text-clay">{t("consentError")}</p> : null}
      <div className="flex flex-col items-start gap-3">
        <button type="submit" disabled={!accepted || pending} className={styles.btnPrimary}>
          {pending ? c("loading") : text.accept}
        </button>
        {!pending ? <Link href="/today" className={`${styles.btnGhost} whitespace-normal text-left`}>{text.decline}</Link> : null}
        <button type="button" disabled={pending} onClick={onBack} className="text-sm text-muted underline">{text.back}</button>
      </div>
    </form>
  );
}
