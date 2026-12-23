import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import previa from "../datalimite/previa/lacunas-jun-jul-2027.json";

const DL = path.join(__dirname, "..", "datalimite");
const norm = (s: string) => s.replace(/[\s ​]+/g, " ").trim();
const fontes = norm(fs.readFileSync(path.join(__dirname, "fixtures", "datalimite-lacunas-jun-jul", "fontes-oficiais.txt"), "utf8"));

// data_fim esperada e a data que a página mostra primeiro (a próxima a partir de 23/12/2026).
const ESPERADO: Record<string, string> = {
  "iva-balcao-unico-oss-declaracao-trimestral-2027": "2027-07-31",
  "iva-ioss-importacoes-150-euros-declaracao-mensal-2027": "2027-07-31",
};
const PRIMEIRA: Record<string, string> = {
  "iva-balcao-unico-oss-declaracao-trimestral-2027": "2027-07-31",
  "iva-ioss-importacoes-150-euros-declaracao-mensal-2027": "2027-06-30",
};
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const extenso = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };

function build(preview: boolean) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "dl-lacunas-jj-"));
  execFileSync("node", ["build.mjs"], { cwd: DL, env: { ...process.env, DIST_DIR: out, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-23", LACUNAS_JUN_JUL_PREVIEW: preview ? "1" : "" }, stdio: "pipe" });
  return out;
}

describe("lacunas jun–jul 2027: dados", () => {
  it("tem as 2 páginas e as datas esperadas", () => {
    expect(previa.map((p) => p.id).sort()).toEqual(Object.keys(ESPERADO).sort());
    for (const p of previa) expect(p.data_fim, p.id).toBe(ESPERADO[p.id]);
    const ioss = previa.find((p) => p.id.startsWith("iva-ioss"))!;
    expect((ioss.datas as { data: string }[]).map((x) => x.data)).toEqual(["2027-06-30", "2027-07-31"]);
  });
  it("dias da semana de 2027: 30/06 quarta, 31/07 sábado (e as páginas avisam do sábado)", () => {
    const dia = (iso: string) => new Date(iso + "T12:00:00Z").getUTCDay();
    expect(dia("2027-06-30")).toBe(3);
    expect(dia("2027-07-31")).toBe(6);
    for (const p of previa) {
      expect((p as { aviso?: string }).aviso, p.id).toMatch(/sábado/);
      expect(p.confianca, p.id).toBe("media");
    }
  });
  it("cada citação literal existe no texto oficial lido (excertos em fixtures)", () => {
    for (const p of previa) {
      const lits = [p.citacao, ...(p.fontes as string[][]).map((f) => f[2])];
      expect(lits.length, p.id).toBeGreaterThanOrEqual(5);
      for (const l of lits) expect(fontes.includes(norm(l)), `${p.id}: «${l.slice(0, 70)}…»`).toBe(true);
    }
  });
  it("as citações centrais dizem «fim do mês seguinte» (trimestre / mês)", () => {
    const oss = previa.find((p) => p.id.startsWith("iva-balcao"))!;
    const ioss = previa.find((p) => p.id.startsWith("iva-ioss"))!;
    expect(oss.citacao).toContain("a cada trimestre do ano civil");
    expect(ioss.citacao).toContain("a cada mês do ano civil");
    for (const p of previa) expect(p.citacao).toContain("até ao fim do mês seguinte");
  });
  it("só fontes oficiais https do Portal das Finanças e a resposta traz a data por extenso", () => {
    for (const p of previa) {
      const urls = [p.fonte_url, ...(p.fontes as string[][]).map((f) => f[1])];
      for (const u of urls) expect(u, p.id).toMatch(/^https:\/\/info\.portaldasfinancas\.gov\.pt\//);
      expect(p.resposta, p.id).toContain(extenso(PRIMEIRA[p.id]));
      expect(JSON.stringify(p)).not.toMatch(/Gymboree/i);
    }
  });
  it("todas dizem que a Agenda Fiscal de 2027 ainda não saiu", () => {
    for (const p of previa) expect(p.notas, p.id).toContain("Agenda Fiscal de 2027");
  });
});

describe("lacunas jun–jul 2027: build", () => {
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
      expect(html, p.id).toContain(extenso(PRIMEIRA[p.id]));
      expect(html, p.id).toContain(`datetime="${PRIMEIRA[p.id]}"`);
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
