"use client";

import { useEffect, useRef } from "react";

type View = "precos_view" | "terapeutas_view";
type Intent = "subscribe_month_click" | "subscribe_year_click" | "subscribe_register_click";

export function countPublic(event: View | Intent) {
  try {
    if (location.origin !== "https://mindwink.cognixhub.com" ||
        localStorage.getItem("cognixhub.mindwink.statistics-disabled") === "1") return;
    void fetch("https://metrics.cognixhub.com/v1/count", {
      method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
      keepalive: true, headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ project: "mindwink", event }),
    }).catch(() => {});
  } catch {
    // Storage and network failures must never block checkout.
  }
}

export function PublicCount({ event }: { event: View }) {
  const last = useRef<View | null>(null);
  useEffect(() => {
    if (last.current === event) return;
    last.current = event;
    countPublic(event);
  }, [event]);
  return null;
}
