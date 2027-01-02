// datalimite.pt: hub /pagamentos-seguranca-social-2027/ (pré-visualização noindex).
// G0: cada data nas páginas é igual à do JSON (fonte única); cada linha cita o PDF oficial; meses sem PDF não têm datas.
// LOTE=1|2 limita os testes por página aos itens do lote (progresso por página).
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { JSDOM } from "jsdom";
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";

const SRC = path.resolve(__dirname, "../datalimite");
const HUB = "pagamentos-seguranca-social-2027";
const NP = "ainda não publicado pela Segurança Social";
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const dados = JSON.parse(fs.readFileSync(path.join(SRC, "pagamentos", "pagamentos-ss-2027.json"), "utf8"));
const paginaJan = fs.readFileSync(path.resolve(__dirname, "fixtures/ss-pagina-janeiro-2027.txt"), "utf8");
const SLUGS = MESES.map((m) => m.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
const LOTES: Record<string, string[]> = {
  "1": ["hub", ...SLUGS.slice(0, 7)],
  "2": SLUGS.slice(7),
};
const noLote = (id: string) => !process.env.LOTE || (LOTES[process.env.LOTE] || []).includes(id);

type Linha = { meios?: string; id: string; prestacao: string; transferencia: string; vale_correio_a_partir: string | null; citacao: string };
type Mes = { fonte_tipo?: string; ano: number; mes: number; slug: string; estado: string; pdf_url: string | null; lido_em?: string; verificado_em?: string; linhas: Linha[] };

function construir(jsonOverride?: unknown, preview = true, extra: Record<string, string> = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dl-pag-"));
  fs.cpSync(SRC, path.join(tmp, "datalimite"), { recursive: true, filter: (s) => !/[\\/](dist[^\\/]*|node_modules)([\\/]|$)/.test(s) });
  if (jsonOverride) fs.writeFileSync(path.join(tmp, "datalimite", "pagamentos", "pagamentos-ss-2027.json"), JSON.stringify(jsonOverride));
  execFileSync("node", ["build.mjs"], { cwd: path.join(tmp, "datalimite"), env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2027-01-02", ...(preview ? { PAGAMENTOS_PREVIEW: "1" } : {}), ...extra }, stdio: "pipe" });
  return { tmp, dist: path.join(tmp, "datalimite", "dist") };
}
const dom = (dist: string, rel: string) => new JSDOM(fs.readFileSync(path.join(dist, rel, "index.html"), "utf8")).window.document;
const ptData = (s: string) => { const m = s.match(/(\d{1,2}) de ([a-zç]+) de (\d{4})/)!; return `${m[3]}-${String(MESES.indexOf(m[2]) + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`; };
const pagina = (m: Mes) => (m.ano === 2027 ? `${HUB}/${m.slug}` : null);

function verificarMes(doc: Document, m: Mes) {
  const rows = [...doc.querySelectorAll(`#tabela-${m.slug} tbody tr`)];
  if (m.estado === "nao_publicado") {
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.textContent).toContain(NP);
      expect(r.querySelectorAll("time"), "mês não publicado sem datas").toHaveLength(0);
    }
    expect(doc.querySelector(".answer")!.textContent!.startsWith(NP[0].toUpperCase() + NP.slice(1))).toBe(true);
    return;
  }
  expect(rows).toHaveLength(m.linhas.length);
  for (const l of m.linhas) {
    const r = doc.querySelector(`#tabela-${m.slug} tr[data-linha="${l.id}"]`)!;
    expect(r, l.id).not.toBeNull();
    const tempos = [...r.querySelectorAll("time")].map((t) => t.getAttribute("datetime"));
    expect(tempos[0], `${l.id} transferência`).toBe(l.transferencia);
    const vale = l.vale_correio_a_partir;
    if (m.fonte_tipo === "pagina") expect(r.textContent, `${l.id} meios`).toContain(l.meios!);
    else if (vale) expect(tempos[1], `${l.id} vale`).toBe(vale);
    else expect(r.textContent).toContain("Não aplicável");
    expect(tempos[tempos.length - 1], `${l.id} lido em`).toBe(m.lido_em);
    const a = r.querySelector("a")!;
    expect(a.getAttribute("href"), l.id).toBe(m.pdf_url);
    expect(r.querySelector("q")!.textContent, l.id).toBe(l.citacao);
  }
}

let prod: { tmp: string; dist: string };
let prev: { tmp: string; dist: string };
beforeAll(() => { prod = construir(undefined, false); prev = construir(); }, 120000);
afterAll(() => { for (const b of [prod, prev]) if (b) fs.rmSync(b.tmp, { recursive: true, force: true }); });

describe("pagamentos SS: dados (fonte única)", () => {
  it("12 meses de 2027 mais o último calendário publicado, sem duplicados", () => {
    const m27 = dados.meses.filter((m: Mes) => m.ano === 2027);
    expect(m27.map((m: Mes) => m.mes)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(dados.meses.filter((m: Mes) => m.ano !== 2027).length).toBeGreaterThanOrEqual(1);
  });
  it("meses publicados: PDF oficial https da seg-social.pt, leitura ISO, linhas citadas e datas iguais às da citação", () => {
    for (const m of dados.meses.filter((x: Mes) => x.estado === "publicado") as Mes[]) {
      expect(m.pdf_url).toMatch(/^https:\/\/www\.seg-social\.pt\//);
      expect(m.lido_em).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(m.linhas.length).toBeGreaterThan(0);
      for (const l of m.linhas) {
        expect(m.ano, l.id).toBe(+l.transferencia.slice(0, 4));
        expect(+l.transferencia.slice(5, 7), l.id).toBe(m.mes);
        if (m.fonte_tipo === "pagina") continue;
        expect(ptData(l.citacao), `${l.id}: transferência = data da citação`).toBe(l.transferencia);
        if (l.vale_correio_a_partir) expect(l.citacao.split("a partir de ")[1] && ptData(l.citacao.split("a partir de ")[1]), l.id).toBe(l.vale_correio_a_partir);
        else expect(l.citacao, l.id).toContain("apenas por transferência bancária");
      }
    }
  });
  it("todo o mês publicado tem o texto do PDF em tests/fixtures e cada citação existe literalmente nele", () => {
    const publicados = (dados.meses as Mes[]).filter((m) => m.estado === "publicado");
    expect(publicados.length).toBeGreaterThanOrEqual(1);
    for (const m of publicados) {
      const f = path.resolve(__dirname, `fixtures/ss-calendario-${m.slug}.txt`);
      if (m.pdf_url?.includes("fixture-teste") || m.fonte_tipo === "pagina") continue;
      expect(fs.existsSync(f), `falta ${path.basename(f)} (pdftotext -layout do PDF oficial)`).toBe(true);
      const texto = fs.readFileSync(f, "utf8").replace(/\s+/g, " ");
      for (const l of m.linhas) expect(texto, `${m.slug}/${l.id}`).toContain(l.citacao);
    }
    const dez = (dados.meses as Mes[]).find((m) => m.ano === 2026 && m.mes === 12)!;
    expect(dez.linhas.length).toBe(14);
  });
  it("meses sem PDF não têm datas nem ligação ao PDF (nunca estimados)", () => {
    for (const m of dados.meses.filter((x: Mes) => x.estado === "nao_publicado") as Mes[]) {
      expect(m.linhas, `${m.slug}`).toHaveLength(0);
      expect(m.pdf_url).toBeNull();
      expect(m.verificado_em).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(dados.texto_nao_publicado).toBe(NP);
  });
});

describe("pagamentos SS: páginas", () => {
  if (noLote("hub")) it("caso hub", () => {
    const doc = dom(prev.dist, HUB);
    expect(doc.querySelector('meta[name="robots"]')!.getAttribute("content")).toBe("noindex");
    expect(doc.querySelector("h1")!.textContent).toMatch(/Quando paga a Segurança Social em 2027\?/);
    const linhas = [...doc.querySelectorAll("#meses-2027 tbody tr")];
    expect(linhas).toHaveLength(12);
    dados.meses.filter((m: Mes) => m.ano === 2027).forEach((m: Mes, i: number) => {
      expect(linhas[i].querySelector("a")!.getAttribute("href")).toBe(`/${HUB}/${m.slug}/`);
      expect(fs.existsSync(path.join(prev.dist, HUB, m.slug, "index.html")), m.slug).toBe(true);
      expect(linhas[i].textContent).toContain(m.estado === "publicado" ? "Publicado" : NP);
    });
    const ult = (dados.meses as Mes[]).filter((m) => m.estado === "publicado").pop()!;
    verificarMes(doc, ult);
  });
  for (const m of (dados.meses as Mes[]).filter((x) => x.ano === 2027)) {
    if (!noLote(m.slug)) continue;
    it(`caso ${m.slug}`, () => {
      const rel = pagina(m)!;
      const html = fs.readFileSync(path.join(prev.dist, rel, "index.html"), "utf8");
      const doc = dom(prev.dist, rel);
      expect(doc.querySelector('meta[name="robots"]')!.getAttribute("content")).toBe("noindex");
      expect(doc.querySelector("title")!.textContent).toContain(`Quando paga a Segurança Social em ${MESES[m.mes - 1]} de 2027?`);
      expect(doc.querySelector("h1")!.textContent).toBe(`Quando paga a Segurança Social em ${MESES[m.mes - 1]} de 2027?`);
      expect(doc.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe(`https://www.datalimite.pt/${rel}/`);
      expect(doc.querySelector('a[href^="https://www.seg-social.pt/ptss/pssd/pagamentos"]')).not.toBeNull();
      verificarMes(doc, m);
      expect(html).not.toMatch(/Gymboree/i);
    });
  }
});

describe("pagamentos SS: janeiro de 2027 = página oficial (job 2387)", () => {
  const jan = () => (dados.meses as (Mes & { pdf_sha256: string })[]).find((m) => m.ano === 2027 && m.mes === 1)!;
  it("a transcrição oficial guardada tem o sha256 registado, o URL é da seg-social.pt e a leitura é de 02/01/2027", () => {
    expect(createHash("sha256").update(fs.readFileSync(path.resolve(__dirname, "fixtures/ss-pagina-janeiro-2027.txt"))).digest("hex")).toBe(jan().pdf_sha256);
    expect(jan().pdf_url).toBe("https://www.seg-social.pt/ptss/pssd/pagamentos");
    expect(jan().lido_em).toBe("2027-01-02");
    expect(jan().fonte_tipo).toBe("pagina");
  });
  it("as 10 linhas de janeiro são exatamente as da página oficial e o dia e mês da linha = a data do JSON", () => {
    const MC = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
    const bloco = paginaJan.split("\nfevereiro 2027")[0].split("\njaneiro 2027\n").pop()!;
    const oficiais = bloco.split("\n").map((s) => s.trim()).filter(Boolean);
    expect(oficiais).toHaveLength(10);
    expect(jan().linhas.map((l) => l.citacao)).toEqual(oficiais);
    for (const l of jan().linhas) {
      const [dia, mes] = l.citacao.split(" ");
      expect(l.transferencia, l.id).toBe(`2027-${String(MC.indexOf(mes) + 1).padStart(2, "0")}-${dia}`);
    }
  });
  it("fevereiro a dezembro de 2027 ficam «ainda não publicado», sem datas", () => {
    for (const m of (dados.meses as Mes[]).filter((x) => x.ano === 2027 && x.mes > 1)) { expect(m.estado).toBe("nao_publicado"); expect(m.linhas).toHaveLength(0); }
  });
});

describe("pagamentos SS: publicação (indexável, no sitemap) e pré-visualização", () => {
  it("produção: 13 páginas sem noindex, no sitemap e sem X-Robots-Tag", () => {
    const todas = fs.readdirSync(path.join(prod.dist, HUB), { recursive: true }).filter((f) => String(f).endsWith("index.html"));
    expect(todas).toHaveLength(13);
    for (const f of todas) { const h = fs.readFileSync(path.join(prod.dist, HUB, String(f)), "utf8"); expect(h).not.toContain("noindex"); expect(h).toContain("index,follow"); }
    const sm = fs.readFileSync(path.join(prod.dist, "sitemap.xml"), "utf8");
    expect(sm).toContain(`https://www.datalimite.pt/${HUB}/`);
    expect(sm).toContain(`https://www.datalimite.pt/${HUB}/janeiro/`);
    expect(fs.readFileSync(path.join(prod.dist, "_headers"), "utf8")).not.toContain("pagamentos-seguranca-social");
  });
  it("com PAGAMENTOS_PREVIEW=1 o hub fica fora do sitemap e com X-Robots-Tag noindex", () => {
    expect(fs.readFileSync(path.join(prev.dist, "sitemap.xml"), "utf8")).not.toContain("pagamentos-seguranca-social");
    expect(fs.readFileSync(path.join(prev.dist, "_headers"), "utf8")).toMatch(/\/pagamentos-seguranca-social-2027\/\*\n  X-Robots-Tag: noindex/);
  });
  it("PAGAMENTOS_ABERTO=0 desliga o hub", () => {
    const b = construir(undefined, false, { PAGAMENTOS_ABERTO: "0" });
    try { expect(fs.existsSync(path.join(b.dist, HUB))).toBe(false); } finally { fs.rmSync(b.tmp, { recursive: true, force: true }); }
  });
  it("tabelas com scroll horizontal são regiões focáveis e com nome (teclado, G6)", () => {
    for (const rel of [HUB, ...SLUGS.map((m) => `${HUB}/${m}`)]) {
      const regioes = [...dom(prev.dist, rel).querySelectorAll(".pg-wrap")];
      expect(regioes.length, rel).toBeGreaterThan(0);
      for (const r of regioes) {
        expect(r.getAttribute("tabindex"), rel).toBe("0");
        expect(r.getAttribute("role"), rel).toBe("region");
        expect(r.getAttribute("aria-label"), rel).toMatch(/^Tabela: /);
      }
    }
  });
  it("todas as páginas do hub têm noindex", () => {
    const todas = fs.readdirSync(path.join(prev.dist, HUB), { recursive: true }).filter((f) => String(f).endsWith("index.html"));
    expect(todas).toHaveLength(13);
    for (const f of todas) expect(fs.readFileSync(path.join(prev.dist, HUB, String(f)), "utf8")).toContain('<meta name="robots" content="noindex">');
  });
});

describe("pagamentos SS: um mês de 2027 publicado entra pelo mesmo JSON (fixture sintética)", () => {
  it("as datas da página são as do JSON e o PDF e a leitura aparecem em cada linha", () => {
    const copia = JSON.parse(JSON.stringify(dados));
    const jan = copia.meses.find((m: Mes) => m.ano === 2027 && m.mes === 2);
    Object.assign(jan, { estado: "publicado", lido_em: "2026-12-30", pdf_url: "https://www.seg-social.pt/storage1/files/fixture-teste.pdf", pdf_titulo: "fixture", nota_oficial: "Fixture. As pensões de fevereiro de 2027 são pagas no dia 8 de fevereiro de 2027.", linhas: [
      { id: "pensoes", prestacao: "Pensões", grupo: "pensoes", transferencia: "2027-02-08", vale_correio_a_partir: "2027-02-08", citacao: "Pensões: pagamento a 8 de fevereiro de 2027 por transferência bancária; por vale de correio a partir de 8 de fevereiro de 2027." },
      { id: "rsi", prestacao: "Rendimento Social de Inserção (RSI)", grupo: "rsi", transferencia: "2027-02-21", vale_correio_a_partir: null, citacao: "Rendimento Social de Inserção (RSI): pagamento a 21 de fevereiro de 2027, apenas por transferência bancária." },
    ] });
    delete jan.verificado_em; jan.verificado_em = "2026-12-22";
    const b = construir(copia);
    try { verificarMes(dom(b.dist, `${HUB}/fevereiro`), jan); expect(dom(b.dist, `${HUB}/fevereiro`).querySelector(".answer")!.textContent).toContain("8 de fevereiro de 2027"); expect(dom(b.dist, HUB).querySelector('#meses-2027 tr[data-mes="fevereiro"]')!.textContent).toContain("Publicado"); }
    finally { fs.rmSync(b.tmp, { recursive: true, force: true }); }
  });
});
