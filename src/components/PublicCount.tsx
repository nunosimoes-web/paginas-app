"use client";

import { useEffect, useRef } from "react";
import { LandingOrigin } from "@/components/LandingOrigin";
import type { FichaSlug } from "@/lib/fichas";

type Registration = "register_interact" | "register_solved" | "register_submit_success" | "register_submit_error" | "register_fallback_shown" | "register_fallback_submit";
type View = `journal_${"pt" | "en"}_view` | "view" | "register_open" | "precos_view" | "terapeutas_view" | "ano_novo_view";
type Intent = "terapeutas_plus_click" | "terapeutas_guia_click" | `journal_${"pt" | "en"}_${"register" | "plus"}` | "entry_click" | "subscribe_month_click" | "subscribe_year_click" | "subscribe_register_click" | "ano_novo_register" | Ficha;

type Ficha = `ficha_download_${FichaSlug}`;

// Campanha «Perguntas para fazer a dois» (brief 1725), rascunho.
type Namorados = "namorados_view" | "namorados_register";

export function countPublic(event: View | Intent | Registration | Namorados) {
  try {
    if (location.origin !== "https://mindwink.cognixhub.com" ||
        localStorage.getItem("cognixhub.mindwink.statistics-disabled") === "1") return;
    const qa = new URLSearchParams(location.search).get("qa") === "1";
    void fetch("https://metrics.cognixhub.com/v1/count" + (qa ? "?qa=1" : ""), {
      method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
      keepalive: true, headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ project: "mindwink", event }),
    }).catch(() => {});
  } catch {
    // Storage and network failures must never block checkout.
  }
}

export function PublicCount({ event }: { event: View | "namorados_view" }) {
  const last = useRef<View | "namorados_view" | null>(null);
  useEffect(() => {
    if (last.current === event) return;
    last.current = event;
    countPublic(event);
  }, [event]);
  return <LandingOrigin />;
}
