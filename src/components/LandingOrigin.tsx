"use client";

import { useEffect } from "react";
import { registrationOrigin } from "@/lib/registration-origin";

const key = "mindwink.registration-origin";

function referrerHost() {
  try {
    const url = new URL(document.referrer);
    if (/^https?:$/.test(url.protocol) && url.origin !== location.origin) {
      return url.hostname.replace(/^www\./, "");
    }
  } catch { /* Sem referência válida. */ }
  return null;
}

export function clearOrigin() {
  try { sessionStorage.removeItem(key); } catch { /* Armazenamento indisponível. */ }
}

// Primeira campanha reconhecida no separador. Um CTA interno pode preencher
// uma campanha ausente, mas nunca substituir a da ponte ou o domínio inicial.
export function readOrigin() {
  const params = new URLSearchParams(location.search);
  const current = registrationOrigin({
    utmSource: params.get("utm_source"),
    utmMedium: params.get("utm_medium"),
    utmCampaign: params.get("utm_campaign"),
    landingReferrer: referrerHost(),
  });
  try {
    if (localStorage.getItem("cognixhub.mindwink.statistics-disabled") === "1") {
      clearOrigin();
      return null;
    }
    const first = registrationOrigin(JSON.parse(sessionStorage.getItem(key) ?? "null"));
    if (first.utmSource || first.utmMedium || first.utmCampaign) return first;
    return { ...current, landingReferrer: first.landingReferrer ?? current.landingReferrer };
  } catch {
    return current;
  }
}

export function LandingOrigin() {
  useEffect(() => {
    const origin = readOrigin();
    if (origin && Object.values(origin).some(Boolean)) {
      try { sessionStorage.setItem(key, JSON.stringify(origin)); } catch { /* Opcional. */ }
    }
  }, []);
  return null;
}
