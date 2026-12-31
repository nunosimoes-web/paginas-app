"use client";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void; remove: (id: string) => void;
};
declare global { interface Window { turnstile?: Turnstile } }
export function BotCheck({ sitekey, action, locale, onToken, resetKey = 0 }: {
  sitekey: string; action: string; locale: string; onToken: (token: string) => void; resetKey?: number;
}) {
  const [failed, setFailed] = useState(false);
  const registration = action === "register" && !!sitekey;
  const [waiting, setWaiting] = useState(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const armRetry = useCallback(() => {
    clearTimeout(retryTimer.current);
    setWaiting(false);
    if (registration) retryTimer.current = setTimeout(() => setWaiting(true), 15000);
  }, [registration]);
  function retry() {
    if (!window.turnstile || widget.current === null) return;
    onToken("");
    setFailed(false);
    armRetry();
    window.turnstile.reset(widget.current);
  }
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  function render() {
    if (container.current && window.turnstile && widget.current === null && sitekey) {
      armRetry();
      widget.current = window.turnstile.render(container.current, {
        sitekey, action, language: locale === "en" ? "en" : "pt", theme: "auto",
        ...(registration && container.current.clientWidth < 300 ? { size: "compact" } : {}),
        callback: (token: string) => {
          clearTimeout(retryTimer.current);
          setWaiting(false);
          setFailed(false);
          onToken(token);
        },
        "expired-callback": () => { onToken(""); armRetry(); },
        "error-callback": () => { setFailed(true); onToken(""); return true; },
      });
    }
  }
  useEffect(() => {
    if (resetKey && widget.current !== null) { window.turnstile?.reset(widget.current); onToken(""); armRetry(); }
  }, [resetKey, onToken, armRetry]);
  useEffect(() => () => {
    clearTimeout(retryTimer.current);
    if (widget.current !== null) window.turnstile?.remove(widget.current);
    widget.current = null;
  }, []);
  return <>
    {registration ? <div className="@container">
      <div ref={container} className="min-h-[140px] @min-[300px]:min-h-[65px]" />
    </div> : <div ref={container} />}
    {registration && waiting ? (
      <button type="button" className="min-h-11 text-sm underline" onClick={retry}>
        {locale === "en" ? "Retry verification" : "Tentar a verificação de novo"}
      </button>
    ) : null}
    {failed ? <p role="alert" className="text-sm text-clay">{locale === "en" ? "Verification is unavailable. Please reload or contact " : "A validação está indisponível. Recarrega a página ou contacta "}<a href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a>.</p> : null}
    {sitekey ? <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} onError={() => setFailed(true)} /> : null}
  </>;
}
export function BotTrap() {
  return <div aria-hidden="true" className="absolute -left-[10000px] h-0 overflow-hidden">
    <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>;
}
