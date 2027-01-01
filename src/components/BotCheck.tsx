"use client";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void; remove: (id: string) => void;
};
declare global { interface Window { turnstile?: Turnstile } }
const SDK_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
export const FALLBACK_AFTER_MS = 20000;
export function BotCheck({ sitekey, action, locale, onToken, resetKey = 0, onFallback }: {
  sitekey: string; action: string; locale: string; onToken: (token: string) => void; resetKey?: number;
  /** Registration only: true when the human check cannot be relied on, false once a token arrives or a retry starts. */
  onFallback?: (active: boolean) => void;
}) {
  const [failed, setFailed] = useState(false);
  const registration = action === "register" && !!sitekey;
  const [step, setStep] = useState<"idle" | "interactive" | "retry" | "unavailable">("idle");
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fallback = useRef(onFallback);
  useEffect(() => { fallback.current = onFallback; });
  const widget = useRef<string | null>(null);
  const retryScript = useRef<HTMLScriptElement | null>(null);
  const sdkUnavailable = useCallback(() => {
    if (widget.current !== null) return;
    if (!registration) setFailed(true);
    else if (fallback.current) fallback.current(true);
    else setStep("unavailable");
  }, [registration]);
  const armFallback = useCallback(() => {
    clearTimeout(fallbackTimer.current);
    if (registration) fallbackTimer.current = setTimeout(() => {
      if (widget.current === null) sdkUnavailable();
      else fallback.current?.(true);
    }, FALLBACK_AFTER_MS);
  }, [registration, sdkUnavailable]);
  const offerFallback = () => { if (registration) fallback.current?.(true); };
  const armRetry = useCallback(() => {
    clearTimeout(retryTimer.current);
    armFallback();
    setStep("idle");
    // Slow 4G can take over 20 seconds to present the checkbox.
    if (registration) retryTimer.current = setTimeout(() => setStep("retry"), 30000);
  }, [registration, armFallback]);
  function offerRetry() {
    clearTimeout(retryTimer.current);
    setStep("retry");
    onToken("");
    offerFallback();
  }
  function retry() {
    if (widget.current === null) {
      // next/script deduplicates even failed requests by src. Retry without its cache.
      setStep("idle");
      armFallback();
      retryScript.current?.remove();
      const script = document.createElement("script");
      retryScript.current = script;
      script.src = SDK_URL;
      script.referrerPolicy = "no-referrer";
      script.onload = () => { if (retryScript.current === script) render(); };
      script.onerror = () => { if (retryScript.current === script) sdkUnavailable(); };
      document.head.appendChild(script);
      return;
    }
    if (!window.turnstile) return;
    onToken("");
    fallback.current?.(false);
    setFailed(false);
    armRetry();
    window.turnstile.reset(widget.current);
  }
  const container = useRef<HTMLDivElement>(null);
  function render() {
    if (!window.turnstile?.render) return sdkUnavailable();
    if (container.current && window.turnstile && widget.current === null && sitekey) {
      armRetry();
      widget.current = window.turnstile.render(container.current, {
        sitekey, action, language: locale === "en" ? "en" : "pt", theme: "auto",
        ...(registration && container.current.clientWidth < 300 ? { size: "compact" } : {}),
        ...(registration ? {
          "before-interactive-callback": () => {
            clearTimeout(retryTimer.current);
            setFailed(false);
            setStep("interactive");
          },
          "after-interactive-callback": () => setStep(current => current === "interactive" ? "idle" : current),
          "timeout-callback": offerRetry,
        } : {}),
        callback: (token: string) => {
          clearTimeout(retryTimer.current);
          clearTimeout(fallbackTimer.current);
          fallback.current?.(false);
          setStep("idle");
          setFailed(false);
          onToken(token);
        },
        "expired-callback": () => { onToken(""); armRetry(); offerFallback(); },
        "error-callback": () => {
          setFailed(true);
          if (registration) offerRetry();
          else onToken("");
          return true;
        },
      });
    }
  }
  useEffect(() => {
    if (resetKey && widget.current !== null) { window.turnstile?.reset(widget.current); onToken(""); armRetry(); }
  }, [resetKey, onToken, armRetry]);
  // The script can be blocked or hang before render() ever runs: the clock starts at mount.
  useEffect(() => { armFallback(); return () => clearTimeout(fallbackTimer.current); }, [armFallback]);
  useEffect(() => () => {
    clearTimeout(retryTimer.current);
    retryScript.current?.remove();
    retryScript.current = null;
    if (widget.current !== null) window.turnstile?.remove(widget.current);
    widget.current = null;
  }, []);
  return <>
    {registration ? <div className="@container">
      <div ref={container} className="min-h-[140px] @min-[300px]:min-h-[65px]" />
    </div> : <div ref={container} />}
    {registration ? <div className="min-h-11">
      <p role="status" className="text-sm">
        {step === "interactive" ? (locale === "en" ? "Tick the box above to continue." : "Assinala a caixa acima para continuar.") : null}
      </p>
      {step === "unavailable" ? (
        <p role="alert" className="text-sm text-clay">
          {locale === "en" ? "Verification didn’t load. Try again or contact " : "Não foi possível carregar a verificação. Tenta de novo ou contacta "}
          <a className="underline" href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a>.
        </p>
      ) : null}
      {step === "retry" || step === "unavailable" ? (
        <button type="button" className="min-h-11 text-sm underline" onClick={retry}>
          {locale === "en" ? "Retry verification" : "Tentar a verificação de novo"}
        </button>
      ) : null}
    </div> : null}
    {failed && !registration ? <p role="alert" className="text-sm text-clay">{locale === "en" ? "Verification is unavailable. Please reload or contact " : "A validação está indisponível. Recarrega a página ou contacta "}<a href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a>.</p> : null}
    {sitekey ? <Script src={SDK_URL} referrerPolicy="no-referrer" strategy="afterInteractive" onReady={render}
      onError={() => { if (!retryScript.current) sdkUnavailable(); }} /> : null}
  </>;
}
export function BotTrap() {
  return <div aria-hidden="true" className="absolute -left-[10000px] h-0 overflow-hidden">
    <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>;
}
