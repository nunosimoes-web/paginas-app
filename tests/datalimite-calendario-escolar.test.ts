// datalimite.pt: calendário escolar 2026/27 (página, PDF de 1 página e .ics). G0: cada data da página, do PDF e do .ics
// é a de calendario-escolar.json, e as que já existem como prazos (datalimite.pt/prazos.json) coincidem com elas.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const BASE = "https://www.datalimite.pt";
const BUILD_DATE = "2026-12-23";
const A4 = { w: 595.276, h: 841.89 };
const MARGEM = 28;
const URL_PAGINA = "calendario-escolar-2026-27";

type Linha = { id: string; grupo: string; rotulo: string; data_inicio: string; data_fim: string | null; artigo: string; citacao: string; fonte_url: string; lido_em: string; janela?: boolean };
type Dados = { verificado: string; lido_em: string; linhas: Linha[]; regioes: { nome: string; url: string }[] };
type Texto = { x: number; y: number; size: number; texto: string };

const tmp: string[] = [];
function build(env: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "datalimite-escolar-"));
  tmp.push(dir);
  execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, MIRR_PACOTES: "0", BASE_URL: BASE, BUILD_DATE, DIST_DIR: dir, ...env }, stdio: "pipe" });
  return dir;
}
function desescapar(s: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) { if (s[i] === "\\" && i + 1 < s.length) { out.push(s.charCodeAt(i + 1)); i++; } else out.push(s.charCodeAt(i)); }
  return Uint8Array.from(out);
}
function textos(pdf: Buffer): Texto[] {
  const re = /BT \/(F\d) ([\d.]+) Tf [\d. ]+ rg 1 0 0 1 ([\d.-]+) ([\d.-]+) Tm \(((?:\\.|[^\\)])*)\) Tj ET/g;
  const dec = new TextDecoder("windows-1252");
  return [...pdf.toString("latin1").matchAll(re)].map((m) => ({ size: +m[2], x: +m[3], y: +m[4], texto: dec.decode(desescapar(m[5])) }));
}
const isoBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const mais1 = (iso: string) => new Date(new Date(iso + "T12:00:00Z").getTime() + 86400000).toISOString().slice(0, 10);

let comEscolar = "";
let semEscolar = "";
let dados: Dados;
let html = "";
let pdf: Buffer;
let ts: Texto[];
let ics = "";
const fonte: Dados = JSON.parse(fs.readFileSync(path.join(ROOT, "calendario-escolar.json"), "utf8"));

beforeAll(() => {
  comEscolar = build({ CALENDARIO_ESCOLAR: "1" });
  semEscolar = build({ CALENDARIO_ESCOLAR: "0" });
  dados = JSON.parse(fs.readFileSync(path.join(comEscolar, `${URL_PAGINA}.json`), "utf8"));
  html = fs.readFileSync(path.join(comEscolar, URL_PAGINA, "index.html"), "utf8");
  pdf = fs.readFileSync(path.join(comEscolar, `${URL_PAGINA}.pdf`));
  ts = textos(pdf);
  ics = fs.readFileSync(path.join(comEscolar, `${URL_PAGINA}.ics`), "utf8");
}, 120000);
afterAll(() => { for (const d of tmp) fs.rmSync(d, { recursive: true, force: true }); });

describe("dados: uma linha por data, com artigo, fonte oficial e data de leitura", () => {
  it("o ficheiro publicado é o de origem e todas as linhas estão completas", () => {
    expect(dados).toEqual(fonte);
    expect(dados.linhas.length).toBeGreaterThan(30);
    const ids = new Set<string>();
    for (const l of dados.linhas) {
      expect(ids.has(l.id), l.id).toBe(false);
      ids.add(l.id);
      expect(l.data_inicio).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (l.data_fim) expect(l.data_fim >= l.data_inicio, l.id).toBe(true);
      expect(l.artigo.length, l.id).toBeGreaterThan(5);
      expect(l.citacao.length, l.id).toBeGreaterThan(5);
      expect(l.lido_em, l.id).toMatch(/^2026-12-\d{2}$/);
      expect(l.fonte_url, l.id).toMatch(/^https:\/\/files\.diariodarepublica\.pt\/2s\/\d{4}\//);
    }
  });

  it("as datas de 2026/27 que já existem como prazos coincidem com o calendário", () => {
    const prazos: { id: string; data_inicio?: string; data_fim?: string; datas?: ({ data: string } | string)[] }[] = JSON.parse(fs.readFileSync(path.join(comEscolar, "prazos.json"), "utf8")).prazos;
    const p = (id: string) => prazos.find((x) => x.id === id)!;
    const l = (id: string) => dados.linhas.find((x) => x.id === id)!;
    const dts = (id: string) => (p(id).datas || []).map((x) => (typeof x === "string" ? x : x.data));
    expect(dts("fim-1-periodo-ferias-natal-2026")).toEqual([l("p1-fim").data_inicio, l("int-natal").data_inicio, l("int-natal").data_fim, l("p2-inicio").data_inicio]);
    expect([p("interrupcao-carnaval-2027").data_inicio, p("interrupcao-carnaval-2027").data_fim]).toEqual([l("int-carnaval").data_inicio, l("int-carnaval").data_fim]);
    expect(dts("fim-2-periodo-ferias-pascoa-2027")).toEqual([l("p2-fim").data_inicio, l("p3-inicio").data_inicio]);
    expect(p("fim-2-periodo-ferias-pascoa-2027").data_fim).toBe(l("int-pascoa").data_fim);
    expect(p("fim-aulas-9-11-12-ano-2027").data_fim).toBe(l("fim-9-11-12").data_inicio);
    expect(p("fim-aulas-5-8-10-ano-2027").data_fim).toBe(l("fim-5-8-10").data_inicio);
    expect(p("fim-ano-letivo-pre-escolar-1-ciclo-2027").data_fim).toBe(l("fim-pre-1ciclo").data_inicio);
  });
});

describe("página: cada data é a do JSON", () => {
  it("cada linha da tabela mostra as datas (início, fim, data de leitura) da linha do JSON, e só essas", () => {
    const trs = [...html.matchAll(/<tr(?: class="int")? id="([a-z0-9-]+)">([\s\S]*?)<\/tr>/g)];
    expect(trs.map((m) => m[1]).sort()).toEqual(dados.linhas.map((l) => l.id).sort());
    for (const [, id, corpo] of trs) {
      const l = dados.linhas.find((x) => x.id === id)!;
      const datas = [...corpo.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">/g)].map((m) => m[1]);
      expect(datas, id).toEqual([l.data_inicio, ...(l.data_fim ? [l.data_fim] : []), l.lido_em]);
      expect(corpo, id).toContain(`href="${l.fonte_url}"`);
      expect(corpo, id).toContain(l.artigo);
    }
  });

  it("o texto da resposta e das perguntas usa as mesmas datas", () => {
    const l = (id: string) => dados.linhas.find((x) => x.id === id)!;
    const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
    const longa = (iso: string) => `${+iso.slice(8)} de ${meses[+iso.slice(5, 7) - 1]} de ${iso.slice(0, 4)}`;
    const resposta = html.match(/<p class="answer">([\s\S]*?)<\/p>/)![1].replace(/<[^>]+>/g, "");
    for (const iso of [l("p2-inicio").data_inicio, l("p2-fim").data_inicio, l("int-carnaval").data_fim!, l("int-pascoa").data_fim!, l("fim-9-11-12").data_inicio, l("fim-5-8-10").data_inicio, l("fim-pre-1ciclo").data_inicio]) expect(resposta, iso).toContain(longa(iso));
    // toda a data completa que aparece no corpo da página (fora do rodapé) existe no JSON
    const permitidas = new Set<string>([...dados.linhas.flatMap((x) => [x.data_inicio, x.data_fim, x.lido_em]), dados.verificado, dados.lido_em, "2026-12-15", "2026-12-14"].filter(Boolean) as string[]);
    const corpo = html.slice(html.indexOf("<main"), html.indexOf("</main>")).replace(/<script[\s\S]*?<\/script>/g, "");
    const longas = new Set([...permitidas].map(longa));
    for (const m of corpo.matchAll(/\b(\d{1,2}) de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de (\d{4})\b/g)) expect(longas.has(m[0]), m[0]).toBe(true);
  });

  it("é uma pré-visualização: noindex, fora do sitemap, llms.txt e robots; sem Gymboree; uma só ligação à ParentClasses", () => {
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toMatch(/gymboree/i);
    expect(fs.readFileSync(path.join(comEscolar, "_headers"), "utf8")).toMatch(new RegExp(`/${URL_PAGINA}\\.pdf[\\s\\S]*X-Robots-Tag: noindex`));
    for (const f of ["sitemap.xml", "llms.txt", "llms-full.txt", "robots.txt"]) expect(fs.readFileSync(path.join(comEscolar, f), "utf8"), f).not.toContain(URL_PAGINA);
    expect([...html.matchAll(/https:\/\/parentclasses\.org\//g)]).toHaveLength(1);
    expect(html).toContain(`href="/${URL_PAGINA}.pdf"`);
    expect(html).toContain(`href="/${URL_PAGINA}.ics"`);
    for (const r of dados.regioes) expect(html).toContain(`href="${r.url}"`);
  });
});

describe(".ics: um evento por linha, com as datas do JSON", () => {
  it("DTSTART e DTEND (exclusivo) de cada evento", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    const eventos = ics.replace(/\r\n /g, "").split("BEGIN:VEVENT").slice(1);
    expect(eventos).toHaveLength(dados.linhas.length);
    for (const l of dados.linhas) {
      const ev = eventos.find((e) => e.includes(`UID:${l.id}@${URL_PAGINA}.datalimite.pt`))!;
      expect(ev, l.id).toBeTruthy();
      expect(ev).toContain(`DTSTART;VALUE=DATE:${l.data_inicio.replace(/-/g, "")}`);
      expect(ev).toContain(`DTEND;VALUE=DATE:${mais1(l.data_fim || l.data_inicio).replace(/-/g, "")}`);
      expect(ev).toContain(l.fonte_url.replace(/,/g, "\\,"));
    }
    for (const linha of ics.split("\r\n")) expect(Buffer.byteLength(linha), linha).toBeLessThanOrEqual(75);
  });
});

describe("PDF de 1 página", () => {
  it("válido, A4, 1 página, xref certo, determinístico", () => {
    const s = pdf.toString("latin1");
    expect(s.startsWith("%PDF-1.4")).toBe(true);
    expect([...s.matchAll(/\/Type \/Page /g)]).toHaveLength(1);
    expect(s).toContain(`/MediaBox [0 0 ${A4.w} ${A4.h}]`);
    const xref = +s.match(/startxref\n(\d+)/)![1];
    const linhas = s.slice(xref).split("\n");
    const total = +linhas[1].split(" ")[1];
    for (let i = 1; i < total; i++) { const off = +linhas[2 + i].slice(0, 10); expect(s.slice(off, off + `${i} 0 obj`.length), `objeto ${i}`).toBe(`${i} 0 obj`); }
    expect(fs.readFileSync(path.join(build({ CALENDARIO_ESCOLAR: "1" }), `${URL_PAGINA}.pdf`)).equals(pdf)).toBe(true);
    const info = spawnSync("pdfinfo", [path.join(comEscolar, `${URL_PAGINA}.pdf`)], { encoding: "utf8" });
    if (!info.error) expect(info.stdout).toMatch(/Pages:\s+1\b/);
  });

  it("texto dentro das margens, sem caracteres perdidos, corpo ≥ 5 pt", () => {
    expect(ts.length).toBeGreaterThan(60);
    for (const t of ts) {
      expect(t.texto, "carácter não suportado").not.toContain("?");
      expect(t.x, t.texto).toBeGreaterThanOrEqual(MARGEM - 1);
      expect(t.x + t.texto.length * t.size * 0.3, t.texto).toBeLessThanOrEqual(A4.w - MARGEM + 1);
      expect(t.y - 2, t.texto).toBeGreaterThan(14);
      expect(t.size, t.texto).toBeGreaterThanOrEqual(5);
    }
  });

  it("as datas do PDF são as do JSON: cada linha do quadro e nenhuma data a mais", () => {
    const todo = ts.map((t) => t.texto).join("\n");
    const quadro = dados.linhas.filter((l) => l.grupo === "periodos" || l.grupo === "interrupcoes");
    const esperadas = new Set<string>();
    for (const l of quadro) {
      const linha = ts.find((t) => t.texto.startsWith(isoBr(l.data_inicio)) && t.x < 100 && (l.data_fim ? t.texto.includes(isoBr(l.data_fim)) : t.texto.length < 16));
      expect(linha, l.id).toBeTruthy();
      esperadas.add(isoBr(l.data_inicio)); if (l.data_fim) esperadas.add(isoBr(l.data_fim));
    }
    const ex = (id: string) => dados.linhas.find((x) => x.id === id)!;
    const dias1 = dados.linhas.filter((l) => /^en-1f-\d{4}$/.test(l.id)).map((l) => l.data_inicio).sort();
    const pares: [string, string[]][] = [
      ["Provas ModA", [ex("ex-moda").data_inicio, ex("ex-moda").data_fim!]],
      ["Provas finais do 9.º ano, 1.ª fase", [ex("ex-pf9-1f-port").data_inicio, ex("ex-pf9-1f-mat").data_inicio]],
      ["Exames nacionais do secundário, 1.ª fase", [dias1[0], dias1[dias1.length - 1]]],
      ["Provas finais do 9.º ano, 2.ª fase", [ex("ex-pf9-2f-port").data_inicio, ex("ex-pf9-2f-mat").data_inicio]],
      ["Exames nacionais do secundário, 2.ª fase", [ex("en-2f").data_inicio, ex("en-2f").data_fim!]],
      ["Pautas: exames 1.ª fase", [ex("en-1f-pautas").data_inicio, ex("ex-pf9-pautas-1f").data_inicio]],
      ["Pautas dos exames nacionais, 2.ª fase", [ex("en-2f-pautas").data_inicio]],
    ];
    for (const [rotulo, datas] of pares) {
      const nome = ts.find((t) => t.texto.startsWith(rotulo))!;
      expect(nome, rotulo).toBeTruthy();
      const val = ts.find((t) => Math.abs(t.y - nome.y) < 1 && t.x > 200)!;
      for (const d of datas) { expect(val.texto, rotulo).toContain(isoBr(d)); esperadas.add(isoBr(d)); }
    }
    // todas as datas completas escritas no PDF (fora do rodapé) estão no conjunto esperado ou são a de verificação
    esperadas.add(isoBr(dados.verificado));
    for (const m of todo.matchAll(/\b\d{2}\/\d{2}\/\d{4}\b/g)) expect(esperadas.has(m[0]), m[0]).toBe(true);
    expect(todo).toContain(`Datas verificadas a ${isoBr(dados.verificado)}`);
    expect(todo).toContain("CC BY 4.0");
    expect(pdf.toString("latin1")).not.toMatch(/\/AcroForm|\/Widget/);
  });
});

describe("com CALENDARIO_ESCOLAR=0, a build não muda", () => {
  it("nenhum ficheiro do calendário escolar e _headers sem as regras novas", () => {
    expect(fs.existsSync(path.join(semEscolar, URL_PAGINA))).toBe(false);
    expect(fs.existsSync(path.join(semEscolar, `${URL_PAGINA}.pdf`))).toBe(false);
    expect(fs.readFileSync(path.join(semEscolar, "_headers"), "utf8")).not.toContain(URL_PAGINA);
  });
});

it("publica por omissão a mesma página e as mesmas descargas com uma única entrada no sitemap", () => {
  const producao = build({});
  const pagina = fs.readFileSync(path.join(producao, URL_PAGINA, "index.html"), "utf8");
  expect(pagina).toBe(html.replace('content="noindex"', 'content="index,follow,max-snippet:-1,max-image-preview:large"'));
  for (const ext of ["pdf", "json", "ics"]) {
    const ficheiro = URL_PAGINA + "." + ext;
    expect(fs.readFileSync(path.join(producao, ficheiro)).equals(fs.readFileSync(path.join(comEscolar, ficheiro)))).toBe(true);
  }
  expect(fs.readFileSync(path.join(producao, "_headers"), "utf8")).not.toMatch(/noindex/i);
  const mapa = fs.readFileSync(path.join(producao, "sitemap.xml"), "utf8");
  expect(mapa.split(`<loc>${BASE}/${URL_PAGINA}/</loc>`)).toHaveLength(2);
  expect(mapa.split("\n").filter(l => !l.includes(URL_PAGINA)).join("\n")).toBe(fs.readFileSync(path.join(semEscolar, "sitemap.xml"), "utf8"));
});
