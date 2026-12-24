import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import previa from "../datalimite/previa/lacunas-fev-mar-2027.json";

const DL = path.join(__dirname, "..", "datalimite");
const norm = (s: string) => s.replace(/[\s ​]+/g, " ").trim();
const fontes = norm(fs.readFileSync(path.join(__dirname, "fixtures", "datalimite-lacunas", "fontes-oficiais.txt"), "utf8"));

// Datas esperadas, com a regra: o prazo «até ao final de fevereiro» passa ao 1.º dia útil seguinte (CPPT, art. 20.º), e 28/02/2027 é domingo.
const ESPERADO: Record<string, string> = {
  "irs-opcao-contabilidade-organizada-2027": "2027-03-31",
  "imi-declaracao-bens-comuns-2027": "2027-02-15",
  "irs-consignacao-entidade-2027": "2027-03-31",
  "irs-arrendamento-longa-duracao-comunicacao-2027": "2027-02-15",
  "modelo-25-donativos-2027": "2027-03-01",
  "irs-interior-rendas-educacao-comunicacao-2027": "2027-03-01",
  "irs-estudante-dependente-comprovativo-frequencia-2027": "2027-03-01",
  "corpo-europeu-solidariedade-2027": "2027-03-04",
};
// Quando há duas datas, a página mostra a próxima (18/02/2027 no Corpo Europeu de Solidariedade).
const PRIMEIRA: Record<string, string> = { "corpo-europeu-solidariedade-2027": "2027-02-18" };
const primeira = (id: string) => PRIMEIRA[id] ?? ESPERADO[id];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const extenso = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };

function build(preview: boolean) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "dl-lacunas-"));
  execFileSync("node", ["build.mjs"], { cwd: DL, env: { ...process.env, DIST_DIR: out, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-23", ...(preview ? { LACUNAS_PREVIEW: "1" } : { LACUNAS_PREVIEW: "" }) }, stdio: "pipe" });
  return out;
}

describe("lacunas fev–mar 2027: dados", () => {
  it("tem os 8 prazos e as datas esperadas", () => {
    expect(previa.map((p) => p.id).sort()).toEqual(Object.keys(ESPERADO).sort());
    for (const p of previa) expect(p.data_fim, p.id).toBe(ESPERADO[p.id]);
  });
  it("o fim de fevereiro de 2027 é domingo e o de março de 2027 é quarta-feira; 15/02 é segunda-feira", () => {
    const dia = (iso: string) => new Date(iso + "T12:00:00Z").getUTCDay();
    expect(dia("2027-02-28")).toBe(0);
    expect(dia("2027-03-01")).toBe(1);
    expect(dia("2027-02-15")).toBe(1);
    expect(dia("2027-03-31")).toBe(3);
  });
  it("cada citação literal existe no texto oficial lido (excertos em fixtures)", () => {
    for (const p of previa) {
      const lits = [p.citacao, ...(p.fontes as string[][]).map((f) => f[2])];
      for (const l of lits) expect(fontes.includes(norm(l)), `${p.id}: «${l.slice(0, 70)}…»`).toBe(true);
    }
  });
  it("só fontes oficiais https e a resposta traz a data por extenso", () => {
    for (const p of previa) {
      const urls = [p.fonte_url, ...(p.fontes as string[][]).map((f) => f[1])];
      for (const u of urls) expect(u, p.id).toMatch(/^https:\/\/(info\.portaldasfinancas\.gov\.pt|youth\.europa\.eu|www\.seg-social\.pt|diariodarepublica\.pt)\//);
      expect(p.resposta, p.id).toContain(extenso(primeira(p.id)));
      expect(JSON.stringify(p)).not.toMatch(/Gymboree/i);
    }
  });
  it("as datas de 2027 derivadas da regra dizem que a Agenda Fiscal de 2027 ainda não saiu", () => {
    for (const p of previa.filter((x) => x.entidade === "Autoridade Tributária")) expect(`${p.notas} ${(p as { aviso?: string }).aviso ?? ""}`, p.id).toMatch(/Agenda Fiscal de 2027|folheto da AT de 2026/);
  });
});

describe("lacunas fev–mar 2027: build", () => {
  let prev = "";
  let normal = "";
  beforeAll(() => { prev = build(true); normal = build(false); }, 120000);

  it("sem a variável, as páginas não existem", () => {
    for (const id of Object.keys(ESPERADO)) expect(fs.existsSync(path.join(normal, id)), id).toBe(false);
  });
  it("com a variável, cada página existe, é noindex e tem 1 h1 com a pergunta", () => {
    for (const p of previa) {
      const html = fs.readFileSync(path.join(prev, p.id, "index.html"), "utf8");
      expect(html, p.id).toContain('<meta name="robots" content="noindex">');
      expect(html.match(/<h1[ >]/g), p.id).toHaveLength(1);
      expect(html, p.id).toContain(p.pergunta);
      expect(html, p.id).toContain(extenso(primeira(p.id)));
      expect(html, p.id).toContain(`datetime="${primeira(p.id)}"`);
      expect(fs.existsSync(path.join(prev, p.id, `${p.id}.ics`)), p.id).toBe(true);
    }
  });
  it("fica fora do sitemap, de prazos.json, do llms-full.txt e dos feeds, e _headers marca noindex", () => {
    const ficheiros = ["sitemap.xml", "prazos.json", "llms-full.txt", "llms.txt", "feed.xml", "feed.json", "calendario.ics"];
    for (const id of Object.keys(ESPERADO)) {
      for (const f of ficheiros) { const fp = path.join(prev, f); if (fs.existsSync(fp)) expect(fs.readFileSync(fp, "utf8"), `${f} ${id}`).not.toContain(id); }
      expect(fs.readFileSync(path.join(prev, "_headers"), "utf8")).toContain(`/${id}/*\n  X-Robots-Tag: noindex`);
    }
  });
  it("as páginas existentes ficam byte a byte iguais", () => {
    const lista = (d: string): string[] => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(d, path.join(e.parentPath, e.name))).sort();
    const novos = new Set(Object.keys(ESPERADO));
    const diff = lista(prev).filter((f) => !novos.has(f.split(path.sep)[0]));
    expect(diff).toEqual(lista(normal));
    for (const f of diff) if (f !== "_headers") expect(fs.readFileSync(path.join(prev, f)).equals(fs.readFileSync(path.join(normal, f))), f).toBe(true);
  });
});
