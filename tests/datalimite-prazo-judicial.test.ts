// datalimite.pt: ferramenta /contar-prazo-judicial/ (G0). Cada caso tem o resultado justificado pelo texto do artigo
// (tests/fixtures/prazo-judicial-casos.json). LOTE=1|2|3 corre só esse lote de casos (retoma por lotes de ≤ 8).
import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { contarPrazo } from "../datalimite/lib/prazo-judicial.mjs";
import { holidays, feriasJudiciais, emFerias, easter } from "../datalimite/lib/calendario-judicial.mjs";
import { confrontarFerias } from "../datalimite/contar-prazo.mjs";

const ROOT = path.resolve(__dirname, "../datalimite");
const fx = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures/prazo-judicial-casos.json"), "utf8"));
const cities: { titulo: string; data_fim: string }[] = JSON.parse(fs.readFileSync(path.join(ROOT, "municipios.json"), "utf8"));
const prazos = fs.readdirSync(path.join(ROOT, "data")).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8")));
const dados = {
  municipais: Object.fromEntries(cities.map((c) => [c.titulo, [c.data_fim]])),
  anosMunicipais: [...new Set(cities.map((c) => +c.data_fim.slice(0, 4)))],
};
type Caso = { lote: number; id: string; entrada: Parameters<typeof contarPrazo>[0]; esperado?: string; regime?: string; aviso?: string; erro?: string; porque: string };
type Passo = { tipo: string; data: string; texto: string; regras: { ref: string; url: string }[] };
const lote = process.env.LOTE ? Number(process.env.LOTE) : 0;
const casos = (fx.casos as Caso[]).filter((c) => !lote || c.lote === lote);

describe("contar-prazo-judicial: casos justificados pelo artigo", () => {
  it("há pelo menos 15 casos, em lotes de no máximo 8", () => {
    const todos = fx.casos as Caso[];
    expect(todos.length).toBeGreaterThanOrEqual(15);
    for (const l of new Set(todos.map((c) => c.lote))) expect(todos.filter((c) => c.lote === l).length).toBeLessThanOrEqual(8);
    expect(new Set(todos.map((c) => c.id)).size).toBe(todos.length);
    for (const c of todos) expect(c.porque, c.id).toMatch(/CPC|LOSJ|CC|Código/);
  });

  for (const c of casos) {
    it(`caso ${c.id}`, () => {
      const r = contarPrazo(c.entrada, dados) as ReturnType<typeof contarPrazo> & { ultimoDia: string; regime: string; passos: Passo[]; avisos: string[]; excecao: { titulo: string } | null; erro?: string };
      if (c.erro) {
        expect(r.ok).toBe(false);
        expect(r.erro).toBe(c.erro);
        return;
      }
      expect(r.ok, JSON.stringify(r)).toBe(true);
      expect(r.ultimoDia, c.porque).toBe(c.esperado);
      expect(r.regime).toBe(c.regime);
      if (c.aviso) expect(r.avisos.join(" ")).toContain(c.aviso);
      // regra citada em cada passo, com ligação
      expect(r.passos.length).toBeGreaterThan(2);
      for (const p of r.passos) {
        expect(p.regras.length, `${c.id}: ${p.texto}`).toBeGreaterThan(0);
        for (const g of p.regras) { expect(g.ref).toMatch(/CPC|LOSJ|Código|DLR|feriado/); expect(g.url).toMatch(/^(https:\/\/|\/)/); }
      }
      // o último dia nunca é um dia em que o tribunal esteja encerrado (salvo urgentes em férias)
      const dow = new Date(r.ultimoDia + "T00:00:00Z").getUTCDay();
      expect([0, 6]).not.toContain(dow);
      // o dia 1 é sempre o dia seguinte ao da notificação que não esteja suspenso
      const dias = r.passos.filter((p) => p.tipo === "contagem");
      expect(dias.length).toBe(c.entrada.dias);
      expect(dias[0].data > c.entrada.inicio).toBe(true);
      if (c.regime === "urgente" || c.regime === "seis-meses") expect(r.excecao?.titulo).toMatch(/urgente|seis meses/i);
      else expect(r.excecao).toBeNull();
    });
  }
});

describe("contar-prazo-judicial: fonte única das datas", () => {
  it("as férias publicadas no site coincidem, dia a dia, com a regra da LOSJ art. 28.º", () => {
    expect(confrontarFerias(prazos)).toBeGreaterThanOrEqual(4);
    const ferias2027 = feriasJudiciais(2027);
    expect(ferias2027.map((p) => [p.inicio, p.fim])).toEqual([
      ["2027-01-01", "2027-01-03"], ["2027-03-21", "2027-03-29"], ["2027-07-16", "2027-08-31"], ["2027-12-22", "2027-12-31"],
    ]);
    expect(emFerias("2027-03-20")).toBeNull();
    expect(emFerias("2027-03-21")).not.toBeNull();
  });

  it("os feriados nacionais de 2027 usados são exatamente os da página /feriados-nacionais-2027/", () => {
    const pagina = prazos.find((p: { id: string }) => p.id === "feriados-nacionais-2027");
    expect(holidays(2027).map(([d]) => d)).toEqual(pagina.datas);
    expect(easter(2027)).toBe("2027-03-28");
    expect(easter(2028)).toBe("2028-04-16");
  });

  it("nenhuma data ISO escrita à mão nas bibliotecas (só regras)", () => {
    for (const f of ["lib/calendario-judicial.mjs", "lib/prazo-judicial.mjs"]) {
      const code = fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
      expect(code.match(/\b\d{4}-\d{2}-\d{2}\b/g), f).toBeNull();
    }
  });

  it("os 308 feriados municipais da ferramenta vêm de municipios.json", () => {
    expect(Object.keys(dados.municipais).length).toBe(308);
    expect(dados.anosMunicipais).toEqual([2027]);
  });
});

describe("contar-prazo-judicial: pré-visualização noindex e publicação", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dl-prazo-"));
  const build = (nome: string, extra: Record<string, string>) => {
    const out = path.join(tmp, nome);
    execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, MIRR_PACOTES: "0", BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-22", DIST_DIR: out, ...extra }, stdio: "pipe" });
    return out;
  };
  const files = (dir: string): string[] => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name))).sort();

  it("isola a prévia e publica só a ferramenta, a ligação em Juristas, os cabeçalhos locais e a entrada no sitemap", () => {
    const prod = build("sem-ferramenta", { PRAZO_JUDICIAL: "0" });
    const publicada = build("publicada", {});
    const prev = build("prev", { FERRAMENTAS_PREVIEW: "1" });
    const fp = files(prod), fv = files(prev);
    expect(fp.some((f) => f.includes("contar-prazo"))).toBe(false);
    expect(fv.filter((f) => !fp.includes(f))).toEqual(["contar-prazo-judicial/calendario-judicial.mjs", "contar-prazo-judicial/index.html", "contar-prazo-judicial/prazo-judicial.mjs", "contar-prazo-judicial/ui.mjs"]);
    expect(fp.filter((f) => !fv.includes(f))).toEqual([]);
    const mudou = fp.filter((f) => fs.readFileSync(path.join(prod, f), "utf8") !== fs.readFileSync(path.join(prev, f), "utf8"));
    expect(mudou).toEqual(["_headers", "sector/juristas/index.html"]);
    // produção sem noindex e sem a ferramenta
    for (const f of fp.filter((x) => x.endsWith(".html") && !["404.html", "cancelar/index.html", "confirmar/index.html", "as-minhas-datas/index.html"].includes(x))) {
      const h = fs.readFileSync(path.join(prod, f), "utf8");
      expect(h, f).not.toContain("noindex");
      expect(h, f).not.toContain("/contar-prazo-judicial/");
    }
    // pré-visualização: página noindex, fora do sitemap, uma única ligação, só em Juristas
    const pagina = fs.readFileSync(path.join(prev, "contar-prazo-judicial/index.html"), "utf8");
    expect(pagina).toContain('<meta name="robots" content="noindex">');
    expect(fs.readFileSync(path.join(prev, "sitemap.xml"), "utf8")).not.toContain("contar-prazo");
    expect(fs.readFileSync(path.join(prev, "_headers"), "utf8")).toContain("X-Robots-Tag: noindex");
    const comLigacao = fv.filter((f) => f.endsWith(".html") && !f.startsWith("contar-prazo-judicial/") && fs.readFileSync(path.join(prev, f), "utf8").includes('href="/contar-prazo-judicial/"'));
    expect(comLigacao).toEqual(["sector/juristas/index.html"]);
    expect(fs.readFileSync(path.join(prev, "sector/juristas/index.html"), "utf8").split('href="/contar-prazo-judicial/"').length - 1).toBe(1);
    // dados da página = municipios.json; disclaimer presente; formulário com etiquetas
    const dj = JSON.parse(pagina.match(/<script type="application\/json" id="dados">(.*?)<\/script>/)![1]);
    expect(dj.municipais).toEqual(dados.municipais);
    expect(pagina).toContain("Esta ferramenta é informativa e não presta aconselhamento jurídico.");
    expect(pagina.indexOf('role="note"')).toBeLessThan(pagina.indexOf('<form id="f"'));
    expect(files(publicada)).toEqual(fv);
    const alterados = fv.filter(f => !fs.readFileSync(path.join(prev, f)).equals(fs.readFileSync(path.join(publicada, f))));
    expect(alterados).toEqual(["_headers", "contar-prazo-judicial/index.html", "sitemap.xml"]);
    const html = fs.readFileSync(path.join(publicada, "contar-prazo-judicial/index.html"), "utf8");
    expect(html).toBe(pagina.replace('content="noindex"', 'content="index,follow,max-snippet:-1,max-image-preview:large"'));
    expect(html).not.toContain("noindex");
    const headers = fs.readFileSync(path.join(publicada, "_headers"), "utf8");
    expect(headers).not.toContain("noindex");
    expect(headers).toContain("/contar-prazo-judicial/*.mjs");
    const sitemap = fs.readFileSync(path.join(publicada, "sitemap.xml"), "utf8");
    expect(sitemap.split("<loc>https://www.datalimite.pt/contar-prazo-judicial/</loc>")).toHaveLength(2);
    expect(pagina).toContain("<label");
    for (const id of ["inicio", "dias", "regiao", "concelho", "urgente"]) expect(pagina).toContain(`id="${id}"`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }, 120000);
});
