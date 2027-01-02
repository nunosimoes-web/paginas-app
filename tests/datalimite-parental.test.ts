// datalimite.pt: simulador «Licença parental 2027». Regras (Lei n.º 71-C/2026, DR n.º 251/2026, e DL 91/2009, art. 30.º), página, aviso de estado e pré-visualização noindex.
import { describe, it, expect, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { JSDOM, VirtualConsole } from "jsdom";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { calcular, percentagem, regimeAplicavel, ESTADO, REGRAS, type EntradaSimulacao, type ResultadoSimulacao } from "../datalimite/lib/parental.mjs";

const ROOT = path.resolve(__dirname, "../datalimite");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dl-parental-"));
const PROD = path.join(tmp, "prod");
const PREV = path.join(tmp, "preview");
const build = (dir: string, extra: Record<string, string> = {}) =>
  execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-22", DIST_DIR: dir, ...extra }, stdio: "pipe" });
const html = (dir: string, rel = "licenca-parental-2027/index.html") => fs.readFileSync(path.join(dir, rel), "utf8");

describe("licença parental: regras", () => {
  it("regime atual: artigo 30.º do DL 91/2009 (DR consolidado)", () => {
    const esperado: [number, string, number][] = [[120, "nao", 100], [150, "nao", 80], [150, "sim", 100], [180, "sim", 83], [180, "pai60", 90]];
    for (const [dias, partilha, pct] of esperado) expect(percentagem("atual", dias, partilha), `${dias}/${partilha}`).toMatchObject({ disponivel: true, pct });
  });

  it("regime novo: Lei n.º 71-C/2026, artigo 5.º (art. 30.º do DL 91/2009) (150/83/100/86/90)", () => {
    const esperado: [number, string, number][] = [[150, "nao", 100], [150, "sim", 100], [150, "pai60", 100], [180, "nao", 83], [180, "sim", 100], [180, "pai60", 100], [210, "sim", 86], [210, "pai60", 90]];
    for (const [dias, partilha, pct] of esperado) expect(percentagem("novo", dias, partilha), `${dias}/${partilha}`).toMatchObject({ disponivel: true, pct });
  });

  it("combinações que não existem dizem porquê", () => {
    for (const [r, dias, partilha] of [["atual", 210, "sim"], ["atual", 180, "nao"], ["atual", 120, "sim"], ["novo", 120, "nao"], ["novo", 210, "nao"]] as const) {
      const p = percentagem(r, dias, partilha);
      expect(p.disponivel, `${r}/${dias}/${partilha}`).toBe(false);
      assert(!p.disponivel);
      expect(p.motivo.length).toBeGreaterThan(20);
    }
    expect(REGRAS.atual.some((l: { dias: number }) => l.dias === 210)).toBe(false);
  });

  it("o regime vale pela data em que a licença começa (artigo 8.º)", () => {
    expect(regimeAplicavel("2026-12-31")).toBe("atual");
    expect(regimeAplicavel("2027-01-01")).toBe("novo");
    expect(regimeAplicavel("2027-06-30")).toBe("novo");
  });

  it("parto a 15/01/2027, 150 dias: regime novo, 100 %, datas certas", () => {
    const entrada: EntradaSimulacao = { parto: "2027-01-15", partilha: "nao", opcao: 150 };
    const r: ResultadoSimulacao = calcular(entrada);
    expect(r.ok).toBe(true);
    assert(r.ok);
    expect(r.aplica).toBe("novo");
    expect(r.regimes.novo).toMatchObject({ pct: 100, inicio: "2027-01-15", fim: "2027-06-13", maeObrigatorioAte: "2027-02-25", partilhaDesde: "2027-02-26" });
    expect(r.regimes.atual).toMatchObject({ pct: 80, fim: "2027-06-13" });
    expect(r.dica).toBeNull();
  });

  it("início em dezembro com parto em janeiro: fica o regime atual e há aviso", () => {
    const r = calcular({ parto: "2027-01-10", inicio: "2026-12-20", partilha: "sim", opcao: 180 });
    assert(r.ok);
    expect(r.aplica).toBe("atual");
    expect(r.regimes.atual).toMatchObject({ pct: 83 });
    expect(r.regimes.novo).toMatchObject({ pct: 100 });
    expect(r.dica).toMatch(/regime atual/);
    const rJaneiro = calcular({ parto: "2027-01-10", inicio: "2027-01-01", partilha: "sim", opcao: 180 });
    assert(rJaneiro.ok);
    expect(rJaneiro.aplica).toBe("novo");
  });

  it("210 dias com o pai a gozar 60: 90 % no novo e inexistente no atual", () => {
    const r = calcular({ parto: "2027-03-01", partilha: "pai60", opcao: 210 });
    assert(r.ok);
    expect(r.regimes.novo).toMatchObject({ pct: 90, fim: "2027-09-26" });
    expect(r.regimes.atual.disponivel).toBe(false);
  });

  it("rejeita entradas inválidas", () => {
    expect(calcular({ parto: "", opcao: 150 }).ok).toBe(false);
    expect(calcular({ parto: "2027-02-30", opcao: 150 }).ok).toBe(false);
    expect(calcular({ parto: "2031-01-01", opcao: 150 }).ok).toBe(false);
    expect(calcular({ parto: "2027-01-15", opcao: 100 }).ok).toBe(false);
    expect(calcular({ parto: "2027-01-15", opcao: 150, partilha: "x" }).ok).toBe(false);
    expect(calcular({ parto: "2027-01-15", inicio: "2026-12-01", opcao: 150 }).ok).toBe(false);
    expect(calcular({ parto: "2027-01-15", inicio: "2027-01-16", opcao: 150 }).ok).toBe(false);
  });

  it("a lei está marcada como publicada, com o número e a data de Diário da República", () => {
    expect(ESTADO.publicada).toBe(true);
    expect(ESTADO.diploma).toBe("Lei n.º 71-C/2026, de 30 de dezembro");
    expect(ESTADO.publicacao).toMatch(/Diário da República n\.º 251\/2026, 1\.º Suplemento.*30\/12\/2026/);
    expect(ESTADO.diplomaUrl).toBe("https://diariodarepublica.pt/dr/detalhe/lei/71-c-2026-1208717979");
    expect(ESTADO.aplicaDesde).toBe("2027-01-01");
    expect(ESTADO.verificadoDR).toBe("2027-01-02");
  });
});

describe("licença parental: página", () => {
  beforeAll(() => { build(PROD); build(PREV, { PREVIEW: "1" }); }, 60000);

  it("existe, está no sitemap e no llms.txt e só acrescenta isto à produção", () => {
    const p = html(PROD);
    expect(p).toContain("<h1>Licença parental 2027: quantos dias e quanto recebo</h1>");
    expect(p).toContain('<link rel="canonical" href="https://www.datalimite.pt/licenca-parental-2027/">');
    expect(html(PROD, "sitemap.xml")).toContain("https://www.datalimite.pt/licenca-parental-2027/");
    expect(html(PROD, "llms.txt")).toContain("/licenca-parental-2027/");
  });

  it("mostra o aviso «lei publicada» com número, data, artigos 8.º e 9.º e o Orçamento do Estado", () => {
    const dom = new JSDOM(html(PROD));
    const b = dom.window.document.querySelector("aside.pl-estado");
    expect(b?.getAttribute("data-estado")).toBe("publicada");
    expect(b?.textContent).toMatch(/Lei publicada: Lei n\.º 71-C\/2026, de 30 de dezembro/);
    expect(b?.textContent).toMatch(/Diário da República n\.º 251\/2026, 1\.º Suplemento/);
    expect(b?.textContent).toMatch(/1 de janeiro de 2027/);
    expect(b?.textContent).toMatch(/Lei n\.º 71-D\/2026, de 31 de dezembro/);
    const texto = dom.window.document.querySelector("article")!.textContent!;
    expect(texto).toContain("aplica-se às licenças parentais iniciais e licenças parentais exclusivas do pai cujo gozo se inicie a partir do dia 1 de janeiro de 2027");
    expect(texto).toContain("entra em vigor com a lei do Orçamento do Estado subsequente à sua publicação");
    expect(texto).not.toMatch(/aguarda publicação|ainda não (saiu|está publicad)|texto aprovado/i);
  });

  it("cita as fontes e não tem marca nem ligações excluídas", () => {
    const p = html(PROD);
    for (const u of ["parlamento.pt/ActividadeParlamentar", "presidencia.pt/atualidade", "diariodarepublica.pt/dr/detalhe/lei/71-c-2026-1208717979", "diariodarepublica.pt/dr/detalhe/lei/71-d-2026-1208661855", "legislacao-consolidada/decreto-lei/2009-70157403"]) expect(p).toContain(u);
    expect(p).not.toMatch(/gymboree/i);
    expect(p).not.toMatch(/href="https?:\/\/[^"]*(cognixhub|parentalidade\.)[^"]*"/i); // sem ligação à Parentalidade: não há espaço de ligação neste site
  });

  it("pré-visualização: noindex no HTML e no cabeçalho; produção sem noindex", () => {
    expect(html(PREV)).toContain('<meta name="robots" content="noindex">');
    expect(html(PREV, "index.html")).toContain('<meta name="robots" content="noindex">');
    expect(html(PREV, "_headers")).toMatch(/X-Robots-Tag: noindex/);
    expect(html(PROD)).toContain("index,follow");
    expect(html(PROD)).not.toMatch(/name="robots" content="noindex"/);
    expect(html(PROD, "_headers")).not.toMatch(/^\/\*\n\s+X-Robots-Tag/); // sem noindex global (outras páginas de pré-visualização têm o seu)
    expect(html(PROD, "_headers")).not.toMatch(/licenca-parental/);
    expect(html(PROD, "index.html")).not.toMatch(/name="robots" content="noindex"/);
  });

  it("simulador no navegador: calcula nos dois regimes e destaca o que se aplica", () => {
    const vc = new VirtualConsole();
    const dom = new JSDOM(html(PROD), { runScripts: "dangerously", url: "https://www.datalimite.pt/licenca-parental-2027/", virtualConsole: vc, pretendToBeVisual: true });
    const d = dom.window.document;
    const f = d.getElementById("pl-form") as HTMLFormElement;
    const set = (n: string, v: string) => { (f.elements.namedItem(n) as HTMLInputElement).value = v; };
    set("parto", "2027-01-15"); set("opcao", "180"); set("partilha", "sim"); set("inicio", "");
    f.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
    const out = d.getElementById("pl-out")!;
    expect(out.textContent).toMatch(/aplica-se o regime novo/);
    expect(out.textContent).not.toMatch(/ainda não está publicado/);
    expect(out.querySelectorAll(".pl-card").length).toBe(2);
    expect(out.querySelector(".pl-card.on")?.textContent).toMatch(/100 % da remuneração/);
    expect(out.textContent).toMatch(/15 de janeiro de 2027 a 13 de julho de 2027/);
    set("inicio", "2026-12-20"); set("parto", "2027-01-10");
    f.dispatchEvent(new dom.window.Event("change"));
    expect(out.textContent).toMatch(/aplica-se o regime atual/);
    expect(out.querySelector(".pl-card.on")?.textContent).toMatch(/83 % da remuneração/);
    set("parto", "");
    f.dispatchEvent(new dom.window.Event("change"));
    expect(out.querySelector(".pl-erro")?.textContent).toMatch(/data prevista do parto/);
  });
});
