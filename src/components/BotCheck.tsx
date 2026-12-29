"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void; remove: (id: string) => void;
};
declare global { interface Window { turnstile?: Turnstile } }
export function BotCheck({ sitekey, action, locale, onToken, onUnavailable, resetKey = 0 }: {
  sitekey: string; action: string; locale: string; onToken: (token: string) => void; resetKey?: number; onUnavailable?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  function fail() {
    setFailed(true);
    onToken("");
    onUnavailable?.();
    return true;
  }
  function render() {
    if (container.current && window.turnstile && widget.current === null && sitekey) {
      widget.current = window.turnstile.render(container.current, {
        sitekey, action, language: locale === "en" ? "en" : "pt", theme: "auto",
        callback: (token: string) => { setFailed(false); onToken(token); }, "expired-callback": () => onToken(""), "error-callback": fail, "timeout-callback": fail, "unsupported-callback": fail,
      });
    }
  }
  useEffect(() => {
    if (resetKey && widget.current !== null) { window.turnstile?.reset(widget.current); onToken(""); }
  }, [resetKey, onToken]);
  useEffect(() => () => { if (widget.current !== null) window.turnstile?.remove(widget.current); }, []);
  return <>
    <div ref={container} />
    {failed ? <p role="alert" className="text-sm text-[#894526]">{locale === "en" ? "Verification is unavailable. Please reload or contact " : "A validação está indisponível. Recarrega a página ou contacta "}<a href="mailto:hello@mindwink.cognixhub.com">hello@mindwink.cognixhub.com</a>.</p> : null}
    {sitekey ? <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} onError={fail} /> : null}
  </>;
}
export function BotTrap() {
  return <div aria-hidden="true" className="absolute -left-[10000px] h-0 overflow-hidden">
    <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>;
}
