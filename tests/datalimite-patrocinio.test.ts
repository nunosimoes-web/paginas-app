// datalimite.pt: patrocínio de sector. Formato (1 por sector, rotulado, nunca mexe em datas), página /patrocinar/ em rascunho (noindex, sem preço) e números com fonte e data (G4).
import { describe, it, expect, beforeAll } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "dl-patrocinio-"));
const D = { prod: path.join(TMP, "prod"), prev: path.join(TMP, "prev"), spon: path.join(TMP, "spon") };
const SECTORES = ["particulares", "empresas", "independentes", "estudantes", "juristas"];
const FIXTURE = path.join(TMP, "patrocinios.json");
const fixture = { sectores: { empresas: { marca: "Marca <Exemplo>", texto: "Apoio ao sector Empresas.", url: "https://exemplo.pt/?a=1&b=2", desde: "2026-01-01" } } };

function build(dist: string, extra: Record<string, string> = {}) {
  execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-22", DIST_DIR: dist, ...extra }, stdio: "pipe" });
}
const read = (dist: string, rel: string) => fs.readFileSync(path.join(dist, rel), "utf8");
function walk(dir: string, base = dir): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name))]));
}
const strip = (html: string) => html.replace(/<aside class="patrocinio"[\s\S]*?<\/aside>/, "");

describe("patrocínio: validação do formato", () => {
  let m: typeof import("../datalimite/patrocinio.mjs");
  const numeros = JSON.parse(fs.readFileSync(path.join(ROOT, "patrocinio/numeros.json"), "utf8"));
  beforeAll(async () => { m = await import("../datalimite/patrocinio.mjs"); });

  it("sem patrocinadores, os dados em produção são válidos e vazios", () => {
    const dados = m.carregar(undefined, "");
    expect(dados.patrocinios.sectores).toEqual({});
    expect(() => m.validar(dados, SECTORES)).not.toThrow();
  });

  it("aceita um patrocinador completo e rejeita marcas fora do formato", () => {
    expect(() => m.validar({ patrocinios: fixture, numeros }, SECTORES)).not.toThrow();
    const mau = (e: object, sec = "empresas") => () => m.validar({ patrocinios: { sectores: { [sec]: { ...fixture.sectores.empresas, ...e } } }, numeros }, SECTORES);
    expect(mau({ url: "http://exemplo.pt" })).toThrow(/https/);
    expect(mau({ marca: "" })).toThrow(/marca/);
    expect(mau({ marca: "x".repeat(61) })).toThrow(/marca/);
    expect(mau({ texto: "x".repeat(161) })).toThrow(/texto/);
    expect(mau({ desde: "amanhã" })).toThrow(/ISO/);
    expect(mau({}, "sector-inventado")).toThrow(/desconhecido/);
  });

  it("o patrocinador não pode trazer campos que mexam em datas, ordem ou prazos", () => {
    for (const campo of ["datas", "ordem", "prazo", "posicao", "texto_prazo"]) {
      expect(() => m.validar({ patrocinios: { sectores: { empresas: { ...fixture.sectores.empresas, [campo]: "x" } } }, numeros }, SECTORES), campo).toThrow(/não permitido/);
    }
  });

  it("só um patrocinador por sector: a estrutura tem de ser um objeto por sector", () => {
    expect(() => m.validar({ patrocinios: { sectores: [fixture.sectores.empresas] }, numeros }, SECTORES)).toThrow(/objeto/);
  });

  it("G4: cada bloco de números tem fonte e data de leitura ISO", () => {
    for (const [nome, b] of Object.entries<{ fonte?: string; lido_em?: string }>(numeros)) {
      expect(b.fonte, nome).toBeTruthy();
      expect(b.lido_em, nome).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(() => m.validar({ patrocinios: { sectores: {} }, numeros: { gsc: { fonte: "x" } } }, SECTORES)).toThrow(/lido_em/);
    expect(() => m.validar({ patrocinios: { sectores: {} }, numeros: { gsc: { lido_em: "2026-12-22" } } }, SECTORES)).toThrow(/fonte/);
  });

  it("números coerentes: robôs somam o total e GSC tem cliques ≤ impressões", () => {
    expect(numeros.robos_ia.por_robo.reduce((a: number, b: { pedidos: number }) => a + b.pedidos, 0)).toBe(numeros.robos_ia.pedidos);
    expect(numeros.gsc.total.cliques).toBeLessThanOrEqual(numeros.gsc.total.impressoes);
    for (const v of Object.values<{ impressoes: number; cliques: number }>(numeros.gsc.sectores)) expect(v.cliques).toBeLessThanOrEqual(v.impressoes);
  });

  it("bloco: etiqueta «Patrocínio», escapa HTML, rel=sponsored e respeita desde/ate", () => {
    const ctx = { esc: (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), hoje: "2026-12-22" };
    const html = m.bloco("empresas", { patrocinios: fixture }, ctx);
    expect(html).toContain("Patrocínio");
    expect(html).toContain('rel="sponsored noopener"');
    expect(html).toContain("Marca &lt;Exemplo&gt;");
    expect(html).not.toContain("<Exemplo>");
    expect(m.bloco("juristas", { patrocinios: fixture }, ctx)).toBe("");
    expect(m.bloco("empresas", { patrocinios: { sectores: { empresas: { ...fixture.sectores.empresas, desde: "2027-03-13" } } } }, ctx)).toBe("");
    expect(m.bloco("empresas", { patrocinios: { sectores: { empresas: { ...fixture.sectores.empresas, ate: "2026-12-01" } } } }, ctx)).toBe("");
  });
});

describe("patrocínio: builds (produção, rascunho, com patrocinador de teste)", () => {
  beforeAll(() => {
    fs.writeFileSync(FIXTURE, JSON.stringify(fixture));
    build(D.prod);
    build(D.prev, { PATROCINAR_PREVIEW: "1" });
    build(D.spon, { PATROCINAR_PREVIEW: "1", PATROCINIOS_FILE: FIXTURE });
  }, 120000);

  it("produção sem a variável de rascunho: sem /patrocinar/, sem bloco, sem a palavra patrocínio nas páginas", () => {
    expect(fs.existsSync(path.join(D.prod, "patrocinar"))).toBe(false);
    for (const f of walk(D.prod).filter((x) => x.endsWith(".html"))) expect(read(D.prod, f), f).not.toMatch(/patroc[ií]n/i);
    expect(read(D.prod, "_headers")).not.toContain("patrocinar");
  });

  it("o rascunho só acrescenta /patrocinar/ e uma linha em _headers: o resto fica byte a byte igual à produção", () => {
    const a = walk(D.prod), b = walk(D.prev);
    expect(b.filter((x) => !a.includes(x))).toEqual(["patrocinar/index.html"]);
    expect(a.filter((x) => !b.includes(x))).toEqual([]);
    for (const f of a.filter((x) => x !== "_headers")) expect(fs.readFileSync(path.join(D.prev, f)).equals(fs.readFileSync(path.join(D.prod, f))), f).toBe(true);
    expect(read(D.prev, "_headers")).toContain("/patrocinar/*\n  X-Robots-Tag: noindex");
  });

  it("/patrocinar/ é noindex, fora do sitemap, dos llms e das listas; sem preço nem contacto direto", () => {
    const html = read(D.prev, "patrocinar/index.html");
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toContain("index,follow");
    for (const f of ["sitemap.xml", "llms.txt", "llms-full.txt", "feed.xml", "prazos.json"]) expect(read(D.prev, f), f).not.toContain("patrocinar");
    const texto = html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
    expect(texto).not.toMatch(/\d\s?(€|euros?)|€\s?\d|\bIVA incluído\b/i);
    expect(html).not.toMatch(/mailto:|tel:/);
    expect(html).toContain("data-feedback");
    expect(html).toContain("Pedir proposta");
    expect(html).toContain("Patrocínio");
  });

  it("/patrocinar/: cada tabela de números traz data de leitura e fonte (G4)", () => {
    const html = read(D.prev, "patrocinar/index.html");
    const tabelas = html.match(/<table[\s\S]*?<\/table>\s*<p class="src">[\s\S]*?<\/p>/g) || [];
    expect(tabelas.length).toBe(3);
    for (const t of tabelas) { expect(t).toMatch(/lido a \d{1,2} de [a-zç]+ de \d{4}/); expect(t).toContain("Fonte:"); }
    expect(html).toContain("2 320");
  });

  it("com patrocinador de teste: o bloco aparece só na página do sector, depois da lista, e nada mais muda", () => {
    const comBloco = read(D.spon, "sector/empresas/index.html");
    expect(comBloco).toContain('<aside class="patrocinio"');
    expect(comBloco.lastIndexOf('<a class="item"')).toBeGreaterThan(0);
    expect(comBloco.indexOf("<aside")).toBeGreaterThan(comBloco.lastIndexOf('<a class="item"'));
    expect(strip(comBloco)).toBe(read(D.prod, "sector/empresas/index.html"));
    const a = walk(D.prod).filter((x) => x !== "sector/empresas/index.html" && x !== "_headers");
    for (const f of a) expect(fs.readFileSync(path.join(D.spon, f)).equals(fs.readFileSync(path.join(D.prod, f))), f).toBe(true);
  });

  it("o patrocinador não aparece em feeds, calendários, JSON nem emails (datas intocadas)", () => {
    for (const f of ["feed.xml", "feed.json", "prazos.json", "calendario.ics", "sector/empresas/empresas.ics", "sector/empresas/feed.xml", "llms.txt", "llms-full.txt"]) {
      expect(read(D.spon, f), f).not.toContain("Exemplo");
    }
    const mailer = fs.readdirSync(path.join(ROOT, "mailer")).filter((f) => f.endsWith(".js") || f.endsWith(".mjs"));
    for (const f of [...mailer.map((x) => path.join(ROOT, "mailer", x)), path.join(ROOT, "lib/mail.js")]) if (fs.existsSync(f)) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/patrocinio|patrocinios/i);
  });
});
