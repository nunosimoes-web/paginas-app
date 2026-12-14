"use client";

import { useEffect, useRef } from "react";

// Só depois de abrir a página. O prefetch de um Link não conta.
export function Visit() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    void fetch("/api/track/terapeutas", {
      method: "POST",
      headers: { "X-Therapist-View": "1" },
      keepalive: true,
    }).catch(() => {});
  }, []);
  return null;
}
