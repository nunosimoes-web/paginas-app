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
    execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-14" }, stdio: "pipe" });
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

describe("datalimite: guias e reforços de dezembro", () => {
  const guias = [
    ["calcular-pagamentos-por-conta-irc", "irc-pagamento-por-conta-dezembro-2026", "15 de dezembro de 2026"],
    ["corrigir-declaracao-mensal-remuneracoes-at", "dmr-at-2027", "11 de janeiro de 2027"],
    ["pedir-subsidio-natal-seguranca-social", "subsidio-de-natal-2026", "1 de janeiro de 2027"],
    ["agendar-renovacao-cartao-cidadao", "renovacao-cartao-cidadao-regra", "seis meses"],
  ];
  const novos = guias.map(([id]) => id);
  const dados = (s: string) => [...s.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const texto = (s: string) => s.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&").replaceAll("&quot;", '"');

  it.each(guias)("%s tem um único endereço, resposta imediata e ligação de volta", (id, prazo, data) => {
    const s = page(id);
    const url = "https://www.datalimite.pt/" + id + "/";
    const titulo = s.match(/<h1>(.+?)<\/h1>/)?.[1];
    expect(titulo).toMatch(/\?$/);
    expect(s).toContain("<title>" + titulo + "</title>");
    expect(s).toContain('rel="canonical" href="' + url + '"');
    expect(s).toContain('content="index,follow');
    expect(s.match(/<\/h1>\s*<p class="answer">(.+?)<\/p>/)?.[1]).toContain("<strong>" + data + "</strong>");
    expect(s).toContain('href="/' + prazo + '/"');
    expect(page(prazo)).toContain('href="/' + id + '/"');
    expect(s).toMatch(/href="\/sector\/[a-z-]+\//);
    expect(s).toMatch(/Verificado a .+ na fonte oficial/);
    expect(s).toMatch(/<q>[^<]+<\/q>/);
    expect(s).toContain('href="#alerta"');
    expect(s).toContain('form data-signup');
    expect(s).toContain('Prazos relacionados');
    expect(fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").split("<loc>" + url + "</loc>")).toHaveLength(2);
    expect(prazos.some(p => p.id === id)).toBe(false);
  });

  it("passos e perguntas do JSON-LD também estão no texto visível", () => {
    for (const id of [...novos, "dmr-at-2027", "irs-pagamento-por-conta-dezembro-2026", "trabalhadores-independentes-declaracao-trimestral-2027"]) {
      const s = page(id);
      const ld = dados(s);
      const passos = ld.find(x => x["@type"] === "HowTo").step;
      const visiveis = [...s.split("<ol>")[1].split("</ol>")[0].matchAll(/<li><p>(.*?)<\/p><\/li>/g)].map(m => texto(m[1]));
      expect(passos.length).toBeGreaterThanOrEqual(3);
      passos.forEach((p: {position: number; text: string}, i: number) => {
        expect(p.position).toBe(i + 1);
        expect(p.text).toBe(visiveis[i]);
      });
      const main = texto(s.split('<main class="wrap">')[1].split("</main>")[0]);
      const faq = ld.find(x => x["@type"] === "FAQPage");
      for (const q of faq.mainEntity) {
        expect(main).toContain(q.name);
        expect(main).toContain(q.acceptedAnswer.text);
      }
    }
  });

  it("distingue correção, substituição e primeira entrega da DMR", () => {
    const s = page(novos[1]);
    for (const termo of ["campo 02", "campo 03", "30 dias", "sem efeito"]) expect(s).toContain(termo);
    expect(page("dmr-at-2027")).toContain("campo 01");
  });

  it("regra do penúltimo ano, limiar do IRC, declaração e pagamento do IVA", () => {
    expect(page("irs-pagamentos-por-conta-2027")).toContain("penúltimo ano, neste caso 2025");
    expect(page(novos[0])).toContain("2 667 €");
    expect(page(novos[0])).toContain("500 000 €");
    const s = page("iva-trimestral-4t-2026");
    expect(s).toMatch(/2027-02-22[^<]+<span[^>]*>[^<]+Entrega da declaração/);
    expect(s).toMatch(/2027-02-25[^<]+<span[^>]*>[^<]+Pagamento do IVA/);
  });
  it("distingue os prazos das regiões sem criar páginas municipais", () => {
    const s = page("renovacao-cartao-cidadao-regra");
    for (const termo of ["3 dias úteis", "4 na Madeira", "5 dias úteis", "Graciosa"]) expect(s).toContain(termo);
  });
});
