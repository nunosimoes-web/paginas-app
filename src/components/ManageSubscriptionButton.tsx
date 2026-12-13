"use client";

import { type ReactNode, useState } from "react";
import { styles } from "./ui";

/** Abre o portal de cliente da Stripe (cancelar, mudar cartão, ver faturas). */
export function ManageSubscriptionButton({
  locale,
  label,
  errorLabel,
  expiredSession,
}: {
  locale: string;
  label: string;
  errorLabel: string;
  expiredSession?: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"expired" | "retry" | null>(null);

  async function open() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      if (res.status === 401 && expiredSession) {
        setError("expired");
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { url?: string };
      if (res.ok && body.url) {
        window.location.href = body.url;
        return;
      }
      setError("retry");
    } catch {
      setError("retry");
    } finally {
      setPending(false);
    }
  }

  if (error === "expired" && expiredSession) return expiredSession;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={`${styles.btnGhost} w-fit`} onClick={open} disabled={pending}>
        {pending ? "…" : label}
      </button>
      {error ? <span className="text-sm text-clay">{errorLabel}</span> : null}
    </div>
  );
}
