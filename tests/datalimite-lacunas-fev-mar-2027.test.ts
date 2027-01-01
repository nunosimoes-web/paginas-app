import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import fiscal from "../datalimite/data/fiscal.json";
import educacao from "../datalimite/data/educacao.json";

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
// Publicados a 01/01/2027 (brief 2357): os 8 passaram de previa/ para data/fiscal.json e data/educacao.json.
type Registo = (typeof fiscal)[number] & { datas?: unknown; aviso?: string };
const previa = ([...fiscal, ...educacao] as Registo[]).filter((p) => p.id in ESPERADO);
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const extenso = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };

function build() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "dl-lacunas-"));
  execFileSync("node", ["build.mjs"], { cwd: DL, env: { ...process.env, DIST_DIR: out, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-23" }, stdio: "pipe" });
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

describe("lacunas fev–mar 2027: build (publicado)", () => {
  let dist = "";
  beforeAll(() => { dist = build(); }, 120000);

  it("cada página existe, é indexável e tem 1 h1 com a pergunta e a data", () => {
    for (const p of previa) {
      const html = fs.readFileSync(path.join(dist, p.id, "index.html"), "utf8");
      expect(html, p.id).not.toContain('content="noindex"');
      expect(html, p.id).toContain("index,follow");
      expect(html.match(/<h1[ >]/g), p.id).toHaveLength(1);
      expect(html, p.id).toContain(p.pergunta);
      expect(html, p.id).toContain(extenso(primeira(p.id)));
      expect(html, p.id).toContain(`datetime="${primeira(p.id)}"`);
      expect(fs.existsSync(path.join(dist, p.id, `${p.id}.ics`)), p.id).toBe(true);
    }
  });
  it("entra no sitemap, em prazos.json e no llms-full.txt, sem X-Robots-Tag", () => {
    for (const id of Object.keys(ESPERADO)) {
      for (const f of ["sitemap.xml", "prazos.json", "llms-full.txt"]) expect(fs.readFileSync(path.join(dist, f), "utf8"), `${f} ${id}`).toContain(id);
      expect(fs.readFileSync(path.join(dist, "_headers"), "utf8")).not.toContain(`/${id}/*`);
    }
  });
});
