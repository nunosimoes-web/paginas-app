"use client";

import { useEffect, useRef } from "react";

/** Conta uma vez por carregamento que o formulário de registo foi mesmo aberto num browser. */
export function RegisterView({ therapist }: { therapist: boolean }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    try {
      if (localStorage.getItem("cognixhub.mindwink.statistics-disabled") === "1") return;
      const headers: Record<string, string> = { "X-Register-Event": therapist ? "view_therapist" : "view" };
      if (new URLSearchParams(location.search).get("qa") === "1") headers["X-Mindwink-QA"] = "1";
      void fetch("/api/track/register", { method: "POST", keepalive: true, headers }).catch(() => {});
    } catch {
      // contar nunca bloqueia o formulário
    }
  }, [therapist]);
  return null;
}
