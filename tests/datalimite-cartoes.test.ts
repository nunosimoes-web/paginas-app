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

// «prazos_atualizado» é só a data do último build: muda sempre que qualquer prazo do site é atualizado e não altera o cartão.
const semAtualizado = (txt: string) => { const o = JSON.parse(txt); delete o.prazos_atualizado; return o; };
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
const todos = pastas.flatMap((p) => fs.readdirSync(path.join(CARTOES, p)).filter((f) => f.endsWith(".html")).map((f) => {
  const nome = f.replace(".html", "");
  const versao = JSON.parse(fs.readFileSync(path.join(CARTOES, p, nome + ".json"), "utf8")).versao ?? 1;
  return { pasta: p, nome, semana: nome.slice(0, 10), versao };
}));
const semanas = todos.filter((s) => s.versao === 1);
const semanasV2 = todos.filter((s) => s.versao === 2);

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
        expect(semAtualizado(fs.readFileSync(path.join(out, semana + ".json"), "utf8"))).toEqual(semAtualizado(fs.readFileSync(base + ".json", "utf8")));
      });
    });
  }
});

// ---------- versão 2 (fevereiro de 2027): dois formatos, regra do dia útil seguinte, texto alternativo ----------
// Feriados nacionais de 2027 escritos aqui de propósito (o teste não usa o código do gerador para validar o gerador).
const FERIADOS_2027 = new Set(["2027-01-01", "2027-03-26", "2027-03-28", "2027-04-25", "2027-05-01", "2027-05-27", "2027-06-10", "2027-08-15", "2027-10-05", "2027-11-01", "2027-12-01", "2027-12-08", "2027-12-25"]);
const naoUtil = (iso: string) => [0, 6].includes(D(iso).getUTCDay()) || FERIADOS_2027.has(iso);
const DIM: Record<string, [number, number]> = { retrato: [1080, 1350], quadrado: [1080, 1080] };
type Item = { id: string; titulo: string; data: string; fonte: string; verificado: string; url: string; transito: string | null };
type PrazoV2 = Prazo & { url: string; notas?: string; resumo?: string; aviso?: string };

describe("cartões v2: datas iguais ao prazos.json, dia útil seguinte, formatos e texto alternativo", () => {
  it("fevereiro de 2027: semanas de 01, 08, 15 e 22, em retrato e quadrado", () => {
    const fev = semanasV2.filter((s) => s.pasta === "2027-02").map((s) => s.nome).sort();
    expect(fev).toEqual(["2027-02-01", "2027-02-01-quadrado", "2027-02-08", "2027-02-08-quadrado", "2027-02-15", "2027-02-15-quadrado", "2027-02-22", "2027-02-22-quadrado"]);
  });

  for (const { pasta, nome, semana } of semanasV2) {
    describe(`v2 ${pasta}/${nome}`, () => {
      const base = path.join(CARTOES, pasta, nome);
      const j = () => JSON.parse(fs.readFileSync(base + ".json", "utf8"));
      const doc = () => new JSDOM(fs.readFileSync(base + ".html", "utf8")).window.document;
      const P = (id: string) => (prazos as PrazoV2[]).find((x) => x.id === id)!;

      it("cada data, título, fonte e ligação do cartão é igual à do prazos.json; máximo 5; ordem cronológica", () => {
        const d = doc(), json = j();
        const fim = mais(semana, 6);
        const lis = [...d.querySelectorAll("li.item")];
        expect(lis.length).toBeGreaterThan(0);
        expect(lis.length).toBeLessThanOrEqual(5);
        expect(lis.length).toBe(json.itens.length);
        let anterior = "";
        lis.forEach((li, k) => {
          const id = li.getAttribute("data-id")!;
          const p = P(id);
          expect(p, `id inexistente: ${id}`).toBeTruthy();
          const iso = li.querySelector("time")!.getAttribute("datetime")!;
          expect(p.ocorrencias, `${id} não tem a data ${iso}`).toContain(iso);
          expect(iso >= semana && iso <= fim).toBe(true);
          expect(li.querySelector("time")!.textContent).toBe(comSemana(iso));
          expect(li.querySelector(".t")!.textContent).toBe(p.titulo);
          expect(li.querySelector(".f")!.textContent).toBe(`Fonte: ${p.entidade || p.fonte_nome}`);
          const it: Item = json.itens[k];
          expect([it.id, it.data, it.titulo, it.url]).toEqual([id, iso, p.titulo, p.url]);
          expect(it.url).toMatch(/^https:\/\/www\.datalimite\.pt\/[a-z0-9-]+\/$/);
          expect(iso >= anterior).toBe(true);
          anterior = iso;
        });
      });

      it("nenhuma data cai a fim de semana ou feriado; se vem logo a seguir a um, o prazos.json declara a regra e o cartão cita-a", () => {
        const d = doc();
        const lis = [...d.querySelectorAll("li.item")];
        const regras = new Set<string>();
        for (const li of lis) {
          const id = li.getAttribute("data-id")!;
          const iso = li.querySelector("time")!.getAttribute("datetime")!;
          const p = P(id);
          expect(naoUtil(iso), `${id} ${iso} cai num dia não útil`).toBe(false);
          const marcado = !!li.querySelector(".reg");
          if (naoUtil(mais(iso, -1))) {
            expect(marcado, `${id} ${iso} vem de um dia não útil e não está marcado`).toBe(true);
            expect(`${p.notas ?? ""} ${p.resumo ?? ""} ${p.aviso ?? ""}`, `${id}: o prazos.json não declara a regra`).toMatch(/dia útil seguinte|primeiro dia útil|fim de semana|domingo|sábado|feriado/i);
            const it = j().itens.find((x: Item) => x.id === id);
            expect(it.transito).toBeTruthy();
            regras.add(it.transito);
          } else {
            expect(marcado, `${id} marcado sem necessidade`).toBe(false);
          }
        }
        const nota = d.querySelector(".nota")!.textContent!;
        if (regras.size) { for (const r of regras) expect(nota).toContain(r); expect(nota).toMatch(/Dia útil seguinte/); } else expect(nota).toBe("");
      });

      it("só prazos verificados; eventos de calendário fora; mostradas + «mais N» + eventos = todas as ocorrências da semana", () => {
        const d = doc(), json = j();
        for (const li of d.querySelectorAll("li.item")) expect(P(li.getAttribute("data-id")!).verificado, li.getAttribute("data-id")!).toBeTruthy();
        const todas = (prazos as PrazoV2[]).flatMap((p) => p.ocorrencias.filter((o) => o >= semana && o <= mais(semana, 6)).map((o) => ({ id: p.id, o })));
        expect(json.total_na_semana).toBe(todas.length);
        const eventos = todas.filter((x) => /^(interrupcao-|fim-|ferias-judiciais-)/.test(x.id));
        expect(json.eventos_excluidos.map((e: { id: string; data: string }) => `${e.id} ${e.data}`).sort()).toEqual(eventos.map((x) => `${x.id} ${x.o}`).sort());
        const extra = /^\+ (\d+) prazos?\b/.exec(d.querySelector(".extra")!.textContent || "");
        expect(d.querySelectorAll("li.item").length + (extra ? Number(extra[1]) : 0) + eventos.length).toBe(todas.length);
        expect(json.extra).toBe(extra ? Number(extra[1]) : 0);
        const ids = [...d.querySelectorAll("li.item")].map((li) => li.getAttribute("data-id"));
        for (const e of eventos) expect(ids).not.toContain(e.id);
        // quem fica de fora por falta de verificação ou de regra está listado com o motivo
        for (const o of json.omitidos) expect(o.motivo).toBeTruthy();
      });

      it("«Verificado a» é a data mais antiga entre os prazos mostrados; sem CTA de venda, preços nem marca antiga", () => {
        const d = doc();
        const verifs = [...d.querySelectorAll("li.item")].map((li) => P(li.getAttribute("data-id")!).verificado!).sort();
        const v = d.querySelector("[data-verificado]")!;
        expect(v.getAttribute("data-verificado")).toBe(verifs[0]);
        expect(v.textContent).toBe(longa(verifs[0]));
        const texto = d.querySelector("#cartao")!.textContent!;
        expect(texto).toMatch(/Prazos desta semana/);
        expect(texto).toMatch(/Fonte: /);
        expect(texto).not.toMatch(/€|comprar|compre|subscrev|inscrev|assin|desconto|oferta|gr[aá]tis|cupão|Gymboree/i);
      });

      it("PNG com as dimensões do formato", () => {
        const [w, h] = DIM[j().formato];
        expect(nome.endsWith("-quadrado")).toBe(j().formato === "quadrado");
        const b = fs.readFileSync(base + ".png");
        expect([...b.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
        expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([w, h]);
        expect(b.length).toBeGreaterThan(20000);
      });

      it("o texto cabe: medido no Chrome com a fonte real (ignorado sem Chrome)", (ctx) => {
        if (!cartoes.procurarChrome()) return ctx.skip();
        expect(cartoes.medirNoChrome(path.resolve(base + ".html"))).toBe("ok");
      }, 60000);

      it("texto alternativo na legenda: datas, títulos e ligações de todos os itens", () => {
        const md = fs.readFileSync(path.join(CARTOES, pasta, `${semana}.legenda.md`), "utf8");
        const json = j();
        for (const it of json.itens) {
          expect(md, it.id).toContain(it.titulo);
          expect(md, it.id).toContain(it.url);
          expect(md, it.id).toContain(comSemana(it.data).replace(/^./, (c) => c.toUpperCase()));
        }
        expect(md).toContain(longa(json.verificado));
        expect(md).toMatch(/Não publicado nem agendado/);
      });

      it("regerar a partir do prazos.json atual dá o mesmo HTML, JSON e legenda (cartão não está desatualizado)", () => {
        const out = fs.mkdtempSync(path.join(tmp, "regerar2-"));
        cartoes.gerar({ prazosPath: path.join(tmp, "datalimite", "dist", "prazos.json"), semanas: [semana], out, png: false, versao: 2 });
        const norm = (s: string) => s.replace(/url\("[^"]*public-sans-latin\.woff2"\)/, 'url("FONTE")');
        expect(norm(fs.readFileSync(path.join(out, nome + ".html"), "utf8"))).toBe(norm(fs.readFileSync(base + ".html", "utf8")));
        expect(semAtualizado(fs.readFileSync(path.join(out, nome + ".json"), "utf8"))).toEqual(semAtualizado(fs.readFileSync(base + ".json", "utf8")));
        expect(fs.readFileSync(path.join(out, semana + ".legenda.md"), "utf8")).toBe(fs.readFileSync(path.join(CARTOES, pasta, semana + ".legenda.md"), "utf8"));
      });
    });
  }

  it("regras da v2: eventos fora, sem verificação fora, dia útil seguinte só com regra declarada", () => {
    const s = cartoes.selecionarV2(prazos, "2027-02-08");
    expect(s.eventos.map((e: { id: string }) => e.id)).toContain("interrupcao-carnaval-2027");
    expect(s.candidatos.map((c: { id: string }) => c.id)).not.toContain("interrupcao-carnaval-2027");
    const s15 = cartoes.selecionarV2(prazos, "2027-02-15");
    expect(s15.omitidos.map((o: { id: string }) => o.id)).toEqual(expect.arrayContaining(["erasmus-mundus-2027", "erasmus-ka1-mobilidade-2027"]));
    const s22 = cartoes.selecionarV2(prazos, "2027-02-22");
    expect(s22.omitidos.find((o: { id: string }) => o.id === "iva-trimestral-4t-2026")?.motivo).toMatch(/não declara a regra/);
    expect(() => cartoes.selecionarV2(prazos, "2027-02-02")).toThrow(/segunda-feira/);
  });
  it("calendário: fim de semana e feriados nacionais", () => {
    expect(cartoes.ehNaoUtil("2027-01-31")).toBe(true);
    expect(cartoes.ehNaoUtil("2027-02-01")).toBe(false);
    expect(cartoes.ehNaoUtil("2027-03-26")).toBe(true);
    expect(cartoes.ehNaoUtil("2027-02-09")).toBe(false); // Carnaval não é feriado nacional
  });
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

describe("cartões de março de 2027 (job 1694): semanas, calendário e rastreio", () => {
  const mar = () => semanasV2.filter((s) => s.pasta === "2027-03").map((s) => s.nome).sort();
  it("semanas de 01, 08, 15, 22 e 29 de março, em retrato e quadrado (10 cartões)", () => {
    expect(mar()).toEqual(["2027-03-01", "2027-03-01-quadrado", "2027-03-08", "2027-03-08-quadrado", "2027-03-15", "2027-03-15-quadrado", "2027-03-22", "2027-03-22-quadrado", "2027-03-29", "2027-03-29-quadrado"]);
    for (const n of mar()) expect(fs.existsSync(path.join(CARTOES, "2027-03", n + ".png")), n).toBe(true);
  });
  it("nenhuma data mostrada cai a fim de semana ou feriado nacional (Sexta-feira Santa 26/03 e Páscoa 28/03 escritos à mão)", () => {
    for (const n of mar()) {
      const j = JSON.parse(fs.readFileSync(path.join(CARTOES, "2027-03", n + ".json"), "utf8"));
      for (const i of j.itens as Item[]) expect(naoUtil(i.data), `${n} ${i.id} ${i.data}`).toBe(false);
    }
  });
  it("o que fica no cartão vem de prazos já no prazos.json; eventos de calendário (férias judiciais, fim de período) não entram como prazo", () => {
    const todosItens = mar().flatMap((n) => JSON.parse(fs.readFileSync(path.join(CARTOES, "2027-03", n + ".json"), "utf8")).itens as Item[]);
    const ids = new Set(todosItens.map((i) => i.id));
    for (const id of ["ferias-judiciais-pascoa-2027", "fim-2-periodo-ferias-pascoa-2027", "feriados-nacionais-2027", "mudanca-hora-verao-2027"]) expect(ids.has(id), id).toBe(false);
    for (const i of todosItens) expect(prazos.some((p) => p.id === i.id), i.id).toBe(true);
  });
  it("rastreio independente (scripts/rastrear-cartoes.mjs, sem OCR): 0 órfãos nos 10 cartões", () => {
    const r = JSON.parse(execFileSync("node", [path.join(ROOT, "scripts", "rastrear-cartoes.mjs"), "--pasta", path.join(CARTOES, "2027-03"), "--prazos", path.join(tmp, "datalimite", "dist", "prazos.json")], { encoding: "utf8" }));
    expect(r.pngs).toBe(10);
    expect(r.itens).toBeGreaterThan(30);
    expect(r.orfaos).toBe(0);
  });
});

describe("cartões de abril de 2027 (job 1710): semanas, calendário e rastreio", () => {
  const abr = () => semanasV2.filter((s) => s.pasta === "2027-04").map((s) => s.nome).sort();
  it("semanas de 05, 12, 19 e 26 de abril, em retrato e quadrado (8 cartões); a semana de 29/03 fica em março", () => {
    expect(abr()).toEqual(["2027-04-05", "2027-04-05-quadrado", "2027-04-12", "2027-04-12-quadrado", "2027-04-19", "2027-04-19-quadrado", "2027-04-26", "2027-04-26-quadrado"]);
    for (const n of abr()) expect(fs.existsSync(path.join(CARTOES, "2027-04", n + ".png")), n).toBe(true);
  });
  it("nenhuma data mostrada cai a fim de semana ou feriado nacional (25/04 e 01/05 escritos à mão)", () => {
    for (const n of abr()) {
      const j = JSON.parse(fs.readFileSync(path.join(CARTOES, "2027-04", n + ".json"), "utf8"));
      for (const i of j.itens as Item[]) expect(naoUtil(i.data), `${n} ${i.id} ${i.data}`).toBe(false);
    }
  });
  it("o que fica no cartão vem de prazos já no prazos.json; os prazos do PR #160 (ainda não publicado) e os eventos de calendário não entram", () => {
    const todosItens = abr().flatMap((n) => JSON.parse(fs.readFileSync(path.join(CARTOES, "2027-04", n + ".json"), "utf8")).itens as Item[]);
    const ids = new Set(todosItens.map((i) => i.id));
    for (const id of ["declaracao-recapitulativa-iva-2027", "aimi-heranca-indivisa-declaracoes-2027", "aimi-bens-proprios-comuns-casados-2027", "iva-pequenos-retalhistas-declaracao-provisoria-2027", "fim-2-periodo-ferias-pascoa-2027", "feriados-nacionais-2027"]) expect(ids.has(id), id).toBe(false);
    for (const i of todosItens) expect(prazos.some((p) => p.id === i.id), i.id).toBe(true);
  });
  it("rastreio independente (scripts/rastrear-cartoes.mjs, sem OCR): 0 órfãos nos 8 cartões", () => {
    const r = JSON.parse(execFileSync("node", [path.join(ROOT, "scripts", "rastrear-cartoes.mjs"), "--pasta", path.join(CARTOES, "2027-04"), "--prazos", path.join(tmp, "datalimite", "dist", "prazos.json")], { encoding: "utf8" }));
    expect(r.pngs).toBe(8);
    expect(r.itens).toBeGreaterThan(20);
    expect(r.orfaos).toBe(0);
  });
  it("a semana de 26/04 a 02/05 mostra o intervalo certo", () => {
    expect(cartoes.intervalo("2027-04-26")).toBe("26 de abril a 2 de maio de 2027");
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
