import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import fiscal from "../datalimite/data/fiscal.json";

const DL = path.join(__dirname, "..", "datalimite");
const norm = (s: string) => s.replace(/[\s ​]+/g, " ").trim();
const fontes = norm(fs.readFileSync(path.join(__dirname, "fixtures", "datalimite-residencia-alternada", "fontes-oficiais.txt"), "utf8"));

const ID = "irs-residencia-alternada-comunicacao-2027";
const DATA = "2027-03-01";
const URL_OFICIAL = "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs22.aspx";
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const extenso = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };
type Registo = (typeof fiscal)[number] & { fontes?: string[][]; notas?: string };
const p = (fiscal as Registo[]).find((x) => x.id === ID)!;

function build() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "dl-resalt-"));
  execFileSync("node", ["build.mjs"], { cwd: DL, env: { ...process.env, DIST_DIR: out, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2027-01-02" }, stdio: "pipe" });
  return out;
}

describe("residência alternada 2027: dados", () => {
  it("tem o slug, a data de 1 de março de 2027 e a fonte oficial da AT", () => {
    expect(p).toBeTruthy();
    expect(p.data_fim).toBe(DATA);
    expect(p.fonte_url).toBe(URL_OFICIAL);
    expect(p.resposta).toContain(extenso(DATA));
  });
  it("28/02/2027 é domingo e 01/03/2027 é segunda-feira (CPPT, art. 20.º)", () => {
    const dia = (iso: string) => new Date(iso + "T12:00:00Z").getUTCDay();
    expect(dia("2027-02-28")).toBe(0);
    expect(dia(DATA)).toBe(1);
  });
  it("cada citação literal existe no texto oficial lido (excertos em fixtures)", () => {
    for (const l of [p.citacao, ...(p.fontes ?? []).map((f) => f[2])]) expect(fontes.includes(norm(l)), `«${l.slice(0, 70)}…»`).toBe(true);
  });
  it("só fontes https da AT e a página diz que a Agenda Fiscal de 2027 ainda não saiu", () => {
    for (const u of [p.fonte_url, ...(p.fontes ?? []).map((f) => f[1])]) expect(u).toMatch(/^https:\/\/info\.portaldasfinancas\.gov\.pt\//);
    expect(p.notas).toMatch(/Agenda Fiscal de 2027/);
    expect(JSON.stringify(p)).not.toMatch(/Gymboree/i);
  });
  it("a e-Fatura liga a esta página e mais nada foi acrescentado ao seu registo", () => {
    const e = (fiscal as Array<{ id: string; relacionados?: string[] }>).find((x) => x.id === "efatura-validar-faturas-agregado-2027")!;
    expect(e.relacionados).toEqual([ID]);
  });
});

describe("residência alternada 2027: build", () => {
  let dist = "";
  beforeAll(() => { dist = build(); }, 120000);

  it("a página existe, é indexável, tem 1 h1 com a pergunta e a data, canónico e esquema", () => {
    const html = fs.readFileSync(path.join(dist, ID, "index.html"), "utf8");
    expect(html).not.toContain('content="noindex"');
    expect(html).toContain("index,follow");
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain(p.pergunta);
    expect(html).toContain(extenso(DATA));
    expect(html).toContain(`datetime="${DATA}"`);
    expect(html).toContain(`<link rel="canonical" href="https://www.datalimite.pt/${ID}/">`);
    expect(html).toContain("FAQPage");
    expect(html).toContain(URL_OFICIAL);
    expect(fs.existsSync(path.join(dist, ID, `${ID}.ics`))).toBe(true);
  });
  it("entra no sitemap, em prazos.json e no llms-full.txt, sem X-Robots-Tag", () => {
    for (const f of ["sitemap.xml", "prazos.json", "llms-full.txt"]) expect(fs.readFileSync(path.join(dist, f), "utf8"), f).toContain(ID);
    expect(fs.readFileSync(path.join(dist, "_headers"), "utf8")).not.toContain(`/${ID}/*`);
  });
  it("a e-Fatura tem a ligação para a nova página", () => {
    expect(fs.readFileSync(path.join(dist, "efatura-validar-faturas-agregado-2027", "index.html"), "utf8")).toContain(`/${ID}/`);
  });
});
