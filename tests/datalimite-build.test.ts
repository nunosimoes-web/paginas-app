// datalimite.pt: integridade dos dados (data/*.json) e páginas geradas com pergunta, resposta, verificação e datas descritas.
import { describe, it, expect, beforeAll } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const DIST = path.join(ROOT, "dist");
const ISO = /^\d{4}-\d{2}-\d{2}$/;
type Prazo = { id: string; titulo: string; fonte_url: string; data_fim?: string | null; datas?: (string | { data: string; descricao?: string })[]; verificado?: string; pergunta?: string; resposta?: string; notas?: string };
const prazos: Prazo[] = fs.readdirSync(path.join(ROOT, "data")).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8")));
const page = (id: string) => fs.readFileSync(path.join(DIST, id, "index.html"), "utf8");

describe("datalimite: dados", () => {
  it("ids únicos, fonte https e datas ISO válidas (strings ou {data, descricao})", () => {
    const ids = prazos.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of prazos) {
      expect(p.fonte_url, p.id).toMatch(/^https:\/\//);
      for (const x of p.datas || []) {
        const d = typeof x === "string" ? x : x.data;
        expect(d, p.id).toMatch(ISO);
        expect(isNaN(Date.parse(d)), p.id).toBe(false);
      }
      if (p.verificado) expect(p.verificado, p.id).toMatch(ISO);
    }
  });

  it("registos revistos têm pergunta e uma resposta com a data por extenso", () => {
    const revistos = prazos.filter((p) => p.pergunta);
    expect(revistos.length).toBeGreaterThanOrEqual(30);
    for (const p of revistos) {
      expect(p.pergunta, p.id).toMatch(/\?$/);
      expect(p.resposta, p.id).toMatch(/\d{1,2} de [a-zç]+ de \d{4}/);
    }
  });

  it("notas públicas sem linguagem interna da verificação", () => {
    for (const p of prazos.filter((x) => x.verificado)) expect(p.notas || "", p.id).not.toMatch(/não encontrei|nesta verificação|python3|dá 404/i);
  });

  it("prazos do mês de agosto seguem a lei (LGT 57.º-A e Código Contributivo 23.º-B)", () => {
    const datas = (id: string) => (prazos.find((p) => p.id === id)?.datas || []).map((x) => (typeof x === "string" ? x : x.data));
    expect(datas("dmis-imposto-selo-2027")).toContain("2027-08-31");
    expect(datas("trabalhadores-independentes-pagamento-contribuicoes-2027")).toContain("2027-08-31");
    expect(datas("pagamento-contribuicoes-seguranca-social-empresas-2027")).toContain("2027-08-31");
    expect(datas("confirmacao-remuneracoes-seguranca-social-dia-20-2027")).toContain("2027-08-25");
    expect(datas("dmis-imposto-selo-2027")).toContain("2026-12-21");
    expect(datas("dmis-imposto-selo-2027")).not.toContain("2026-12-31");
  });
});

describe("datalimite: páginas geradas", () => {
  beforeAll(() => {
    execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BUILD_DATE: "2026-12-14" }, stdio: "pipe" });
  });

  it("título e h1 = pergunta; resposta com a data a negrito; linha de verificação com a fonte", () => {
    const s = page("dmis-imposto-selo-2027");
    expect(s).toContain("<h1>Até quando se entrega a DMIS em dezembro de 2026?</h1>");
    expect(s).toMatch(/<p class="answer">[^<]*<strong>21 de dezembro de 2026<\/strong>/);
    expect(s).toContain('<p class="verif">');
    expect(s).toContain("Verificado a 14 de dezembro de 2026");
    expect(s).toContain('"lastReviewed":"2026-12-14"');
    expect(s).not.toContain("31 de dezembro de 2026");
  });

  it("datas com descrição aparecem na lista", () => {
    expect(page("fim-1-periodo-ferias-natal-2026")).toContain("— Início do 2.º período");
  });

  it("sem verificação não mostra a linha verde e mantém o aviso", () => {
    const s = page("salario-minimo-nacional-2027");
    expect(s).not.toContain('<p class="verif">');
    expect(s).toContain('<p class="note">');
  });

  it("siglas no início do título não passam a minúsculas", () => {
    const p = prazos.find((x) => !x.pergunta && /^[A-Z]{2,}/.test(x.titulo));
    if (!p) return;
    expect(page(p.id)).not.toContain(`para ${p.titulo.charAt(0).toLowerCase()}${p.titulo.slice(1)}`);
  });

  it("títulos sem saltos de nível em todas as páginas (AA, heading-order)", () => {
    const html = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? html(path.join(dir, e.name)) : e.name.endsWith(".html") ? [path.join(dir, e.name)] : []));
    for (const f of html(DIST)) {
      let prev = 0;
      for (const m of fs.readFileSync(f, "utf8").matchAll(/<h([1-6])/g)) {
        const h = Number(m[1]);
        expect(h, path.relative(DIST, f)).toBeLessThanOrEqual(prev + 1);
        prev = h;
      }
    }
  });

  it("prazos.json não expõe campos internos", () => {
    const j = JSON.parse(fs.readFileSync(path.join(DIST, "prazos.json"), "utf8"));
    expect(j.prazos[0]).not.toHaveProperty("descricoes");
    expect(j.prazos[0]).not.toHaveProperty("_file");
  });
});
