"use client";

import { type ReactNode, useRef, useState } from "react";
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
  const opening = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"expired" | "retry" | null>(null);

  async function open() {
    // Dois cliques podem chegar antes de o React desativar o botão.
    if (expiredSession && opening.current) return;
    opening.current = true;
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
      opening.current = false;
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
