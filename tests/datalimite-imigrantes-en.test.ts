// datalimite.pt: versões em inglês das 6 páginas «prazos do imigrante» (job 1538).
// G0: as datas e os números do texto EN são os do texto PT (fonte única: data/imigrantes.json) e as páginas PT
// só ganham ligações hreflang no <head>. Em pré-visualização é noindex; sem EN_PREVIEW (e com aprovada:false) a produção não muda.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

type Fonte = [string, string, string?];
type PT = { id: string; pergunta: string; resposta: string; resumo: string; quem?: string; como?: string; consequencia?: string | null; notas?: string; fonte_nome: string; fonte_url: string; citacao: string; fontes: Fonte[]; data_inicio: string | null; data_fim: string | null; verificado: string; relacionados?: string[] };
type EN = { title: string; description: string; h1: string; answer: string; summary: string; authority: string; audience: string; who?: string; how?: string; ifMissed?: string | null; notes?: string; sourceName: string; quoteEn: string; sources: { name: string; quoteEn?: string }[]; relatedPt: Record<string, string> };

const SRC = path.resolve(__dirname, "../datalimite");
const pt: PT[] = JSON.parse(fs.readFileSync(path.join(SRC, "data/imigrantes.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(SRC, "imigrantes-en.json"), "utf8")) as { aprovada: boolean; disclaimer: string; paginas: Record<string, EN> };

// títulos PT de todos os prazos (para os números das ligações «Veja também» que o EN glosa)
const tituloPt = new Map<string, string>(
  fs.readdirSync(path.join(SRC, "data")).filter((f) => f.endsWith(".json")).flatMap((f) => (JSON.parse(fs.readFileSync(path.join(SRC, "data", f), "utf8")) as { id: string; titulo?: string; pergunta?: string }[]).map((x) => [x.id, `${x.titulo ?? ""} ${x.pergunta ?? ""}`] as [string, string])),
);
const MES_PT = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const PAL_PT: Record<string, string> = { dois: "2", três: "3", seis: "6", nove: "9", quinze: "15", dezoito: "18" };
const PAL_EN: Record<string, string> = { two: "2", three: "3", six: "6", nine: "9", fifteen: "15", eighteen: "18" };
const p2 = (n: number | string) => String(n).padStart(2, "0");
const dataEN = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MES_EN[m - 1]} ${y}`; };
const diaMesEN = (iso: string) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MES_EN[m - 1]}`; };

/** Datas (completas, dia+mês, mês+ano) e números de um texto, em forma comparável entre PT e EN. */
function factos(texto: string, lang: "pt" | "en") {
  let s = " " + texto.replace(/<[^>]+>/g, " ") + " ";
  const datas = new Set<string>();
  const meses = lang === "pt" ? MES_PT : MES_EN;
  const M = meses.join("|");
  const take = (re: RegExp, f: (m: RegExpMatchArray) => string) => { s = s.replace(re, (...a) => { datas.add(f(a as unknown as RegExpMatchArray)); return " "; }); };
  const idx = (n: string) => meses.findIndex((x) => x.toLowerCase() === n.toLowerCase()) + 1;
  if (lang === "pt") {
    take(new RegExp(`(\\d{1,2}) de (${M}) de (\\d{4})`, "gi"), (m) => `${m[3]}-${p2(idx(m[2]))}-${p2(m[1])}`);
    take(/(\d{1,2})\.(\d{2})\.(\d{4})/g, (m) => `${m[3]}-${m[2]}-${p2(m[1])}`);
    take(new RegExp(`(\\d{1,2}) de (${M})`, "gi"), (m) => `--${p2(idx(m[2]))}-${p2(m[1])}`);
    take(new RegExp(`(${M}) de (\\d{4})`, "gi"), (m) => `${m[2]}-${p2(idx(m[1]))}`);
  } else {
    take(new RegExp(`(\\d{1,2}) (${M}) (\\d{4})`, "gi"), (m) => `${m[3]}-${p2(idx(m[2]))}-${p2(m[1])}`);
    take(/(\d{1,2})\.(\d{2})\.(\d{4})/g, (m) => `${m[3]}-${m[2]}-${p2(m[1])}`);
    take(new RegExp(`(\\d{1,2}) (${M})`, "gi"), (m) => `--${p2(idx(m[2]))}-${p2(m[1])}`);
    take(new RegExp(`(${M}) (\\d{4})`, "gi"), (m) => `${m[2]}-${p2(idx(m[1]))}`);
  }
  const palavras = lang === "pt" ? PAL_PT : PAL_EN;
  s = s.replace(new RegExp(`\\b(${Object.keys(palavras).join("|")})\\b`, "gi"), (w) => ` ${palavras[w.toLowerCase()]} `);
  const nums = new Set((s.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => String(Number(n.replace(",", ".")))));
  return { datas, nums };
}
const uniao = (...xs: Set<string>[]) => new Set(xs.flatMap((x) => [...x]));
const ordenado = (x: Set<string>) => [...x].sort();

/** Substitui as fichas de data como o gerador (fonte única: o registo PT). */
function sub(s: string | null | undefined, p: PT) {
  return (s ?? "").replaceAll("{inicio}", p.data_inicio ? dataEN(p.data_inicio) : "").replaceAll("{inicio_dm}", p.data_inicio ? diaMesEN(p.data_inicio) : "").replaceAll("{fim}", p.data_fim ? dataEN(p.data_fim) : "");
}
const ptTexto = (p: PT) => [p.pergunta, p.resposta, p.resumo, p.quem, p.como, p.consequencia, p.notas, p.fonte_nome, p.citacao, ...p.fontes.flatMap((f) => [f[0], f[2]])].filter(Boolean).join(" \n ");
const enTexto = (p: PT, e: EN) => sub([e.h1, e.answer, e.summary, e.who, e.how, e.ifMissed, e.notes, e.sourceName, e.quoteEn, ...e.sources.flatMap((s) => [s.name, s.quoteEn])].filter(Boolean).join(" \n "), p);

describe("datalimite imigrantes EN: dados e fonte única de datas", () => {
  it("tem uma página EN para cada uma das 6 páginas PT, e só essas", () => {
    expect(pt.length).toBe(6);
    expect(Object.keys(en.paginas).sort()).toEqual(pt.map((p) => p.id).sort());
  });
  it("está aprovada (publicada a 01/01/2027, brief 2357)", () => {
    expect(en.aprovada).toBe(true);
  });
  for (const p of pt) {
    const e = en.paginas[p.id];
    it(`${p.id}: os campos EN existem e as fontes seguem as do registo PT (URL e citação em português vêm do PT)`, () => {
      for (const k of ["title", "description", "h1", "answer", "summary", "authority", "audience", "sourceName", "quoteEn"] as const) expect(e[k], k).toBeTruthy();
      if (p.quem) expect(e.who).toBeTruthy();
      if (p.como) expect(e.how).toBeTruthy();
      if (p.consequencia) expect(e.ifMissed).toBeTruthy();
      expect(e.sources.length).toBe(p.fontes.length);
      p.fontes.forEach((f, i) => {
        expect(f[1]).toMatch(/^https:\/\//);
        expect(e.sources[i].name, `fonte ${i}`).toBeTruthy();
        if (f[2]) expect(e.sources[i].quoteEn, `citação ${i}`).toBeTruthy();
      });
      expect(p.fonte_url).toMatch(/^https:\/\//);
      expect(p.verificado).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
    it(`${p.id}: as datas e os números do texto EN são exatamente os do texto PT`, () => {
      const a = factos(ptTexto(p), "pt");
      const b = factos(enTexto(p, e), "en");
      expect(ordenado(b.datas), "datas").toEqual(ordenado(a.datas));
      expect(ordenado(b.nums), "números").toEqual(ordenado(a.nums));
    });
    it(`${p.id}: título e descrição EN não acrescentam datas nem números que o PT não tenha`, () => {
      const a = factos(ptTexto(p) + " " + p.verificado, "pt");
      const b = factos(sub(e.title + " " + e.description, p), "en");
      const permitidas = uniao(a.datas, a.nums);
      for (const x of [...b.datas, ...b.nums]) expect(permitidas.has(x), `${x} em título/descrição EN`).toBe(true);
    });
    it(`${p.id}: sem datas escritas à mão onde o registo PT tem datas estruturadas`, () => {
      if (!p.data_inicio && !p.data_fim) return;
      const todo = JSON.stringify(e);
      expect(todo).toContain("{fim}");
      if (p.data_inicio) expect(todo).toContain("{inicio_dm}");
      // as datas do registo não aparecem escritas por extenso nos campos EN com fichas (só nas citações literais)
      expect(e.answer).not.toContain(dataEN(p.data_fim as string));
      expect(e.description).not.toContain(dataEN(p.data_fim as string));
    });
  }
});

describe("datalimite imigrantes EN: páginas geradas", () => {
  let on = "";
  let off = "";
  const copy = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dl-imen-"));
    fs.cpSync(SRC, path.join(dir, "datalimite"), { recursive: true, filter: (s) => !s.endsWith(path.sep + "dist") });
    // os ensaios de pré-visualização partem do estado não aprovado; o de aprovada:true reescreve este ficheiro
    fs.writeFileSync(path.join(dir, "datalimite/imigrantes-en.json"), JSON.stringify({ ...en, aprovada: false }));
    return dir;
  };
  const build = (dir: string, env: Record<string, string>) =>
    execFileSync("node", [path.join(dir, "datalimite/build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-23", ...env }, stdio: "pipe" });
  const read = (dir: string, rel: string) => fs.readFileSync(path.join(dir, "datalimite/dist", rel), "utf8");
  const main = (h: string) => h.slice(h.indexOf("<main"), h.indexOf("</main>"));

  beforeAll(() => {
    on = copy();
    off = copy();
    build(on, { EN_PREVIEW: "1" });
    build(off, {});
  });
  afterAll(() => {
    fs.rmSync(on, { recursive: true, force: true });
    fs.rmSync(off, { recursive: true, force: true });
  });

  it("sem EN_PREVIEW (e aprovada:false) a produção não gera nada e nenhuma página PT muda", () => {
    // /en/ também tem o Alojamento Local (outro módulo); aqui só contam as 6 páginas dos imigrantes
    for (const p of pt) expect(fs.existsSync(path.join(off, "datalimite/dist/en", p.id)), p.id).toBe(false);
    for (const p of pt) expect(read(off, "sitemap.xml"), p.id).not.toContain(`/en/${p.id}/`);
    expect(read(off, "_headers")).not.toContain("/en/");
    for (const p of pt) expect(read(off, `${p.id}/index.html`), p.id).not.toContain("hreflang");
  });

  for (const p of pt) {
    const e = en.paginas[p.id];
    const ptUrl = `https://www.datalimite.pt/${p.id}/`;
    const enUrl = `https://www.datalimite.pt/en/${p.id}/`;
    it(`${p.id}: EN em noindex, canonical próprio, hreflang pt-PT/en/x-default, um h1, só fontes oficiais`, () => {
      const h = read(on, `en/${p.id}/index.html`);
      expect(h).toContain('<html lang="en">');
      expect(h).toContain('<meta name="robots" content="noindex">');
      expect(h).toContain(`<link rel="canonical" href="${enUrl}">`);
      expect(h).toContain(`<link rel="alternate" hreflang="pt-PT" href="${ptUrl}">`);
      expect(h).toContain(`<link rel="alternate" hreflang="en" href="${enUrl}">`);
      expect(h).toContain(`<link rel="alternate" hreflang="x-default" href="${ptUrl}">`);
      expect(h.match(/<h1[ >]/g)?.length).toBe(1);
      expect(h).toContain(`<h1>${e.h1.replace(/&/g, "&amp;")}</h1>`);
      expect(h).toContain(`href="/${p.id}/" hreflang="pt-PT"`);
      expect(h).not.toMatch(/gymboree/i);
      expect(h).not.toMatch(/<form/);
      const hosts = [...h.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, "&")).hostname);
      for (const host of new Set(hosts)) expect(host, host).toMatch(/(^|\.)(datalimite\.pt|gov\.pt|aima\.gov\.pt|diariodarepublica\.pt|dre\.pt|files\.dre\.pt|portaldasfinancas\.gov\.pt|poise\.portugal2020\.pt)$/);
      expect(h).toContain(p.fonte_url);
      for (const f of p.fontes) expect(h).toContain(f[1]);
    });
    it(`${p.id}: as datas da página EN gerada vêm do registo PT (verificado, abertura e limite)`, () => {
      const h = main(read(on, `en/${p.id}/index.html`));
      expect(h).toContain(`Checked on ${dataEN(p.verificado)}`);
      if (p.data_fim) {
        expect(h).toContain(`<dt>Deadline</dt><dd><strong><time datetime="${p.data_fim}">${dataEN(p.data_fim)}`);
        expect(h).toContain(`<dt>Opens</dt><dd>${dataEN(p.data_inicio as string)}</dd>`);
        expect(h).toContain(diaMesEN(p.data_inicio as string) + " to " + dataEN(p.data_fim));
      }
      // todas as datas e números do corpo EN (do h1 até à fonte oficial) já estavam no registo PT
      const corpo = h.slice(h.indexOf("<h1>"), h.indexOf("<h2>Official source</h2>")).replace(/<[^>]+>/g, " ");
      const a = factos(ptTexto(p) + " " + (p.relacionados ?? []).map((r) => tituloPt.get(r) ?? "").join(" "), "pt");
      const b = factos(corpo, "en");
      const registo = new Set([p.verificado, p.data_inicio, p.data_fim].filter(Boolean) as string[]);
      const permitidas = uniao(a.datas, a.nums, registo);
      const extra = [...b.datas, ...b.nums].filter((x) => !permitidas.has(x));
      expect(extra, "datas ou números no corpo EN que não estão no registo PT").toEqual([]);
    });
    it(`${p.id}: a página PT só ganha as 3 ligações hreflang no <head>; o texto PT fica byte a byte igual`, () => {
      const a = read(off, `${p.id}/index.html`);
      const b = read(on, `${p.id}/index.html`);
      expect(main(b)).toBe(main(a));
      const semHreflang = b.replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]+">\n/g, "");
      expect(semHreflang).toBe(a);
      expect(b.match(/hreflang="/g)?.length).toBe(3);
      expect(b).toContain(`<link rel="alternate" hreflang="en" href="${enUrl}">`);
      expect(b).toContain(`<link rel="alternate" hreflang="pt-PT" href="${ptUrl}">`);
    });
  }

  it("as outras páginas, o sitemap, llms.txt e prazos.json ficam byte a byte iguais; o noindex leva X-Robots-Tag", () => {
    const ids = new Set(pt.map((p) => p.id));
    const files = (d: string) => fs.readdirSync(path.join(d, "datalimite/dist"), { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => path.relative(path.join(d, "datalimite/dist"), path.join(x.parentPath, x.name)));
    const offFiles = files(off);
    for (const f of offFiles) {
      if (f === "_headers" || ids.has(f.split("/")[0]) && f.endsWith("index.html")) continue;
      expect(fs.readFileSync(path.join(on, "datalimite/dist", f)).equals(fs.readFileSync(path.join(off, "datalimite/dist", f))), f).toBe(true);
    }
    const novos = files(on).filter((f) => !offFiles.includes(f)).sort();
    expect(novos).toEqual(pt.map((p) => `en/${p.id}/index.html`).sort());
    expect(read(on, "_headers")).toContain("/en/*\n  X-Robots-Tag: noindex");
    for (const f of ["sitemap.xml", "llms.txt", "llms-full.txt", "prazos.json"]) for (const p of pt) expect(read(on, f), f).not.toContain(`/en/${p.id}/`);
  });

  it("EN: o cabeçalho tem uma ligação visível no telemóvel (.cta) e o rodapé é inglês", () => {
    const h = read(on, `en/${pt[0].id}/index.html`);
    expect(h).toMatch(/<nav class="top" aria-label="Main">.*<a class="cta" href="\/[a-z0-9-]+\/#alerta">Free alert \(PT\)<\/a>/);
    expect(h).toContain("It is not legal or tax advice");
  });

  it("aprovada:true publica em index, no sitemap, sem X-Robots-Tag, com hreflang em ambos os lados", () => {
    const dir = copy();
    try {
      fs.writeFileSync(path.join(dir, "datalimite/imigrantes-en.json"), JSON.stringify({ ...en, aprovada: true }));
      build(dir, {});
      const sm = read(dir, "sitemap.xml");
      for (const p of pt) {
        const h = read(dir, `en/${p.id}/index.html`);
        expect(h).not.toContain('content="noindex"');
        expect(h).toContain("index,follow");
        expect(sm).toContain(`/en/${p.id}/</loc>`);
        expect(read(dir, `${p.id}/index.html`)).toContain(`hreflang="en" href="https://www.datalimite.pt/en/${p.id}/"`);
      }
      expect(read(dir, "_headers")).not.toContain("/en/");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
