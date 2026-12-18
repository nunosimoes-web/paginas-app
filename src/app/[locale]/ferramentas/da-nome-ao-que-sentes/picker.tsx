"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/routing";
import { toolUrls, type ToolEvent } from "@/lib/feeling-tool";
import type { Word, quadrants } from "./words";
import { cardLines, download, renderCard, shareCard } from "./card";

const button = "min-h-12 cursor-pointer rounded-xl border border-accent bg-surface px-3 py-2 text-sm font-medium hover:bg-accent-soft sm:text-base";
const primary = "min-h-12 cursor-pointer rounded-xl bg-accent-strong px-5 py-3 font-medium text-surface hover:bg-ink";
const secondary = "cursor-pointer p-3 text-accent-strong underline underline-offset-4";

function counter() {
  const seen = new Set<ToolEvent>();
  return (event: ToolEvent) => {
    if (seen.has(event)) return;
    seen.add(event);
    try {
      if (localStorage.getItem("cognixhub.mindwink.statistics-disabled") === "1") return;
      const qa = new URLSearchParams(location.search).get("qa") === "1";
      void fetch("/api/track/tool", {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true,
        headers: { "X-Tool-Event": event, ...(qa && { "X-Mindwink-QA": "1" }) },
      }).catch(() => {});
    } catch { /* Optional, even if storage is disabled. */ }
  };
}

export function Picker({ locale, groups }: { locale: Locale; groups: ReturnType<typeof quadrants> }) {
  const en = locale === "en";
  const [word, choose] = useState<Word | null>(null);
  const [level, rate] = useState<1 | 2 | 3 | null>(null);
  const step = !word ? 1 : !level ? 2 : 3;
  const [count, reset] = useState(counter);
  const labels = en ? ["Mild", "Moderate", "Strong"] : ["Ligeira", "Moderada", "Forte"];
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current !== step) heading.current?.focus();
    previous.current = step;
  }, [step]);

  return <>
    <p className="mb-2 text-sm font-medium text-accent-strong">
      {en ? "Step" : "Passo"} {step} / 3
    </p>
    <h2 tabIndex={-1} ref={heading} className="mx-auto mb-6 w-fit font-serif text-2xl">
      {!word ? (en ? "Which word comes closest to how you feel right now?" : "Que palavra se aproxima mais do que sentes agora?")
        : !level ? word[0] + (en ? " · How strong does it feel?" : " · Que intensidade tem?")
        : word[0] + " · " + labels[level - 1]}
    </h2>
    {!word ? <>
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map(({ energy, pleasant, words }) => {
          const high = energy === "high";
          const pace = en ? (high ? "Higher energy" : "Lower energy") : (high ? "Mais energia" : "Menos energia");
          const tone = en ? (pleasant ? "pleasant" : "unpleasant") : (pleasant ? "agradável" : "desagradável");
          return <section key={pace + tone} className={"rounded-2xl p-4 " + (pleasant ? "bg-accent-soft" : "bg-clay/10")}>
            <h3 className="mb-3 text-sm font-semibold">
              <span aria-hidden="true" className="mr-2 text-lg">{high ? "↑" : "↓"}</span>
              {pace} · {tone}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {words.map(w => <button className={button + " min-w-0 px-1 wrap-anywhere"} key={w[0]}
                onClick={() => { count("tool_start"); choose(w); }}>{w[0]}</button>)}
            </div>
          </section>;
        })}
      </div>
      <p className="mt-6 text-sm text-muted">{en ? "No account needed. Your choices stay on this page." : "Sem criar conta. As tuas escolhas ficam nesta página."}</p>
    </> : !level ? <>
      <div className="mx-auto my-10 grid max-w-lg gap-3 sm:grid-cols-3">
        {([1, 2, 3] as const).map(n => <button key={n} className={button}
          onClick={() => { count("tool_complete"); rate(n); }}>
          {n} · {labels[n - 1]}
        </button>)}
      </div>
      <button className={secondary} onClick={() => choose(null)}>{en ? "Change word" : "Mudar de palavra"}</button>
    </> : <>
      <p className="mx-auto mb-8 max-w-xl font-serif text-3xl leading-snug">{word[level]}</p>
      <Card locale={locale} count={count} />
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <a className={primary} href={(en ? "/en" : "") + "/register?utm_source=ferramenta-1"}
          onClick={() => count("tool_cta")}>{en ? "Get a daily piece" : "Receber uma peça por dia"}</a>
        <button className={secondary} onClick={() => { choose(null); rate(null); reset(counter); }}>
          {en ? "Start over" : "Recomeçar"}
        </button>
      </div>
    </>}
  </>;
}

function Card({ locale, count }: { locale: Locale; count: ReturnType<typeof counter> }) {
  const en = locale === "en";
  const url = toolUrls[locale] + "?utm_source=ferramenta-1&utm_medium=share&utm_campaign=microtools";
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let active = true;
    renderCard(canvas.current!, locale).then(png => {
      if (active && png) setFile(png);
      else if (active) setStatus("error");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [locale]);

  async function share(native: boolean) {
    const result = await shareCard(url, file, native);
    setStatus(result);
    if (result === "shared" || result === "copied") count("tool_share");
  }

  return <section className="mx-auto flex max-w-xl flex-col items-center gap-5 rounded-2xl bg-surface p-5 sm:flex-row">
    <canvas ref={canvas} width="1080" height="1350" role="img"
      aria-label={cardLines[locale].join(" ") + " Mindwink"} className="w-52 rounded-xl" />
    <div className="grid w-full gap-2">
      <h3 className="font-serif text-xl">{en ? "A card to share" : "Um cartão para partilhar"}</h3>
      <p className="mb-2 text-sm text-muted">{en ? "Only the card and the tool link are shared." : "Só partilhas o cartão e a ligação à ferramenta."}</p>
      <button className={primary} onClick={() => share(true)}>{en ? "Share" : "Partilhar"}</button>
      <button className={button} onClick={() => share(false)}>{en ? "Copy link" : "Copiar ligação"}</button>
      {file && <button className={button} onClick={() => { download(file); count("tool_share"); }}>
        {en ? "Download PNG" : "Guardar PNG"}
      </button>}
      <div role="status" className="text-sm">
        {status === "copied" && (en ? "Link copied." : "Ligação copiada.")}
        {status === "error" && (en ? "Image unavailable. You can copy the link." : "Imagem indisponível. Podes copiar a ligação.")}
        {status === "manual" && <label>{en ? "Select and copy the link" : "Seleciona e copia a ligação"}
          <input readOnly className="w-full rounded border p-2" value={url} onFocus={e => e.target.select()} />
        </label>}
      </div>
    </div>
  </section>;
}
