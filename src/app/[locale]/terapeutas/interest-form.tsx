"use client";
import { useState, type FormEvent } from "react";
import { BotCheck, BotTrap } from "@/components/BotCheck";
import { styles } from "@/components/ui";
import {
  PRACTICES, PROFESSIONS, consentText, practiceLabel, professionLabel,
} from "@/lib/therapist-interest";

export function InterestForm({ sitekey, locale, source }: { sitekey: string; locale: "pt-PT" | "en"; source: string }) {
  const en = locale === "en";
  const [token, setToken] = useState(""); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const [resetKey, setResetKey] = useState(0);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!token || busy) return;
    setBusy(true); setError("");
    try {
      const form = new FormData(event.currentTarget); form.set("cf-turnstile-response", token);
      const response = await fetch("/api/terapeutas/interesse", { method: "POST", body: form, headers: { Accept: "application/json" } });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(response.status === 429 ? "rate" : response.status === 400 ? "invalid" : "verification");
      window.location.assign(result.redirectTo);
    } catch (cause) {
      const kind = cause instanceof Error ? cause.message : "";
      setError(kind === "rate"
        ? (en ? "Please wait a few minutes before trying again." : "Espera alguns minutos antes de tentares novamente.")
        : kind === "invalid"
          ? (en ? "Please check the fields and try again." : "Confirma os campos e tenta novamente.")
          : (en ? "We couldn't send this. Please try again, or email hello@mindwink.cognixhub.com." : "Não foi possível enviar. Tenta novamente ou escreve para hello@mindwink.cognixhub.com."));
    } finally { setBusy(false); setToken(""); setResetKey(n => n + 1); }
  }
  return <form onSubmit={submit} className="space-y-4" aria-describedby="interest-consent">
    <input type="hidden" name="locale" value={locale} />
    <input type="hidden" name="src" value={source} />
    <div className="space-y-1.5">
      <label htmlFor="ti-name" className={styles.label}>{en ? "Name" : "Nome"}</label>
      <input id="ti-name" name="name" required minLength={2} maxLength={100} autoComplete="name" className={styles.input} />
    </div>
    <div className="space-y-1.5">
      <label htmlFor="ti-profession" className={styles.label}>{en ? "Profession" : "Profissão"}</label>
      <select id="ti-profession" name="profession" required defaultValue="" className={styles.input}>
        <option value="" disabled>{en ? "Choose one" : "Escolhe uma"}</option>
        {PROFESSIONS.map(p => <option key={p} value={p}>{professionLabel[locale][p]}</option>)}
      </select>
    </div>
    <div className="space-y-1.5">
      <label htmlFor="ti-order" className={styles.label}>{en ? "Professional registration number (optional)" : "Número de cédula (opcional)"}</label>
      <input id="ti-order" name="orderNumber" maxLength={20} autoComplete="off" className={styles.input} />
    </div>
    <div className="space-y-1.5">
      <label htmlFor="ti-email" className={styles.label}>Email</label>
      <input id="ti-email" name="email" type="email" required maxLength={200} autoComplete="email" className={styles.input} />
    </div>
    <fieldset className="space-y-1.5">
      <legend className={styles.label}>{en ? "How do you work?" : "Como trabalhas?"}</legend>
      {PRACTICES.map((p, i) => <label key={p} className="flex items-center gap-2 text-sm text-ink">
        <input type="radio" name="practice" value={p} required={i === 0} />{practiceLabel[locale][p]}
      </label>)}
    </fieldset>
    <label id="interest-consent" className="flex items-start gap-2 text-sm leading-relaxed text-ink">
      <input type="checkbox" name="consent" required className="mt-1" />
      <span>{consentText[locale]}</span>
    </label>
    <BotTrap /><BotCheck sitekey={sitekey} action="therapist_interest" locale={locale} onToken={setToken} resetKey={resetKey} />
    {!sitekey ? <p role="alert" className="text-sm text-clay">{en ? "Please contact" : "Contacta"} <a href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a></p> : null}
    {error ? <p role="alert" className="text-sm text-clay">{error}</p> : null}
    <button type="submit" disabled={busy || !token} className={`${styles.btnPrimary} w-full sm:w-auto`}>
      {busy ? (en ? "Sending…" : "A enviar…") : (en ? "Request early access" : "Pedir acesso antecipado")}
    </button>
  </form>;
}
