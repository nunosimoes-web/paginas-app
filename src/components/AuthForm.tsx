"use client";

import { countPublic, PublicCount } from "./PublicCount";
import { useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { emailSignupAllowed } from "@/lib/entry";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { styles } from "@/components/ui";
import { LandingOrigin, readOrigin, clearOrigin } from "./LandingOrigin";
import { BotCheck, BotTrap } from "./BotCheck";

type Mode = "login" | "register";

export function AuthForm({
  mode,
  sitekey,
  nextPath = "/today",
  entryParams = {},
  verifyEmail = false,
  emailFallbackEnabled = false,
}: {
  mode: Mode;
  sitekey: string;
  /** Caminho interno, calculado no servidor (lib/entry.ts). */
  nextPath?: string;
  entryParams?: Record<string, string>;
  /** Login page opened from the confirmation email (?verify=1): the link fragment is the proof. */
  verifyEmail?: boolean;
  emailFallbackEnabled?: boolean;
}) {
  const t = useTranslations("auth");
  const c = useTranslations("common");
  const locale = useLocale();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [botToken, setBotToken] = useState("");
  // The human check did not finish (phone, in-app browser, blocked script): sign up by email confirmation.
  const [fallback, setFallback] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const interacted = useRef(false);
  const solved = useRef(false);

  function firstInteraction() {
    if (mode !== "register" || interacted.current) return;
    interacted.current = true;
    countPublic("register_interact");
  }

  useEffect(() => {
    if (mode !== "register" || !botToken || solved.current) return;
    solved.current = true;
    countPublic("register_solved");
  }, [mode, botToken]);

  const allowEmail = mode === "register" && emailFallbackEnabled && emailSignupAllowed(entryParams);
  const useFallback = allowEmail && !botToken && fallback;
  const waitingForCheck = mode === "register" && !botToken && !useFallback;
  const shownFallback = useRef(false);
  useEffect(() => {
    if (!useFallback || shownFallback.current) return;
    shownFallback.current = true;
    countPublic("register_fallback_shown");
  }, [useFallback]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (waitingForCheck) return;
    setError(null);
    setVerificationSent(false);
    setLoading(true);

    let pendingRegistration = mode === "register";
    try {
      if (mode === "register") {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(new URLSearchParams(location.search).get("qa") === "1" ? { "X-Mindwink-QA": "1" } : {}) },
          body: JSON.stringify({ email, password, displayName, locale, ...entryParams, origin: readOrigin(), ...(botToken ? { "cf-turnstile-response": botToken } : { "turnstile-fallback": true }), website: new FormData(e.currentTarget as HTMLFormElement).get("website") || "" }),
        });
        pendingRegistration = false;
        if (res.ok) clearOrigin();
        const data = await res.json().catch(() => ({}));
        countPublic(res.ok ? (data.verification === "email" ? "register_fallback_submit" : "register_submit_success") : "register_submit_error");
        if (!res.ok) {
          if (data.error === "email_taken") setError(t("errorEmailTaken"));
          else if (data.error === "weak_password")
            setError(t("errorWeakPassword"));
          else if (data.error === "verification_email_unavailable")
            setError(t("verificationUnavailable"));
          else if (data.error === "rate_limited") setError(t("errorRateLimited"));
          else setError(t("errorGeneric"));
          setLoading(false);
          return;
        }
        if (data.verification === "email") {
          // Pending account: it cannot sign in before the emailed link is used.
          setVerificationSent(true);
          setLoading(false);
          return;
        }
      }

      const result = await signIn("credentials", {
        email,
        password,
        ...(verifyEmail ? { verificationToken: window.location.hash.slice(1) } : {}),
        redirect: false,
      });

      if (!result || result.error) {
        setError(t(verifyEmail ? "verificationInvalid" : "errorInvalid"));
        setLoading(false);
        return;
      }

      // Navegação forte: fiável a seguir a uma ação assíncrona (o push suave
      // pode ser descartado, deixando o botão preso). Sem onboarding, o
      // servidor encaminha para /onboarding.
      const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
      window.location.assign(`${prefix}${nextPath}`);
    } catch {
      if (pendingRegistration) countPublic("register_submit_error");
      setError(t("errorGeneric"));
      setLoading(false);
    } finally {
      if (mode === "register") { setBotToken(""); setResetKey(n => n + 1); }
    }
  }

  return (
    <form onSubmit={onSubmit} onInput={firstInteraction} onPointerDown={firstInteraction}
      onKeyDown={firstInteraction} className="space-y-4" noValidate>
      {mode === "register" ? <PublicCount event="register_open" /> : <LandingOrigin />}
      {mode === "register" ? (
        <div className="space-y-1.5">
          <label htmlFor="displayName" className={styles.label}>
            {t("displayName")}{" "}
            <span className="font-normal text-muted">({c("optional")})</span>
          </label>
          <input
            id="displayName"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={t("displayNamePlaceholder")}
            className={styles.input}
            autoComplete="given-name"
          />
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="email" className={styles.label}>
          {t("email")}
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => { setEmail(e.target.value); setVerificationSent(false); }}
          className={styles.input}
          autoComplete="email"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className={styles.label}>
          {t("password")}
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          aria-describedby={mode === "register" ? "password-hint" : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={styles.input}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
        {mode === "register" ? (
          <p id="password-hint" className="text-xs text-muted">{t("passwordHint")}</p>
        ) : null}
      </div>

      {mode === "login" ? (
        <p className="text-sm">
          <Link
            href="/forgot-password"
            className="text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {t("forgotLink")}
          </Link>
        </p>
      ) : null}

      {mode === "register" ? <><BotTrap /><BotCheck sitekey={sitekey} action="register" locale={locale} onToken={setBotToken} resetKey={resetKey} onFallback={allowEmail ? setFallback : undefined} /></> : null}

      {mode === "register" && !sitekey ? <p role="alert" className="text-sm text-clay">{locale === "en" ? "Registration is temporarily unavailable. Contact " : "O registo está temporariamente indisponível. Contacta "}<a href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a>.</p> : null}

      {error ? (
        <p role="alert" className="text-sm text-clay">
          {error}
        </p>
      ) : null}
      {useFallback && !verificationSent ? <p role="status" className="text-sm text-muted">{t("fallbackNotice")}</p> : null}
      {verificationSent ? <p role="status" className="text-sm text-ink">{t("verificationSent")}</p> : null}

      <button
        type="submit"
        disabled={loading || waitingForCheck}
        className={`${styles.btnPrimary} w-full`}
      >
        {loading
          ? c("loading")
          : mode === "login"
            ? t(verifyEmail ? "submitVerification" : "submitSignIn")
            : t(verificationSent ? "resendVerification" : "submitSignUp")}
      </button>
    </form>
  );
}
