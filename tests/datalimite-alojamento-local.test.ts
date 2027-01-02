// datalimite.pt: página «Alojamento Local 2027» PT + EN. Em pré-visualização é noindex e fica fora do sitemap;
// sem AL_PREVIEW (e com aprovada:false) a produção não muda.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const SRC = path.resolve(__dirname, "../datalimite");
const data = JSON.parse(fs.readFileSync(path.join(SRC, "alojamento-local-2027.json"), "utf8"));
let tmp = "";
let tmpOff = "";
const copy = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dl-al-"));
  fs.cpSync(SRC, path.join(dir, "datalimite"), { recursive: true, filter: (s) => !s.endsWith(path.sep + "dist") });
  // os ensaios de pré-visualização partem do estado não aprovado; o de aprovada:true reescreve este ficheiro
  fs.writeFileSync(path.join(dir, "datalimite/alojamento-local-2027.json"), JSON.stringify({ ...data, aprovada: false }));
  return dir;
};
const build = (dir: string, env: Record<string, string>) =>
  execFileSync("node", [path.join(dir, "datalimite/build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-23", ...env }, stdio: "pipe" });
const read = (dir: string, rel: string) => fs.readFileSync(path.join(dir, "datalimite/dist", rel), "utf8");

describe("datalimite: alojamento local 2027 (dados)", () => {
  it("só fontes oficiais https, citação literal e data de leitura em cada linha", () => {
    expect(data.linhas.length).toBeGreaterThanOrEqual(12);
    for (const l of data.linhas) {
      expect(l.fonte_url, l.id).toMatch(/^https:\/\//);
      expect(new URL(l.fonte_url).hostname, l.id).toMatch(/(^|\.)(gov\.pt|dre\.pt|diariodarepublica\.pt|portaldasfinancas\.gov\.pt|cm-porto\.pt|lisboa\.pt|cm-lisboa\.pt)$/);
      expect(l.lido, l.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(l.citacoes.length, l.id).toBeGreaterThan(0);
      for (const k of ["regra_pt", "regra_en", "prazo_pt", "prazo_en", "fonte_nome"]) expect(l[k], l.id + k).toBeTruthy();
    }
    expect(new Set(data.linhas.map((l: { id: string }) => l.id)).size).toBe(data.linhas.length);
  });
  it("está aprovada (publicada a 01/01/2027, brief 2357), com a data de publicação proposta original", () => {
    expect(data.aprovada).toBe(true);
    expect(data.dataPublicacaoProposta).toBe("2027-01-05");
  });
});

describe("datalimite: alojamento local 2027 (páginas)", () => {
  beforeAll(() => {
    tmp = copy();
    tmpOff = copy();
    build(tmp, { AL_PREVIEW: "1" });
    build(tmpOff, {});
  });
  afterAll(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.rmSync(tmpOff, { recursive: true, force: true });
  });

  it("sem AL_PREVIEW a produção não gera nada (nem sitemap, nem ficheiros)", () => {
    expect(fs.existsSync(path.join(tmpOff, "datalimite/dist/alojamento-local-2027"))).toBe(false);
    expect(fs.existsSync(path.join(tmpOff, "datalimite/dist/en/alojamento-local-2027"))).toBe(false);
    expect(read(tmpOff, "sitemap.xml")).not.toContain("alojamento-local");
    expect(read(tmpOff, "_headers")).not.toContain("alojamento-local");
  });

  for (const [rel, lang, canonical, other] of [
    ["alojamento-local-2027/index.html", "pt-PT", "https://www.datalimite.pt/alojamento-local-2027/", "https://www.datalimite.pt/en/alojamento-local-2027/"],
    ["en/alojamento-local-2027/index.html", "en", "https://www.datalimite.pt/en/alojamento-local-2027/", "https://www.datalimite.pt/alojamento-local-2027/"],
  ] as const) {
    it(`${lang}: noindex, canonical, hreflang, um h1, ligação SCIE com UTM e sem marcas proibidas`, () => {
      const h = read(tmp, rel);
      expect(h).toContain(`<html lang="${lang}">`);
      expect(h).toContain('<meta name="robots" content="noindex">');
      expect(h).toContain(`<link rel="canonical" href="${canonical}">`);
      expect(h).toContain(`hreflang="pt-PT" href="https://www.datalimite.pt/alojamento-local-2027/"`);
      expect(h).toContain(`hreflang="en" href="https://www.datalimite.pt/en/alojamento-local-2027/"`);
      expect(h).toContain(other);
      expect(h.match(/<h1[ >]/g)?.length).toBe(1);
      expect(h).toMatch(/https:\/\/leadshortcut\.com\/pedir-orcamento-scie\?utm_source=datalimite&amp;utm_campaign=al-2027/);
      expect(h).toMatch(/leadshortcut\.com\/(en\/)?alojamento-local\/checklist-2027\?utm_source=datalimite&amp;utm_campaign=al-2027/);
      expect(h).not.toMatch(/gymboree/i);
      const hrefs = [...h.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => new URL(m[1].replace(/&amp;/g, "&")).hostname);
      for (const host of new Set(hrefs)) expect(host, host).toMatch(/(^|\.)(datalimite\.pt|leadshortcut\.com|gov\.pt|dre\.pt|diariodarepublica\.pt|portaldasfinancas\.gov\.pt|cm-porto\.pt|lisboa\.pt|cm-lisboa\.pt|siba\.ssi\.gov\.pt)$/);
    });
  }

  it("noindex fica fora do sitemap, llms.txt e prazos.json e leva X-Robots-Tag", () => {
    for (const f of ["sitemap.xml", "llms.txt", "llms-full.txt", "prazos.json"]) expect(read(tmp, f), f).not.toContain("alojamento-local-2027");
    const hd = read(tmp, "_headers");
    expect(hd).toContain("/alojamento-local-2027/*\n  X-Robots-Tag: noindex");
    expect(hd).toContain("/en/alojamento-local-2027/*\n  X-Robots-Tag: noindex");
  });

  it("legenda e células não forçam largura (sem nowrap em caption) para não criar scroll horizontal no telemóvel", () => {
    for (const rel of ["alojamento-local-2027/index.html", "en/alojamento-local-2027/index.html"]) {
      const h = read(tmp, rel);
      expect(h).not.toMatch(/<caption class="wk"/);
      expect(h).toMatch(/\.al-tab caption\{[^}]*white-space:normal/);
    }
  });

  it("EN: o cabeçalho tem uma ligação visível no telemóvel (.cta)", () => {
    expect(read(tmp, "en/alojamento-local-2027/index.html")).toMatch(/<nav class="top"[^>]*>.*<a class="cta" href="\/alojamento-local-2027\/#alerta">/);
  });

  it("calendário .ics válido com as datas fixas de 2027", () => {
    const ics = read(tmp, "alojamento-local-2027/alojamento-local-2027.ics");
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    for (const d of ["20270401", "20270630", "20270720", "20270920", "20271220", "20270125", "20270131"]) expect(ics).toContain(`DTSTART;VALUE=DATE:${d}`);
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(ics.match(/END:VEVENT/g)?.length);
  });

  it("as páginas existentes ficam byte a byte iguais com e sem a página nova", () => {
    for (const f of ["index.html", "sobre/index.html", "irs-entrega-2027/index.html", "sitemap.xml", "prazos.json"]) expect(read(tmp, f), f).toBe(read(tmpOff, f));
  });

  it("aprovada:true publica em index, no sitemap e sem X-Robots-Tag", () => {
    const dir = copy();
    try {
      const f = path.join(dir, "datalimite/alojamento-local-2027.json");
      fs.writeFileSync(f, JSON.stringify({ ...data, aprovada: true }));
      build(dir, {});
      expect(read(dir, "alojamento-local-2027/index.html")).toContain("index,follow");
      expect(read(dir, "en/alojamento-local-2027/index.html")).not.toContain('content="noindex"');
      const sm = read(dir, "sitemap.xml");
      expect(sm).toContain("/alojamento-local-2027/</loc>");
      expect(sm).toContain("/en/alojamento-local-2027/</loc>");
      expect(read(dir, "_headers")).not.toContain("alojamento-local");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
