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
  const [step, setStep] = useState<"idle" | "interactive" | "retry">("idle");
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const armRetry = useCallback(() => {
    clearTimeout(retryTimer.current);
    setStep("idle");
    // Slow 4G can take over 20 seconds to present the checkbox.
    if (registration) retryTimer.current = setTimeout(() => setStep("retry"), 30000);
  }, [registration]);
  function offerRetry() {
    clearTimeout(retryTimer.current);
    setStep("retry");
    onToken("");
  }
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
          setStep("idle");
          setFailed(false);
          onToken(token);
        },
        "expired-callback": () => { onToken(""); armRetry(); },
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
  useEffect(() => () => {
    clearTimeout(retryTimer.current);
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
      {step === "retry" ? (
        <button type="button" className="min-h-11 text-sm underline" onClick={retry}>
          {locale === "en" ? "Retry verification" : "Tentar a verificação de novo"}
        </button>
      ) : null}
    </div> : null}
    {failed ? <p role="alert" className="text-sm text-clay">{locale === "en" ? "Verification is unavailable. Please reload or contact " : "A validação está indisponível. Recarrega a página ou contacta "}<a href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a>.</p> : null}
    {sitekey ? <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} onError={() => setFailed(true)} /> : null}
  </>;
}
export function BotTrap() {
  return <div aria-hidden="true" className="absolute -left-[10000px] h-0 overflow-hidden">
    <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>;
}
