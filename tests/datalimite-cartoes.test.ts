// datalimite.pt: cartões «Prazos desta semana» (1080×1350). G0: cada data do cartão é igual à do prazos.json e o texto cabe.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync } from "node:child_process";
import { JSDOM } from "jsdom";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const CARTOES = path.join(ROOT, "cartoes");
const BUILD_DATE = "2026-12-22";
type Prazo = { id: string; titulo: string; datas?: (string | { data: string; descricao?: string; ambito?: string })[]; fonte_url?: string; entidade?: string; fonte_nome?: string; verificado?: string; sectores?: string[]; ocorrencias: string[] };

// Formatação reescrita aqui de propósito: o teste não usa as funções do gerador para validar o gerador.
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const D = (iso: string) => new Date(iso + "T12:00:00Z");
const longa = (iso: string) => `${D(iso).getUTCDate()} de ${MESES[D(iso).getUTCMonth()]} de ${D(iso).getUTCFullYear()}`;
const comSemana = (iso: string) => `${DIAS[D(iso).getUTCDay()]}, ${D(iso).getUTCDate()} de ${MESES[D(iso).getUTCMonth()]}`;
const mais = (iso: string, n: number) => new Date(D(iso).getTime() + n * 86400000).toISOString().slice(0, 10);

// Exclusões lidas aqui de forma independente do gerador.
const EXCLUIDOS: { id: string; data: string; motivo: string }[] = JSON.parse(fs.readFileSync(path.join(CARTOES, "excluidos.json"), "utf8"));
const excluida = (id: string, iso: string) => EXCLUIDOS.some((e) => e.id === id && e.data === iso);
// Rótulo esperado: a descrição da data (com âmbito) quando o prazo a traz; senão o título do prazo.
const rotulo = (p: Prazo, iso: string) => {
  const d = (p.datas || []).find((x) => typeof x === "object" && x.data === iso && x.descricao && x.ambito) as { descricao: string; ambito: string } | undefined;
  return d ? `${d.descricao} · ${d.ambito}` : p.titulo;
};

let prazos: Prazo[] = [];
let tmp = "";
let cartoes: typeof import("../datalimite/cartoes.mjs");
const pastas = fs.existsSync(CARTOES) ? fs.readdirSync(CARTOES).filter((f) => fs.statSync(path.join(CARTOES, f)).isDirectory()) : [];
const semanas = pastas.flatMap((p) => fs.readdirSync(path.join(CARTOES, p)).filter((f) => f.endsWith(".html")).map((f) => ({ pasta: p, semana: f.replace(".html", "") })));

beforeAll(async () => {
  // Build isolado numa cópia: não mexe no dist/ que os outros testes usam.
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dl-cartoes-test-"));
  const copia = path.join(tmp, "datalimite");
  fs.cpSync(ROOT, copia, { recursive: true, filter: (s) => !/[\\/](dist|node_modules|cartoes|\.wrangler)([\\/]|$)/.test(s) });
  execFileSync("node", [path.join(copia, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE }, stdio: "pipe" });
  prazos = JSON.parse(fs.readFileSync(path.join(copia, "dist", "prazos.json"), "utf8")).prazos;
  cartoes = await import("../datalimite/cartoes.mjs");
}, 120000);
afterAll(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

describe("cartões: datas iguais ao prazos.json", () => {
  it("há cartões gerados (janeiro de 2027: semanas de 04, 11, 18 e 25)", () => {
    const jan = semanas.filter((s) => s.pasta === "2027-01").map((s) => s.semana).sort();
    expect(jan).toEqual(["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"]);
  });

  for (const { pasta, semana } of semanas) {
    describe(`${pasta}/${semana}`, () => {
      const base = path.join(CARTOES, pasta, semana);
      const doc = () => new JSDOM(fs.readFileSync(base + ".html", "utf8")).window.document;

      it("semana de segunda a domingo; cada item tem data, título e id iguais aos do prazos.json", () => {
        const d = doc();
        expect(d.getElementById("cartao")!.getAttribute("data-semana")).toBe(semana);
        expect(D(semana).getUTCDay()).toBe(1);
        const fim = mais(semana, 6);
        const itens = [...d.querySelectorAll("li.item")];
        expect(itens.length).toBeGreaterThan(0);
        expect(itens.length).toBeLessThanOrEqual(5);
        const vistos = new Set<string>();
        let anterior = "";
        for (const li of itens) {
          const id = li.getAttribute("data-id")!;
          const p = prazos.find((x) => x.id === id);
          expect(p, `id inexistente no prazos.json: ${id}`).toBeTruthy();
          const t = li.querySelector("time")!;
          const iso = t.getAttribute("datetime")!;
          expect(p!.ocorrencias, `${id} não tem a data ${iso}`).toContain(iso);
          expect(iso >= semana && iso <= fim, `${id} ${iso} fora da semana`).toBe(true);
          expect(t.textContent, id).toBe(comSemana(iso));
          expect(li.querySelector(".t")!.textContent, id).toBe(rotulo(p!, iso));
          expect(excluida(id, iso), `${id} ${iso} está nas exclusões`).toBe(false);
          expect(li.querySelector(".f")!.textContent, id).toBe(`Fonte: ${p!.entidade || p!.fonte_nome}`);
          expect(vistos.has(id + iso), "item repetido").toBe(false);
          vistos.add(id + iso);
          expect(iso >= anterior, "ordem cronológica").toBe(true);
          anterior = iso;
        }
      });

      it("mostradas + «mais N» = todas as ocorrências da semana no prazos.json", () => {
        const d = doc();
        const total = prazos.flatMap((p) => p.ocorrencias.filter((o) => o >= semana && o <= mais(semana, 6) && !excluida(p.id, o))).length;
        const mostradas = d.querySelectorAll("li.item").length;
        const extra = /^\+ (\d+) prazos?\b/.exec(d.querySelector(".extra")!.textContent || "");
        expect(mostradas + (extra ? Number(extra[1]) : 0)).toBe(total);
        const j = JSON.parse(fs.readFileSync(base + ".json", "utf8"));
        expect(j.total_na_semana).toBe(total);
        expect(j.itens.map((i: { id: string; data: string }) => `${i.id} ${i.data}`)).toEqual([...d.querySelectorAll("li.item")].map((li) => `${li.getAttribute("data-id")} ${li.querySelector("time")!.getAttribute("datetime")}`));
      });

      it("data de verificação, fonte e site presentes; sem CTA de venda, preços nem marca antiga", () => {
        const d = doc();
        const ids = [...d.querySelectorAll("li.item")].map((li) => li.getAttribute("data-id")!);
        const j = JSON.parse(fs.readFileSync(base + ".json", "utf8"));
        const verifs = ids.map((id) => prazos.find((p) => p.id === id)!.verificado).filter(Boolean).sort() as string[];
        const esperado = verifs[0] || j.prazos_atualizado;
        const v = d.querySelector("[data-verificado]")!;
        expect(v.getAttribute("data-verificado")).toBe(esperado);
        expect(v.textContent).toBe(longa(esperado));
        const texto = d.querySelector("#cartao")!.textContent!;
        expect(texto).toMatch(/Prazos desta semana/);
        expect(texto).toMatch(/Fonte: /);
        expect(texto).toMatch(/Verificado a /);
        expect(texto).toMatch(/datalimite\.pt/);
        expect(texto).not.toMatch(/€|comprar|compre|subscrev|inscrev|assin|desconto|oferta|gr[aá]tis|cupão|Gymboree/i);
      });

      it("PNG de 1080×1350", () => {
        const b = fs.readFileSync(base + ".png");
        expect([...b.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
        expect(b.readUInt32BE(16)).toBe(1080);
        expect(b.readUInt32BE(20)).toBe(1350);
        expect(b.length).toBeGreaterThan(20000);
      });

      it("o texto cabe: estimativa conservadora (sem navegador)", () => {
        const d = doc();
        const titulos = [...d.querySelectorAll("li.item .t")].map((e) => e.textContent!);
        const px = cartoes.tamanhoTitulos(titulos);
        const declarado = Number(/font-size:(\d+)px/.exec((d.querySelector("li.item .t") as HTMLElement).getAttribute("style")!)![1]);
        expect(declarado).toBe(px);
        for (const t of titulos) expect(cartoes.quebrar(t, px, 1080 - 144).length, t).toBeLessThanOrEqual(2);
      });

      it("o texto cabe: medido no Chrome com a fonte real (ignorado sem Chrome)", (ctx) => {
        const bin = cartoes.procurarChrome();
        if (!bin) return ctx.skip();
        expect(cartoes.medirNoChrome(path.resolve(base + ".html"))).toBe("ok");
      }, 60000);

      it("regerar a partir do prazos.json atual dá o mesmo HTML e JSON (cartão não está desatualizado)", () => {
        const out = fs.mkdtempSync(path.join(tmp, "regerar-"));
        // O build isolado está em tmp; o gerador lê o seu prazos.json.
        cartoes.gerar({ prazosPath: path.join(tmp, "datalimite", "dist", "prazos.json"), semanas: [semana], out, png: false });
        const norm = (s: string) => s.replace(/url\("[^"]*public-sans-latin\.woff2"\)/, 'url("FONTE")');
        expect(norm(fs.readFileSync(path.join(out, semana + ".html"), "utf8"))).toBe(norm(fs.readFileSync(base + ".html", "utf8")));
        expect(fs.readFileSync(path.join(out, semana + ".json"), "utf8")).toBe(fs.readFileSync(base + ".json", "utf8"));
      });
    });
  }
});

describe("cartões de janeiro de 2027: 4 de janeiro e 11 de janeiro", () => {
  const ler = (semana: string) => JSON.parse(fs.readFileSync(path.join(CARTOES, "2027-01", semana + ".json"), "utf8"));
  it("4 de janeiro de 2027 é «Início do 2.º período letivo» (Despacho n.º 8368/2024, anexo I) e não «Fim do 1.º período e férias de Natal»", () => {
    const j = ler("2027-01-04");
    const it = j.itens.find((i: { id: string }) => i.id === "fim-1-periodo-ferias-natal-2026");
    expect(it.data).toBe("2027-01-04");
    expect(it.titulo).toMatch(/^Início do 2\.º período letivo · escolas públicas do continente, calendário de três períodos$/);
    expect(it.titulo).not.toMatch(/Fim do 1\.º|férias de Natal/i);
    expect(it.citacao.url).toBe("https://files.diariodarepublica.pt/2s/2024/07/143000000/0016600171.pdf");
    expect(it.citacao.texto).toContain("2.º 4 de janeiro de 2027");
    const html = fs.readFileSync(path.join(CARTOES, "2027-01", "2027-01-04.html"), "utf8");
    expect(html).toContain("Início do 2.º período letivo");
    expect(html).not.toContain("Fim do 1.º período e férias de Natal");
    // O mesmo prazo continua com as datas do Natal no prazos.json (16 a 31 de dezembro), sem as pôr no cartão de janeiro.
    const p = prazos.find((x) => x.id === "fim-1-periodo-ferias-natal-2026")!;
    expect(p.ocorrencias).toEqual(["2026-12-15", "2026-12-16", "2026-12-31", "2027-01-04"]);
  });
  it("11 de janeiro: a DMR fica (CPPT art. 20.º citado no prazo); a comunicação à Segurança Social está excluída até haver regra oficial", () => {
    const j = ler("2027-01-11");
    const dmr = prazos.find((x) => x.id === "dmr-at-2027")! as Prazo & { fontes?: string[][] };
    expect(dmr.ocorrencias).toContain("2027-01-11");
    expect((dmr.fontes || []).some((f) => /CPPT, artigo 20/.test(f[0]))).toBe(true);
    expect(D("2027-01-10").getUTCDay()).toBe(0); // o dia 10 é domingo
    expect(j.itens.map((i: { id: string }) => i.id)).toContain("dmr-at-2027");
    expect(j.itens.map((i: { id: string }) => i.id)).not.toContain("comunicacao-alteracoes-contratuais-seguranca-social-dia-10-2027");
    expect(j.excluidos.map((e: { id: string }) => e.id)).toEqual(["comunicacao-alteracoes-contratuais-seguranca-social-dia-10-2027"]);
    expect(excluida("comunicacao-alteracoes-contratuais-seguranca-social-dia-10-2027", "2027-01-11")).toBe(true);
  });
  it("nenhuma data dos cartões cai em fim de semana", () => {
    for (const s of ["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25"]) for (const i of ler(s).itens) expect([0, 6]).not.toContain(D(i.data).getUTCDay());
  });
});

describe("cartões: regras do gerador", () => {
  it("a semana tem de começar a uma segunda-feira", () => {
    expect(() => cartoes.selecionar(prazos, "2027-01-05")).toThrow(/segunda-feira/);
    expect(() => cartoes.selecionar(prazos, "01/04/2027")).toThrow();
  });
  it("no máximo 5 datas; o resto conta em «extra»", () => {
    const s = cartoes.selecionar(prazos, "2027-01-11");
    expect(s.itens).toHaveLength(5);
    expect(s.itens.length + s.extra).toBe(s.total);
    expect(s.total).toBeGreaterThan(5);
  });
  it("título que não cabe em 2 linhas faz o gerador falhar em vez de cortar texto", () => {
    expect(() => cartoes.tamanhoTitulos(["palavra ".repeat(40)])).toThrow(/não cabem/);
  });
  it("os intervalos por extenso", () => {
    expect(cartoes.intervalo("2027-01-04")).toBe("4 a 10 de janeiro de 2027");
    expect(cartoes.intervalo("2027-01-25")).toBe("25 a 31 de janeiro de 2027");
    expect(cartoes.intervalo("2027-03-29")).toBe("29 de março a 4 de abril de 2027");
    expect(cartoes.intervalo("2026-12-28")).toBe("28 de dezembro de 2026 a 3 de janeiro de 2027");
  });
});
