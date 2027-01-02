// datalimite.pt: integridade dos dados (data/*.json) e páginas geradas com pergunta, resposta, verificação e datas descritas.
import { describe, it, expect, beforeAll } from "vitest";
import { execFileSync } from "node:child_process";
import { JSDOM } from "jsdom";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const DIST = path.join(ROOT, "dist");
const ISO = /^\d{4}-\d{2}-\d{2}$/;
type Prazo = { recorrencia?: string; id: string; titulo: string; fonte_url: string; data_fim?: string | null; datas?: (string | { data: string; descricao?: string })[]; verificado?: string; pergunta?: string; resposta?: string; notas?: string };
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
      if (p.recorrencia === "regra" && !p.data_fim) {
        expect(p.resposta, p.id).toMatch(/\d+ (?:dias|horas)|(?:de |em )20\d{2}/);
      } else {
        expect(p.resposta, p.id).toMatch(/\d{1,2} de [a-zç]+ de \d{4}/);
      }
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
    execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: "2026-12-15" }, stdio: "pipe" });
  });

  it("o cabeçalho conserva os temas aceites e usa a home apenas sem formulário", () => {
    for (const [id, sector] of [["ferias-judiciais-natal-2026-2027", "juristas"],
      ["calcular-pagamentos-por-conta-irc", "empresas"], ["siadap-autoavaliacao-2027", "funcao-publica"],
      ["fct-bolsas-doutoramento-2027", "investigadores"]]) {
      const doc = new JSDOM(page(id)).window.document;
      expect(doc.querySelector("header .cta")?.getAttribute("href")).toBe("#alerta");
      expect(doc.querySelector('#alerta input[value="' + sector + '"]:checked:not(:disabled)')).toBeTruthy();
      expect(doc.querySelector("#alerta legend")?.textContent).toContain("todos os temas");
    }
    expect(new JSDOM(page("pontes-2027")).window.document.querySelector("header .cta")?.getAttribute("href")).toBe("/#alerta");
  });

  it("AT, pagamentos de dezembro de 2026, nota e) do Despacho n.º 151/2026-XXV", () => {
    const agenda = "https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/calendario_fiscal/Pages/Quadro_res_Pag_2026.aspx";
    const feed = JSON.parse(fs.readFileSync(path.join(DIST, "prazos.json"), "utf8"));
    // Coluna DEZ da AT consultada em 2026-12-22. A DMIS é uma declaração separada.
    const pagamentos = [
      "irs-pagamento-por-conta-dezembro-2026",
      "retencoes-na-fonte-pagamento-2027",
      "imposto-selo-pagamento-dezembro-2026",
    ];
    for (const id of pagamentos) {
      const item = feed.prazos.find((p: Prazo) => p.id === id);
      expect(item.ocorrencias.filter((d: string) => d.startsWith("2026-12-")), id).toEqual(["2026-12-24"]);
      expect(item.verificado >= "2026-12-22").toBe(true);
      const html = page(id);
      expect(html).toContain(agenda);
      expect(html).toContain("24 e)");
      expect(html).toContain("Despacho n.º 151/2026-XXV");
      // O histórico da prorrogação mantém-se na FAQ, a resposta abre com o prazo de janeiro.
      if (id === "retencoes-na-fonte-pagamento-2027") {
        const doc = new JSDOM(html).window.document;
        expect(doc.querySelector(".faq")?.textContent).toContain("24 de dezembro de 2026");
        expect(doc.querySelector(".answer strong")?.textContent).toBe("20 de janeiro de 2027");
        const cal = fs.readFileSync(path.join(DIST, id, id + ".ics"), "utf8").replace(/\r\n /g, "");
        expect(cal.match(/Despacho n.º 151/g)).toHaveLength(1);
      } else {
        expect(html).toContain("<strong>24 de dezembro de 2026</strong>");
      }
      for (const file of ["calendario.ics", id + "/" + id + ".ics"]) {
        const ics = fs.readFileSync(path.join(DIST, file), "utf8");
        expect(ics).toContain("UID:" + id + "-2026-12-24@datalimite.pt");
        expect(ics).not.toContain("UID:" + id + "-2026-12-21@datalimite.pt");
      }
    }
    const dmis = feed.prazos.find((p: Prazo) => p.id === "dmis-imposto-selo-2027");
    expect(dmis.ocorrencias.filter((d: string) => d.startsWith("2026-12-"))).toEqual(["2026-12-21"]);
  });

  it("publica descrições únicas, com data ou prazo, fontes e marca nos títulos", () => {
    const urls = [...fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)];
    const seen = new Set<string>();
    for (const [, url] of urls) {
      const id = new URL(url).pathname.slice(1);
      const html = page(id);
      const descriptions = [...html.matchAll(/<meta name="description" content="([^"]+)">/g)];
      expect(descriptions, id).toHaveLength(1);
      const text = descriptions[0][1].replaceAll("&amp;", "&").replaceAll("&quot;", '"');
      expect(text.length, id).toBeLessThanOrEqual(155);
      expect(text.slice(0, 40), id).toMatch(id.startsWith("en/") ? /20\d{2}|\d+ (?:days|months|hours)/ : /20\d{2}|\d+ (?:dias|meses|horas)|[Qq]uatro anos|[Ss]eis meses|\d+ de [a-zç]+/);
      expect(seen.has(text), id).toBe(false);
      seen.add(text);
      expect(html, id).toMatch(/<title>[^<]+ \| datalimite\.pt<\/title>/);
      expect(html.split("<main")[1].split("</main>")[0], id).toMatch(/href="https:\/\//);
    }
  });

  it("distingue as exceções nas férias judiciais sem trocar a resposta ou cartão social", () => {
    const doc = new JSDOM(page("ferias-judiciais-natal-2026-2027")).window.document;
    expect(doc.title).toBe("Quando são as férias judiciais de Natal de 2026? | datalimite.pt");
    expect(doc.querySelector('meta[name="description"]')?.getAttribute("content")).toContain("Os processos urgentes continuam");
    expect(doc.querySelector(".answer")?.textContent).toContain("4 de janeiro de 2027");
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute("content")).toBe("Quando são as férias judiciais de Natal de 2026? | datalimite.pt");
    expect(doc.querySelector('a[href*="53370775"]')).toBeTruthy();
  });

  it("título e h1 = pergunta; resposta com a data a negrito; linha de verificação com a fonte", () => {
    const s = page("dmis-imposto-selo-2027");
    expect(s).toContain("<h1>Até quando se entrega a DMIS em janeiro de 2027?</h1>");
    expect(s).toMatch(/<p class="answer">[^<]*<strong>20 de janeiro de 2027<\/strong>/);
    expect(s).toContain('<p class="verif">');
    expect(s).toContain("Regra verificada a 29 de dezembro de 2026");
    expect(s).toContain('"lastReviewed":"2026-12-29"');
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
    ["tempo-renovacao-cartao-cidadao", "renovacao-cartao-cidadao-regra", "10 dias úteis"],
    ["agendar-renovacao-cartao-cidadao", "renovacao-cartao-cidadao-regra", "seis meses"],
    ["renovar-cartao-cidadao-online", "renovacao-cartao-cidadao-regra", "seis meses"],
    ["revalidar-carta-conducao-online", "revalidacao-carta-conducao-regra", "seis meses"],
    ["atualizacao-rendas-anos-anteriores", "atualizacao-rendas-2027", "três anos"],
    ["preencher-ficha-autoavaliacao-siadap-3", "siadap-autoavaliacao-2027", "15 de janeiro de 2027"],
    ["pagar-seguranca-social-servico-domestico", "pagamento-contribuicoes-seguranca-social-empresas-2027", "25 de janeiro de 2027"],
    ["enviar-saft-financas", "comunicacao-faturas-at-2027", "7 de janeiro de 2027"],
    ["como-comunicar-inventarios", "comunicacao-inventarios-2027", "1 de fevereiro de 2027"],
    ["corrigir-declaracao-remuneracoes-seguranca-social", "confirmacao-remuneracoes-seguranca-social-dia-20-2027", "20 de janeiro de 2027"],
  ];
  const novos = guias.map(([id]) => id);
  const dados = (s: string) => [...s.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const texto = (s: string) => s.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&").replaceAll("&quot;", '"');

  it.each(guias)("%s tem um único endereço, resposta imediata e ligação de volta", (id, prazo, data) => {
    const s = page(id);
    const url = "https://www.datalimite.pt/" + id + "/";
    const titulo = s.match(/<h1>(.+?)<\/h1>/)?.[1];
    expect(titulo).toMatch(/\?$/);
    expect(s).toContain("<title>" + titulo + " | datalimite.pt</title>");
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
  it("separa o prazo de pagamento da estimativa de entrega e do levantamento", () => {
    const guia = new JSDOM(page("tempo-renovacao-cartao-cidadao")).window.document;
    expect(guia.querySelector("h1 + .answer")?.textContent).toMatch(/automática.*em média, 10 dias úteis depois do pagamento.*60 dias/);
    expect(guia.querySelector("article")?.textContent).toContain("A referência expira e o cartão não é emitido.");
    expect(guia.querySelector("article .src a")?.getAttribute("href")).toContain("justica.gov.pt/Servicos/Renovacao-automatica");
    expect(page("agendar-renovacao-cartao-cidadao")).toContain("Só o titular pode levantar o cartão renovado online");
    expect(page("renovacao-cartao-cidadao-regra")).toContain("9 de junho de 2024");
  });

  it("explica o RP 5003 no guia existente e distingue a cessação do contrato", () => {
    const s = page("pedir-subsidio-natal-seguranca-social");
    expect(s).toContain("Se o contrato terminou, os seis meses contam a partir da data de cessação");
    expect(s).toContain("Se pedir no portal e concordar com o valor, dispensa o formulário");
    expect(s).toMatch(/quadro 4 e que assine o quadro 5/);
    expect(s).toMatch(/href="https:\/\/www\.seg-social\.pt\/storage1\/files\/RP-5003-[^"]+\.pdf"/);
  });

  it("distingue os prazos das regiões sem criar páginas municipais", () => {
    const s = page("renovacao-cartao-cidadao-regra");
    for (const termo of ["3 dias úteis", "4 na Madeira", "5 dias úteis", "Graciosa"]) expect(s).toContain(termo);
  });
});

describe("manutenção semanal dos prazos", () => {
  const proximos = "proximos";
  const rede = "pt2030-rede-fornecedores-inovadores-2027";
  function em(id: string, dia: string) {
    const dom = new JSDOM(page(id), { runScripts: "outside-only", url: "https://www.datalimite.pt/" + id + "/" });
    const win = dom.window;
    const codigo = [...win.document.scripts].find(s => s.textContent?.includes("data-upcoming"))!.textContent!;
    // Executa apenas o calendário, sem telemetria, pedidos ou formulários.
    win.eval(codigo.split("var q=new URLSearchParams")[0].replace("new Date()", 'new Date("' + dia + 'T12:00:00Z")') + "})();");
    return win.document;
  }

  it("preserva o dia de hoje, retira o anterior e atualiza o mês, dia e ordem nas recorrências", () => {
    const irc = "irc-pagamento-por-conta-dezembro-2026";
    const hoje = em(proximos, "2026-12-15");
    expect(hoje.querySelector('a[href="/' + irc + '/"] .badge')?.textContent).toBe("é hoje");
    const depois = em(proximos, "2026-12-22");
    expect(depois.querySelector('a[href="/' + irc + '/"]')?.closest("li")?.hidden).toBe(true);
    const dmis = depois.querySelector('a[href="/dmis-imposto-selo-2027/"]')!;
    expect(dmis.querySelector(".dd")?.textContent).toBe("20");
    expect(dmis.querySelector(".m")?.textContent).toBe("jan");
    expect(dmis.querySelector("time")?.textContent).toBe("20 de janeiro de 2027");
    const dias = [...depois.querySelectorAll("li:not([hidden]) a[data-upcoming] time")].map(t => t.getAttribute("datetime")!);
    expect(dias.length).toBeGreaterThan(50);
    expect(dias).toEqual([...dias].sort());
    expect(dias.every(d => d >= "2026-12-22")).toBe(true);
    expect(em(irc, "2026-12-16").querySelector("article")?.textContent).toContain("este prazo terminou");
    expect(page(irc)).toContain('href="/irc-pagamentos-por-conta-2027/"');
  });

  it("mantém o histórico de dezembro e passa os próximos pagamentos para janeiro", () => {
    const lista = em(proximos, "2026-12-29");
    for (const id of ["iva-pagamento-mensal-2027", "pagamento-contribuicoes-seguranca-social-empresas-2027"]) {
      expect(lista.querySelector('a[href="/' + id + '/"] time')?.getAttribute("datetime")).toBe("2027-01-25");
      const doc = new JSDOM(page(id)).window.document;
      expect(doc.querySelector(".answer strong")?.textContent).toBe("25 de janeiro de 2027");
      expect(doc.querySelector('[data-d="2026-12-28"]')).not.toBeNull();
    }
  });

  it("não transforma suspensões, previsões ou regras sem dia em alertas", () => {
    const ics = fs.readFileSync(path.join(DIST, "calendario.ics"), "utf8");
    for (const id of [rede, "salario-minimo-nacional-2027", "atualizacao-rendas-2027", "iuc-2027-prestacao-julho", "iuc-2027-prestacao-outubro"]) {
      expect(page(proximos)).not.toContain("/" + id + "/");
      expect(ics).not.toContain("UID:" + id);
      expect(page(id)).not.toContain("＋ Adicionar ao calendário");
    }
    expect(page("salario-minimo-nacional-2027")).toContain("970 euros a partir de <strong>1 de janeiro de 2027</strong>");
    expect(page("salario-minimo-nacional-2027")).not.toMatch(/por confirmar|previstos?\b/);
    expect(page(rede)).toContain("suspensa desde as 17h00");
    expect(page("iuc-dezembro-2026")).not.toContain("em abril");
    expect(page("oa-quotas-mensais-2027")).toContain('data-d="2027-01-31"');
    expect(page("startup-visa-certificacao-incubadoras-2027")).toContain("17h00");
    expect(page("simplificacao-ciclo-contributivo-obrigatorio-2027")).toContain("modelo anterior");
  });

  it.each([
    ["registo-automovel-compra-prazo","60 dias"],
    ["subsidio-desemprego-prazo-pedido","90 dias seguidos"],
    ["siadap-homologacao-2027","30 de abril de 2027"],
    ["siadap-comissao-paritaria-prazo","10 dias úteis"],
    ["siadap-reclamacao-homologacao-prazo","10 dias úteis"]
  ])("%s distingue dia fixo e prazo relativo com fonte", (id, prazo) => {
    const html = page(id);
    expect(html).toContain("<strong>" + prazo + "</strong>");
    expect(html).toMatch(/<h1>[^<]+\?<\/h1>/);
    expect(html).toContain(id === "registo-automovel-compra-prazo" ? "Verificado a 18 de dezembro de 2026" : "Verificado a 15 de dezembro de 2026");
    expect(html).toMatch(/<q>[^<]+<\/q>/);
    expect(html.includes("＋ Adicionar ao calendário")).toBe(id === "siadap-homologacao-2027");
  });
});

describe("Calendário verificado a 16 de dezembro", () => {
  it("transfere as declarações trimestrais para dias úteis, incluindo Todos os Santos", () => {
    const id = "trabalhadores-independentes-declaracao-trimestral-2027";
    const cal = fs.readFileSync(path.join(DIST, id, id + ".ics"), "utf8");
    expect([...cal.matchAll(/DTSTART;VALUE=DATE:(\d+)/g)].map(m => m[1]))
      .toEqual(["20270201", "20270430", "20270802", "20271102"]);
    expect(page(id)).toContain("1 de fevereiro de 2027");
  });

  it("usa a coluna de 2027 do quadro II para as inscrições", () => {
    const id = "inscricao-exames-nacionais-2027";
    expect(prazos.find(p => p.id === id)).toMatchObject({ data_inicio: "2027-03-05", data_fim: "2027-03-18" });
    expect(page(id)).toContain("5 a 18 de março de 2027");
  });

  it.each(["fct-bolsas-doutoramento-2027"])(
    "%s não transforma o histórico de 2026 em alertas", id => {
      expect(page(id)).toContain("por confirmar");
      expect(page(id)).not.toContain("data-count=");
      expect(page("proximos")).not.toContain('/' + id + '/');
      expect(fs.readFileSync(path.join(DIST, "calendario.ics"), "utf8")).not.toContain("UID:" + id);
    });
});

describe("Dez guias de dezembro com fonte e ligação recíproca", () => {
  it.each([
    ["inscricao-exames-fora-do-prazo","inscricao-exames-nacionais-2027","files.diariodarepublica.pt"],
    ["custos-inscricao-exames-nacionais","inscricao-exames-nacionais-2027","files.diariodarepublica.pt"],
    ["alterar-disciplinas-exames-nacionais","inscricao-exames-nacionais-2027","files.diariodarepublica.pt"],
    ["inscricao-exames-segunda-fase","inscricao-exames-nacionais-2027","files.diariodarepublica.pt"],
    ["imi-segunda-via-nota-cobranca","imi-pagamento-2027","info.portaldasfinancas.gov.pt"],
    ["imi-prestacao-em-atraso","imi-pagamento-2027","info.portaldasfinancas.gov.pt"],
    ["irs-jovem-opcao-declaracao","irs-entrega-2027","info.portaldasfinancas.gov.pt"],
    ["irs-substituicao-facto-novo","irs-entrega-2027","info.portaldasfinancas.gov.pt"],
    ["iva-mudar-trimestral-mensal","iva-declaracao-periodica-mensal-2027","info.portaldasfinancas.gov.pt"],
    ["confirmar-declaracoes-trimestrais-ano-anterior","trabalhadores-independentes-declaracao-trimestral-2027","www.seg-social.pt"],
  ])("%s responde logo a seguir ao título", (id, prazo, host) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.querySelector("h1 + .answer")?.textContent).toMatch(/2027|30 dias/);
    expect(doc.querySelector(".verif")?.textContent).toContain("16 de dezembro de 2026");
    expect(doc.querySelector(".src a")?.getAttribute("href")).toMatch("https://" + host + "/");
    expect(doc.querySelector(".src q")?.textContent).toBeTruthy();
    expect(page(id)).toContain('href="/' + prazo + '/"');
    expect(page(prazo)).toContain('href="/' + id + '/"');
    const map = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
    expect(map.split("<loc>https://www.datalimite.pt/" + id + "/</loc>")).toHaveLength(2);
  });
});

it("permite quebrar ligações oficiais e datas em ecrãs estreitos", () => {
  for (const id of ["inscricao-exames-nacionais-2027", "trabalhadores-independentes-declaracao-trimestral-2027", "incorporar"]) {
    const css = new JSDOM(page(id)).window.document.querySelector("style")?.textContent;
    expect(css).toContain("@media (max-width:820px){main.wrap{overflow-wrap:anywhere}");
    expect(css).toContain(".cols>*{min-width:0}");
    expect(css).toContain(".cols .answer strong{white-space:normal}");
  }
});

describe("datalimite: bolsas, prémios e candidaturas", () => {
  const calls = JSON.parse(fs.readFileSync(path.join(ROOT, "data/bolsas.json"), "utf8"));
  const hub = "bolsas-premios-candidaturas";
  it("PARES 3.0 liga a prorrogação ao portal, ao setor e aos dois índices", () => {
    const id = "candidaturas-pares-3-0-2027";
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.querySelector("h1 + .answer")?.textContent).toMatch(/^29 de janeiro de 2027/);
    expect(doc.querySelector("blockquote q")?.textContent).toContain("é prorrogado até ao dia 29 de janeiro de 2027");
    expect(doc.querySelector(".verif a")?.getAttribute("href")).toBe("https://diariodarepublica.pt/dr/detalhe/despacho/15485-a-2026-1207766254");
    expect(doc.querySelector('a[href="https://pares.seg-social.pt/"]')).toBeTruthy();
    expect(doc.querySelector('nav.top button[aria-expanded="false"]')).toBeTruthy();
    for (const index of [hub, "sector/associacoes", "pagamentos-seguranca-social-2027"]) {
      expect(page(index)).toContain(`href="/${id}/"`);
      expect(page(id)).toContain(`href="/${index}/"`);
    }
    // A build de teste é anterior à verificação e não deve antecipar o lastmod.
    expect(fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8")).toContain(`/${id}/</loc></url>`);
  });
  it("liga cada aviso à fonte, ao calendário e aos alertas do público respetivo", async () => {
    const { SECT } = await import("../datalimite/lib/inscricao.js");
    const { occurrences } = await import("../datalimite/lib/mail.js");
    const listing = page(hub);
    const feed = JSON.parse(fs.readFileSync(path.join(DIST, "prazos.json"), "utf8")).prazos;
    expect(page("")).toContain('href="/' + hub + '/"');
    for (const p of calls) {
      expect(listing).toContain('href="/' + p.id + '/"');
      const doc = new JSDOM(page(p.id)).window.document;
      expect(doc.querySelector("h1")?.textContent).toBe(p.pergunta);
      expect(doc.querySelector(".answer")?.textContent).toBe(p.resposta);
      expect(doc.querySelector("blockquote q")?.textContent).toBe(p.citacao);
      expect(doc.querySelector(".verif a")?.getAttribute("href")).toBe(p.fonte_url);
      expect(doc.querySelector("#alerta form[data-signup]")).toBeTruthy();
      for (const sector of p.sectores) {
        expect(SECT.has(sector)).toBe(true);
        expect(doc.querySelector('input[value="' + sector + '"]:checked')).toBeTruthy();
        const dia = p.fecho_meia_noite ? new Date(Date.parse(p.data_fim) - 86400000).toISOString().slice(0, 10) : p.data_fim;
        expect(occurrences(feed, [sector], dia, dia).some(({p: item}: {p: Prazo}) => item.id === p.id)).toBe(true);
        for (const f of ["calendario.ics", p.id + "/" + p.id + ".ics", "sector/" + sector + "/" + sector + ".ics"]) {
          const ics = fs.readFileSync(path.join(DIST, f), "utf8").replace(/\r\n /g, "");
          expect(ics).toContain("UID:" + p.id + "-" + dia + "@datalimite.pt");
        }
      }
    }
  });
  it.each([["02", "é amanhã"], ["03", "é hoje"], ["04", "terminou"]])("fecho às 00h00 no dia 4, build de %s/01", (day, status) => {
    const id = "gulbenkian-encontros-cientificos-palop-2027";
    const dir = fs.mkdtempSync(path.join(ROOT, "dist-fecho-"));
    try {
      execFileSync(process.execPath, [path.join(ROOT, "build.mjs")], {
        env: { ...process.env, DIST_DIR: dir, BUILD_DATE: "2027-01-" + day },
      });
      const read = (file: string) => fs.readFileSync(path.join(dir, file), "utf8");
      const doc = new JSDOM(read(id + "/index.html")).window.document;
      expect(doc.querySelector(".answer")?.textContent).toContain("4 de janeiro de 2027, às 00h00");
      expect(doc.querySelector("[data-fecho]")?.textContent).toBe(status);
      expect(doc.querySelector("[data-fecho]")?.getAttribute("data-fecho")).toBe("2027-01-03");
      for (const file of ["index.html", "proximos/index.html"]) {
        const row = new JSDOM(read(file)).window.document.querySelector('a.item[href="/' + id + '/"]');
        if (day === "04") expect(row).toBeNull();
        else expect(row?.querySelector("time")?.dateTime).toBe("2027-01-03");
      }
      for (const file of ["feed.json", "feed.xml", "sector/investigadores/feed.xml"]) {
        expect(read(file).includes(id + "-2027-01-03")).toBe(day !== "04");
        expect(read(file)).not.toContain(id + "-2027-01-04");
      }
      expect(read(id + "/" + id + ".ics")).toContain("DTSTART;VALUE=DATE:20270103\r\nDTEND;VALUE=DATE:20270104");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it("separa o histórico de prazos confirmados e mantém os guias existentes", () => {
    const listing = page(hub);
    expect(listing).toContain("data por anunciar — avisamos");
    for (const w of JSON.parse(fs.readFileSync(path.join(ROOT, "acompanhamento.json"), "utf8"))) {
      expect(w).not.toHaveProperty("data_fim");
      expect(listing).toContain(w.url.replaceAll("&", "&amp;"));
    }
    for (const p of prazos.filter(p => /^(fct-|gulbenkian-(bolsas-merito|novos-talentos)|concurso-professores-|porta-65-|erasmus-|bolsa-estudo-dges-)/.test(p.id))) {
      expect(listing).toContain('href="/' + p.id + '/"');
    }
  });
});

describe("Pesquisas de 18 de dezembro", () => {
  it.each([
    ["fim-1-periodo-ferias-natal-2026", "4 de janeiro de 2027", "semestres"],
    ["atualizacao-rendas-2027", "30 dias", "[morada]"],
    ["renovacao-cartao-cidadao-regra", "seis meses", "um ano desde o pedido"],
    ["registo-automovel-compra-prazo", "60 dias", "frente e verso"],
    ["revalidacao-carta-conducao-regra", "seis meses", "ainda não completou 50 anos"],
    ["renovar-cartao-cidadao-online", "seis meses", "menos de 30 dias"],
    ["revalidar-carta-conducao-online", "seis meses", "10 dias seguidos"],
    ["atualizacao-rendas-anos-anteriores", "três anos", "retroativamente"],
  ])("%s responde na página certa e apresenta os passos visíveis", (id, prazo, detalhe) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.title).toBe(doc.querySelector("h1")!.textContent + " | datalimite.pt");
    expect(doc.querySelector("h1 + .answer")?.textContent).toContain(prazo);
    expect(doc.querySelector(".verif")?.textContent).toContain(id === "renovacao-cartao-cidadao-regra" ? "1 de janeiro de 2027" :
      id === "fim-1-periodo-ferias-natal-2026" ? "29 de dezembro de 2026" : "18 de dezembro de 2026");
    expect(doc.querySelector("article")?.textContent).toContain(detalhe);
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    expect(ld.find(o => o["@type"] === "HowTo").step.map((x: {text: string}) => x.text))
      .toEqual([...doc.querySelectorAll("article ol li")].map(e => e.textContent));
    expect(ld.some(o => o["@type"] === "Event")).toBe(false);
  });

  it("nenhuma página gerada declara @type Event (prazos e períodos legais não são eventos atendíveis)", () => {
    const htmls: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith(".html")) htmls.push(f); } };
    walk(DIST);
    expect(htmls.length).toBeGreaterThan(100);
    const comEvent = htmls.filter(f => [...fs.readFileSync(f, "utf8").matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .some(m => /"@type":\s*"(?:[A-Za-z]*Event)"/.test(m[1])));
    expect(comEvent.map(f => path.relative(DIST, f))).toEqual([]);
  });

  it("reúne os quatro períodos judiciais nas datas de origem, incluindo os dois Natais", () => {
    const doc = new JSDOM(page("sector/juristas")).window.document;
    expect(doc.querySelector("h1 + .answer")?.textContent).toContain("21 a 29 de março");
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    expect(JSON.stringify(ld)).not.toContain('"Event"');
    expect([...doc.querySelectorAll("main li")].map(e => e.textContent).filter(t => /^Férias judiciais/.test(t!))).toEqual([
      "Férias judiciais de Natal 2026/2027 · 22 de dezembro de 2026 a 3 de janeiro de 2027",
      "Férias judiciais da Páscoa 2027 · 21 de março de 2027 a 29 de março de 2027",
      "Férias judiciais de verão 2027 · 16 de julho de 2027 a 31 de agosto de 2027",
      "Férias judiciais de Natal 2027/2028 · 22 de dezembro de 2027 a 3 de janeiro de 2028",
    ]);
    expect(ld.find(o => o["@type"] === "FAQPage").mainEntity).toHaveLength(2);
  });
});

describe("datalimite: feriados e pontes", () => {
  const ids = ["feriados-nacionais-2027", "pontes-2027", "feriados-municipais-2027", "feriados-2028", "carnaval-2027"];
  it("liga os cinco calendários e publica as perguntas visíveis", () => {
    const sitemap = fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8");
    for (const id of ids) {
      expect(sitemap.split("https://www.datalimite.pt/" + id + "/</loc>")).toHaveLength(2);
      const html = page(id);
      for (const other of ids.filter(v => v !== id)) expect(html).toContain('href="/' + other + '/"');
      expect(html).toContain('"FAQPage"');
    }
    expect(page("carnaval-2027")).toContain("9 de fevereiro");
  });
  it("calcula os móveis, as duas alternativas por quarta-feira e o calendário", () => {
    const rows = new JSDOM(page("feriados-2028")).window.document.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(13);
    for (const date of ["14 de abril", "16 de abril", "15 de junho"]) expect([...rows].some(r => r.textContent?.includes(date))).toBe(true);
    const tables = new JSDOM(page("pontes-2027")).window.document.querySelectorAll("tbody");
    expect(tables[0].rows).toHaveLength(10);
    expect(tables[0].textContent).toContain("29 de novembro e 30 de novembro");
    expect(tables[0].textContent).toContain("9 de dezembro e 10 de dezembro");
    expect(tables[1].rows[4].cells[2].textContent).toBe("10");
    const ics = fs.readFileSync(path.join(DIST, "pontes-2027/feriados-e-pontes.ics"), "utf8");
    expect(new Set(ics.match(/DTSTART;VALUE=DATE:\d+/g)).size).toBe(24);
  });
  it("permite pesquisar 308 concelhos com fonte sem escrever acentos", () => {
    const dom = new JSDOM(page("feriados-municipais-2027"), { runScripts: "outside-only" });
    const doc = dom.window.document;
    expect(doc.querySelectorAll('tbody tr a[href^="https://"]')).toHaveLength(308);
    expect(doc.querySelector("#lisboa")?.textContent).toContain("13 de junho");
    expect(doc.querySelector("#porto")?.textContent).toContain("24 de junho");
    dom.window.eval(doc.querySelector("article script")!.textContent!);
    const input = doc.querySelector<HTMLInputElement>("#municipio")!;
    input.value = "evora";
    input.dispatchEvent(new dom.window.Event("input"));
    expect(doc.querySelectorAll("tbody tr:not([hidden])")).toHaveLength(1);
    expect(doc.querySelector("tbody tr:not([hidden])")?.textContent).toContain("Évora");
  });
});

it("keeps personal management private and links from all three entry points", () => {
  for (const id of ["","feriados-nacionais-2027","pontes-2027"]) {
    expect(page(id)).toContain('href="/as-minhas-datas/">Junte as suas próprias datas');
  }
  expect(page("privacidade")).toContain('id="datas-pessoais"');
  const html = page("as-minhas-datas");
  expect(html).toContain('name="robots" content="noindex"');
  expect(html).toContain('name="referrer" content="no-referrer"');
  expect(html).not.toContain("/api/hit");
  expect(html).toContain("não escreva nomes de crianças nem dados de saúde");
  expect(html).toContain("cf-turnstile");
});

describe("Perguntas de 20 de dezembro", () => {
  it.each([
    ["ferias-judiciais-natal-2026-2027", "22 de dezembro de 2026", "5 de janeiro de 2027"],
    ["siadap-autoavaliacao-2027", "15 de janeiro de 2027", "3,500 a 3,999"],
    ["pagamento-contribuicoes-seguranca-social-empresas-2027", "25 de janeiro de 2027", "também abrange o serviço doméstico"],
    ["efatura-validar-faturas-agregado-2027", "1 de março de 2027", "dados pessoais do ano anterior"],
    ["inspecao-periodica-automovel-regra", "quatro anos", "12 de novembro de 2026"],
    ["preencher-ficha-autoavaliacao-siadap-3", "15 de janeiro de 2027", "ponto 4.2"],
    ["pagar-seguranca-social-servico-domestico", "25 de janeiro de 2027", "Serviço Especial"],
  ])("%s distingue o prazo, a tarefa e o evento", (id, prazo, detalhe) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.title).toBe(doc.querySelector("h1")!.textContent + " | datalimite.pt");
    expect(doc.querySelector("h1 + .answer")?.textContent?.split(". ")[0]).toContain(prazo);
    expect(doc.querySelector(".verif")?.textContent).toContain(["ferias-judiciais-natal-2026-2027", "siadap-autoavaliacao-2027", "pagamento-contribuicoes-seguranca-social-empresas-2027", "pagar-seguranca-social-servico-domestico"].includes(id) ? "29 de dezembro de 2026" : "20 de dezembro de 2026");
    expect(doc.querySelector("article")?.textContent).toContain(detalhe);
    expect(doc.querySelector("article")?.textContent).not.toContain("nem ao serviço doméstico");
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    expect(ld.filter(o => o["@type"] === "FAQPage")).toHaveLength(1);
    expect(ld.some(o => o["@type"] === "Event")).toBe(false);
    expect(ld.some(o => o["@type"] === "WebPage")).toBe(true);
    const steps = [...doc.querySelectorAll("article ol li")].map(e => e.textContent);
    const how = ld.find(o => o["@type"] === "HowTo");
    if (steps.length) expect(how.step.map((s: {text: string}) => s.text)).toEqual(steps);
    else expect(how).toBeUndefined();
  });
});

describe("Revisão semanal de 22 de dezembro", () => {
  it.each([
    ["pt2030-step-inovacao-produtiva-energia-2027", "20270104"],
    ["pt2030-step-digital-biotecnologia-2027", "20270104"],
    ["pt2030-descarbonizacao-acoes-coletivas-2027", "20270108"],
  ])("%s só anuncia o fecho prorrogado", (id, anterior) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.querySelector(".answer")?.textContent).toContain("29 de janeiro de 2027, às 17h00");
    expect(doc.querySelector("time[data-limit]")?.getAttribute("datetime")).toBe("2027-01-29");
    expect(doc.querySelector("q")?.textContent).toContain("29/01/2027 (17h)");
    expect(doc.querySelector("article")?.textContent).toContain("Atualizado a 22 de dezembro de 2026");
    for (const file of ["calendario.ics", id + "/" + id + ".ics", "sector/empresas/empresas.ics"]) {
      const cal = fs.readFileSync(path.join(DIST, file), "utf8").replace(/\r\n /g, "");
      const eventos = cal.split("BEGIN:VEVENT").filter(e => e.includes("UID:" + id + "-"));
      expect(eventos).toHaveLength(1);
      expect(eventos[0]).toContain("DTSTART;VALUE=DATE:20270129");
      expect(eventos[0]).not.toContain("DTSTART;VALUE=DATE:" + anterior);
    }
  });

  it.each([
    ["alterar-morada-dua", "60 dias"], ["alterar-morada-cartao-cidadao", "60 dias"],
    ["registo-nascimento-prazo", "20 dias"], ["declarar-obito-prazo", "48 horas"],
  ])("%s começa no facto pessoal, sem data fixa", (id, prazo) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.querySelector(".answer strong")?.textContent).toBe(prazo);
    expect(doc.querySelector("q")?.textContent).toContain(prazo);
    expect(doc.querySelector("[data-count]")).toBeNull();
    expect(page("proximos")).not.toContain('/' + id + '/');
    expect(fs.readFileSync(path.join(DIST, "calendario.ics"), "utf8")).not.toContain("UID:" + id);
  });

  it("distingue as duas rondas de juventude e as parcerias escolares", () => {
    const s = page("erasmus-juventude-mobilidade-2027");
    expect(s).toContain('data-count="2027-02-11,2027-10-05"');
    expect(page("erasmus-ka2-parcerias-2027")).toContain('href="/erasmus-desenvolvimento-escolar-2027/"');
  });
});

it("FunPet segue o ponto 11.2 do aviso da U.Porto", () => {
  const id = "icbas-funpet-bolsa-investigacao-2027";
  const doc = new JSDOM(page(id)).window.document;
  expect(doc.querySelector(".answer")?.textContent).toContain("4 de janeiro de 2027");
  expect(doc.querySelector("blockquote q")?.textContent).toContain("04 de janeiro de 2027");
  expect(doc.querySelector(".verif a")?.getAttribute("href")).toMatch(/sigarra\.up\.pt.*Aviso\.pdf$/);
  expect(page("bolsas-premios-candidaturas")).not.toContain("O cabeçalho e o texto indicam datas diferentes");
});

describe("Datalimite, obrigações fiscais de início de 2027", () => {
  it.each([
    ["comunicacao-faturas-at-2027", "7 de janeiro de 2027", "Comunicação mensal por inexistência de faturação"],
    ["comunicacao-inventarios-2027", "1 de fevereiro de 2027", "30 de abril de 2027"],
    ["declaracao-rendimentos-titulares-2027", "20 de janeiro de 2027", "15 dias a contar desse facto"],
    ["modelo-10-2027", "1 de março de 2027", "final do mês de fevereiro"],
  ])("%s explica a regra e a exceção na página existente", (id, prazo, detalhe) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.title).toBe(doc.querySelector("h1")!.textContent + " | datalimite.pt");
    expect(doc.querySelector("h1 + .answer")?.textContent?.split(". ")[0]).toContain(prazo);
    expect(doc.querySelector("article")?.textContent).toContain(detalhe);
    if (id !== "comunicacao-faturas-at-2027") expect(doc.querySelector("article .note")?.textContent).toContain("Agenda Fiscal de 2027");
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    expect(ld.filter(o => o["@type"] === "FAQPage")).toHaveLength(1);
    expect(ld.some(o => o["@type"] === "Event")).toBe(false);
    const passos = [...doc.querySelectorAll("article ol li")].map(e => e.textContent);
    expect(ld.find(o => o["@type"] === "HowTo")?.step.map((s: {text: string}) => s.text) ?? []).toEqual(passos);
  });

  it("distingue o reenvio de faturas da substituição do inventário", () => {
    expect(page("enviar-saft-financas")).toContain("reconhece os duplicados");
    expect(page("como-comunicar-inventarios")).toContain("última submissão substitui a anterior");
  });
});

describe("DataLimite, immigration deadlines (official sources checked 2026-12-23)", () => {
  const IDS = [
    "renovar-autorizacao-residencia-cplp-prazo-taxas",
    "deferimento-tacito-renovacao-autorizacao-residencia-aima",
    "estatuto-igualdade-direitos-deveres-brasileiros-prazo",
    "irs-2027-ano-de-chegada-residencia-fiscal-prazo",
    "reagrupamento-familiar-prazo-decisao-aima",
    "autorizacao-residencia-caducada-validade-prorrogacao-aima",
  ];
  const doc = (id: string) => new JSDOM(page(id)).window.document;

  it.each(IDS)("%s: question, first-line answer, official source, review date and canonical release metadata", (id) => {
    const p = prazos.find((x) => x.id === id)!;
    expect(p, id).toBeTruthy();
    const d = doc(id);
    expect(d.querySelectorAll("h1")).toHaveLength(1);
    expect(d.querySelector("h1")?.textContent).toBe(p.pergunta);
    expect(d.querySelector("h1 + .answer")?.textContent).toBe(p.resposta);
    expect(d.querySelector("article")?.textContent).toMatch(/confirme no site oficial/i);
    expect(d.querySelector(".verif a")?.getAttribute("href")).toBe(p.fonte_url);
    expect(d.querySelector("article q")?.textContent).toBe((p as Prazo & {citacao: string}).citacao);
    expect(d.querySelector("article dl")?.textContent).toContain("Quem");
    expect(page(id)).toContain("Verificado a 23 de dezembro de 2026");
    expect(page(id)).not.toContain('content="noindex"');
    expect(d.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://www.datalimite.pt/${id}/`);
    expect(d.querySelector("main")?.innerHTML).toMatch(/href="https:\/\/(?:diariodarepublica\.pt|aima\.gov\.pt|www\.gov\.pt|files\.diariodarepublica\.pt|files\.dre\.pt|info\.portaldasfinancas\.gov\.pt)/);
    expect(fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").split(`<loc>https://www.datalimite.pt/${id}/</loc>`)).toHaveLength(2);
    const faq = [...d.querySelectorAll('script[type="application/ld+json"]')].map((e) => JSON.parse(e.textContent!)).find((o) => o["@type"] === "FAQPage");
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe(p.resposta);
  });

  it("all references use official HTTPS hosts and related pages exist", () => {
    for (const id of IDS) {
      const p = prazos.find((x) => x.id === id) as unknown as { fonte_url: string; citacao: string; verificado: string; fontes: string[][]; sectores: string[]; relacionados?: string[] };
      expect(p.citacao.length, id).toBeGreaterThan(30);
      expect(p.verificado, id).toBe("2026-12-23");
      expect(p.sectores[0], id).toBe("imigrantes");
      for (const url of [p.fonte_url, ...p.fontes.map((f) => f[1])]) {
        const source = new URL(url);
        expect(source.protocol).toBe("https:");
        expect(["diariodarepublica.pt", "files.diariodarepublica.pt", "files.dre.pt", "aima.gov.pt", "www.gov.pt", "info.portaldasfinancas.gov.pt", "poise.portugal2020.pt"]).toContain(source.hostname);
      }
      for (const r of p.relacionados || []) expect(prazos.some((x) => x.id === r), id).toBe(true);
    }
  });

  it("CPLP renewal distinguishes digital fees, exemptions and the portal warning", () => {
    const t = doc("renovar-autorizacao-residencia-cplp-prazo-taxas").body.textContent!;
    for (const s of ["30 dias antes", "90 dias antes", "133,00", "99,80", "79,10", "59,40", "114,30", "1 de março de 2026", "10 dias úteis", "Timor-Leste", "desatualizada"]) expect(t, s).toContain(s);
  });

  it("renewal decision deadline and repeal of tacit approval", () => {
    const t = doc("deferimento-tacito-renovacao-autorizacao-residencia-aima").body.textContent!;
    for (const s of ["11 de setembro de 2026", "n.º 7 do artigo 82.º", "60 dias", "90 dias", "não é aconselhamento jurídico", "artigo 10.º"]) expect(t, s).toContain(s);
  });

  it("family reunification distinguishes the decision and residence periods", () => {
    const t = doc("reagrupamento-familiar-prazo-decisao-aima").body.textContent!;
    for (const s of ["nove meses", "dois anos", "menores", "23 de outubro de 2025", "três meses", "15 meses", "18 meses", "exclui os casos"]) expect(t, s).toContain(s);
  });

  it("document expiry, residence rights and proof of payment are distinct", () => {
    const t = doc("autorizacao-residencia-caducada-validade-prorrogacao-aima").body.textContent!;
    for (const s of ["15 de outubro de 2025", "6 meses", "180 dias", "85-B/2025", "15 de abril de 2026", "60 dias"]) expect(t, s).toContain(s);
  });

  it("arrival-year income tax, partial residence and general filing deadline", () => {
    const d = doc("irs-2027-ano-de-chegada-residencia-fiscal-prazo");
    expect(d.body.textContent).toContain("1 de abril a 30 de junho de 2027");
    expect(d.body.textContent).toContain("183 dias");
    expect(d.body.textContent).toContain("residência parcial");
    expect(d.querySelector('a[href="/irs-entrega-2027/"]')).toBeTruthy();
  });

  it("equal status depends on a valid residence permit", () => {
    const t = doc("estatuto-igualdade-direitos-deveres-brasileiros-prazo").body.textContent!;
    for (const s of ["não tem prazo de validade", "caducar ou for cancelada", "Porto Seguro", "02.12.2026"]) expect(t).toContain(s);
  });

  it("immigration index lists all six pages and business index excludes them", () => {
    const s = fs.readFileSync(path.join(DIST, "sector/imigrantes/index.html"), "utf8");
    for (const id of IDS) expect(s, id).toContain(`href="/${id}/"`);
    const emp = fs.readFileSync(path.join(DIST, "sector/empresas/index.html"), "utf8");
    for (const id of IDS) expect(emp, id).not.toContain(`href="/${id}/"`);
  });
});

describe("DataLimite company deadlines, reviewed on 23 December 2026", () => {
  const RGPC = "relatorio-anual-rgpc-2027-prazo";
  const CANAL = "canal-de-denuncias-obrigatorio-empresas-50-trabalhadores";
  const NIS2 = "nis2-portugal-myciber-medidas-minimas-prazo";
  const EUDR = "eudr-30-junho-2027-micro-pequenas-empresas";
  const VERDE = "alegacoes-ambientais-vagas-proibidas-diretiva-2024-825";
  const IA = "aviso-ia-chatbot-artigo-50-ai-act-data";
  const SAL = "transparencia-salarial-diretiva-portugal-prazo-estado";
  const IDS = [RGPC, CANAL, NIS2, EUDR, VERDE, IA, SAL];
  const OFICIAIS = /^https:\/\/(diariodarepublica\.pt|files\.diariodarepublica\.pt|eur-lex\.europa\.eu|(?:www|dyn)\.cncs\.gov\.pt|environment\.ec\.europa\.eu|bte\.dgcp\.mtsss\.gov\.pt|mec-anticorrupcao\.pt)\//;
  const ld = (id: string) => [...new JSDOM(page(id)).window.document.querySelectorAll('script[type="application/ld+json"]')].map((e) => JSON.parse(e.textContent!));
  const texto = (id: string) => new JSDOM(page(id)).window.document.querySelector("article")!.textContent!;

  it.each(IDS)("%s has one canonical, heading, immediate answer, matching FAQ and sitemap entry", (id) => {
    const html = page(id);
    const doc = new JSDOM(html).window.document;
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.title).toBe(doc.querySelector("h1")!.textContent + " | datalimite.pt");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://www.datalimite.pt/${id}/`);
    expect(html).not.toContain('content="noindex"');
    expect(html).toContain("Verificado a 23 de dezembro de 2026");
    expect(fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").split(`<loc>https://www.datalimite.pt/${id}/</loc>`)).toHaveLength(2);
    const faq = ld(id).find((o) => o["@type"] === "FAQPage").mainEntity;
    const visivel = [...doc.querySelectorAll(".faq details")].map((d) => d.querySelector("p")!.textContent);
    expect(faq.slice(1).map((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text)).toEqual(visivel);
    expect(doc.querySelector("h1 + .answer")?.textContent).toBe(faq[0].acceptedAnswer.text);
    for (const link of doc.querySelectorAll('aside a[href^="#"]')) {
      expect(doc.querySelector(link.getAttribute("href")!)).not.toBeNull();
    }
    expect(doc.querySelectorAll("article ol li")).toHaveLength(3);
    expect(doc.querySelector(".resumo")?.textContent).toMatch(/Quem[\s\S]*Quando[\s\S]*Se falhar/);
  });

  it("every guide has dated official sources with excerpts and three actions", async () => {
    const { conformidade, ACESSO } = await import("../datalimite/conformidade.mjs");
    expect(ACESSO).toBe("2026-12-23");
    expect(conformidade.map((c: { id: string }) => c.id)).toEqual(IDS);
    for (const c of conformidade) {
      expect(c.fontes.length, c.id).toBeGreaterThanOrEqual(3);
      const article = texto(c.id);
      for (const f of c.fontes) {
        expect(f.url, c.id).toMatch(OFICIAIS);
        expect(f.citacao.trim(), c.id).toMatch(/\S+\s+\S+/);
        expect(article, c.id).toContain(f.citacao);
        expect(f.nome, c.id).toBeTruthy();
      }
      expect(c.fazer, c.id).toHaveLength(3);
      expect(c.resposta, c.id).toMatch(/20(22|26|27|28)/);
    }
  });

  it("only the Companies index links to all seven guides", () => {
    const empresas = fs.readFileSync(path.join(DIST, "sector/empresas/index.html"), "utf8");
    for (const id of IDS) expect(empresas).toContain(`href="/${id}/"`);
    for (const f of ["index.html", "sector/particulares/index.html", "proximos/index.html", "sectores/index.html"]) {
      const h = fs.readFileSync(path.join(DIST, f), "utf8");
      for (const id of IDS) expect(h, f).not.toContain(id);
    }
  });

  it("RGPC and reporting channels have distinct thresholds, dates and penalties", () => {
    const t = texto(RGPC);
    expect(t).toContain("Em abril de 2027");
    expect(t).toContain("50 ou mais trabalhadores");
    expect(t).toContain("no mês de abril do ano seguinte a que respeita a execução");
    expect(t).toContain("1 000 € a 25 000 €");
    const c = texto(CANAL);
    expect(c).toContain("50 ou mais trabalhadores");
    expect(c).toContain("1 000 € a 125 000 €");
    expect(c).toContain("50 a 249 trabalhadores pode partilhar recursos");
    expect(c).toContain("180 dias");
    expect(c).toContain("18 de junho de 2022");
  });

  it("NIS2 separates the CNCS registration notice from the 24-month period", () => {
    const t = texto(NIS2);
    expect(t).toContain("60 dias após a disponibilização");
    expect(t).toContain("24 meses");
    expect(t).toContain("15 de setembro de 2026");
    expect(t).toContain("30 dias após o início");
    expect(t).toContain("22 de junho de 2028");
    expect(t).toContain("3 de abril de 2026");
    expect(t).toContain("23 de junho de 2026");
    expect(t).toContain("10 milhões de euros");
  });

  it("EUDR applies the product and operator exceptions together", () => {
    const t = texto(EUDR);
    expect(t).toContain("30 de junho de 2027");
    expect(t).toContain("31 de dezembro de 2024");
    expect(t).toContain("30 de dezembro de 2026");
    expect(t).toContain("produtos abrangidos pelo anexo");
    expect(t).toMatch(/madeira/);
    expect(t).toContain("Regulamento (UE) n.º 995/2010");
  });

  it("environmental claims distinguish EU timing from notified national measures", () => {
    const t = texto(VERDE);
    expect(t).toContain("27 de setembro de 2026");
    expect(t).toContain("27 de março de 2026");
    expect(t).toContain("não prova que não exista legislação nacional");
    expect(t).toContain("Number of measures: 0");
  });

  it("AI Act preserves the interaction date and limits the transition to marking", () => {
    const t = texto(IA);
    expect(t).toContain("2 de agosto de 2026");
    expect(t).toContain("2 de dezembro de 2026");
    expect(t).toContain("Regulamento (UE) 2026/1744");
    expect(t).toContain("O aviso ao cliente mantém a data de 2 de agosto de 2026");
  });

  it("pay transparency distinguishes the draft from the EU reporting thresholds", () => {
    const t = texto(SAL);
    expect(t).toContain("7 de junho de 2026");
    expect(t).toContain("5 de agosto de 2026");
    expect(t).toContain("7 de junho de 2027");
    expect(t).toContain("7 de junho de 2031");
    expect(t).toContain("Não foi possível confirmar a transposição");
  });

  it("no sales copy or overlap with the two workplace guides in 1452", () => {
    const proibido = /(€\s*\/\s*mês|por mês|preço|comprar|Leak Radar|LeadShortcut|Crowe|PwC|BDO|KPMG|WhistleOn|Cegid|Garrigues|PLMJ|Cuatrecasas|afixacoes-obrigatorias|codigo-conduta-assedio)/i;
    for (const id of IDS) expect(texto(id), id).not.toMatch(proibido);
    for (const id of IDS) expect(page(id), id).not.toMatch(/afixacoes-obrigatorias|codigo-conduta-assedio/);
  });
});

describe("Datalimite, perguntas de 26 de dezembro", () => {
  const guia = "como-fazer-inscricao-exames-nacionais";
  const prazo = "inscricao-exames-nacionais-2027";
  it.each([
    [guia, "5 a 18 de março de 2027", "manual de 2025/26"],
    [prazo, "5 a 18 de março de 2027", "dois dias úteis"],
    ["modelo-30-2027", "31 de dezembro de 2026", "1 de março de 2027"],
    ["oa-quotas-pagamento-antecipado-2027", "31 de dezembro de 2026", "quatro ou seis anos"],
  ])("%s tem uma resposta, passos e perguntas iguais no HTML e nos dados estruturados", (id, data, detalhe) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.title).toBe(doc.querySelector("h1")!.textContent + " | datalimite.pt");
    expect(doc.querySelector("h1 + .answer")?.textContent).toContain(data);
    expect(doc.querySelector("article")?.textContent).toContain(detalhe);
    expect(doc.querySelector(".verif")?.textContent).toContain(id === prazo || id === guia ? "26 de dezembro de 2026" : "29 de dezembro de 2026");
    expect(doc.querySelector("article q")?.textContent).toBeTruthy();
    expect(doc.querySelector("form[data-signup]")).not.toBeNull();
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    const passos = [...doc.querySelectorAll("article ol li")].map(e => e.textContent);
    expect(passos.length).toBeGreaterThanOrEqual(3);
    expect(ld.find(o => o["@type"] === "HowTo")?.step.map((s: {text: string}) => s.text)).toEqual(passos);
    const faq = ld.find(o => o["@type"] === "FAQPage");
    expect(faq.mainEntity.map((q: {name: string}) => q.name)).toContain(doc.querySelector("h1")!.textContent);
    expect(ld.some(o => ["Event", "VideoObject"].includes(o["@type"]))).toBe(false);
  });
  it("o guia da PIEPE tem um único URL, sem duplicar o prazo no calendário", () => {
    expect(page(prazo)).toContain('href="/' + guia + '/"');
    for (const link of ["/" + prazo + "/", "/sector/estudantes/", "https://jnepiepe.dge.mec.pt/"])
      expect(page(guia)).toContain('href="' + link + '"');
    expect(fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").split("/" + guia + "/</loc>")).toHaveLength(2);
    expect(fs.readFileSync(path.join(DIST, "calendario.ics"), "utf8")).not.toContain("UID:" + guia);
  });
});

describe("Datas e procedimentos de 28 de dezembro", () => {
  it.each([
    ["retencoes-na-fonte-pagamento-2027", "20 de janeiro de 2027", "11 de janeiro", "22 de fevereiro", "dmr-at-2027"],
    ["interrupcao-carnaval-2027", "8 de fevereiro de 2027", "10 de fevereiro", "11 de fevereiro", "fim-2-periodo-ferias-pascoa-2027"],
    ["fim-2-periodo-ferias-pascoa-2027", "22 de março de 2027", "2 de abril", "25 de março a 2 de abril", "interrupcao-carnaval-2027"],
    ["ferias-judiciais-pascoa-2027", "21 de março de 2027", "29 de março", "seis meses ou mais", "ferias-judiciais-verao-2027"],
  ])("%s liga a resposta à fonte e reproduz os passos visíveis", (id, data, outra, detalhe, relacionado) => {
    const doc = new JSDOM(page(id)).window.document;
    const h1 = doc.querySelector("h1")!.textContent!;
    expect(h1.endsWith("?")).toBe(true);
    if (id !== "retencoes-na-fonte-pagamento-2027") {
      expect(doc.querySelector("[data-count]")).toBeNull();
      expect(doc.querySelector(".kv")?.textContent).toContain("Fim da pausa" + outra);
    }
    expect(doc.title).toBe(h1 + " | datalimite.pt");
    expect(doc.querySelector("h1 + .answer strong")?.textContent).toBe(data);
    expect(doc.querySelector(".answer")?.textContent).toContain(outra);
    expect(doc.querySelector("article")?.textContent).toContain(detalhe);
    expect(doc.querySelector(".verif")?.textContent).toContain(id.includes("pascoa") ? "28 de dezembro de 2026" : "29 de dezembro de 2026");
    expect(doc.querySelector(".verif a[href^='https://']")).toBeTruthy();
    expect(doc.querySelector("article q")?.textContent).toBeTruthy();
    expect(doc.querySelector('article a[href="/' + relacionado + '/"]')).toBeTruthy();
    expect(doc.querySelector("article form[data-signup] button[type=submit]")).toBeTruthy();
    const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    expect(ld.find(o => o["@type"] === "FAQPage").mainEntity[0].acceptedAnswer.text).toBe(doc.querySelector(".answer")?.textContent);
    const steps = [...doc.querySelectorAll("article ol li")].map(e => e.textContent);
    expect(steps).toHaveLength(3);
    expect(ld.find(o => o["@type"] === "HowTo").step.map((s: {text: string}) => s.text)).toEqual(steps);
    expect(ld.some(o => ["Event", "VideoObject"].includes(o["@type"]))).toBe(false);
  });
});

describe("Revisão semanal de 29 de dezembro", () => {
  it.each([
    ["siadap-harmonizacao-2027", "2027-01-31", "Na 2.ª quinzena de janeiro"],
    ["siadap-reuniao-avaliacao-2027", "2027-02-28", "Durante o mês de fevereiro"],
  ])("%s distingue o fim do período da reunião concreta", (id, fim, texto) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.querySelector("h1 + .answer")?.textContent).toContain("2027");
    expect(doc.querySelector("time[data-limit]")?.getAttribute("datetime")).toBe(fim);
    expect(doc.querySelector(".verif a")?.getAttribute("href")).toContain("2007-34446375");
    expect(doc.querySelector("article q")?.textContent).toContain(texto);
    expect(page("siadap-autoavaliacao-2027")).toContain('href="/' + id + '/"');
    expect(page("proximos")).toContain('href="/' + id + '/"');
    expect(page(id)).not.toContain('"@type":"Event"');
    expect(fs.readFileSync(path.join(DIST, "sector/funcao-publica/funcao-publica.ics"), "utf8")).toContain("UID:" + id + "-" + fim);
  });

  it("cita o aviso dos Núcleos de I&D com a hora de fecho", () => {
    const doc = new JSDOM(page("alentejo-2030-nucleos-id-2027")).window.document;
    expect(doc.querySelector(".answer")?.textContent).toContain("29 de janeiro de 2027, às 18h00");
    expect(doc.querySelector("blockquote q")?.textContent).toBe("Fecho 29/01/2027 (18 horas)");
    expect(doc.querySelector(".verif a")?.getAttribute("href")).toContain("ALT2030-2026-53.pdf");
  });
});

describe("Segurança Social na transição de dezembro para janeiro", () => {
  it.each([
    ["simplificacao-ciclo-contributivo-obrigatorio-2027", "1 de janeiro de 2027", "modelo anterior"],
    ["confirmacao-remuneracoes-seguranca-social-dia-20-2027", "20 de janeiro de 2027", "25 de janeiro"],
    ["corrigir-declaracao-remuneracoes-seguranca-social", "20 de janeiro de 2027", "indique 110 €"],
    ["trabalhadores-independentes-pagamento-contribuicoes-2027", "20 de janeiro de 2027", "Serviço Especial"],
  ])("%s liga a resposta ao procedimento e ao prazo certo", (id, data, detalhe) => {
    const doc = new JSDOM(page(id)).window.document;
    expect(doc.title).toBe(doc.querySelector("h1")!.textContent + " | datalimite.pt");
    expect(doc.querySelector("h1 + .answer")?.textContent?.split(". ")[0]).toContain(data);
    expect(doc.querySelector("article")?.textContent).toContain(detalhe);
    const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(e => JSON.parse(e.textContent!));
    const steps = [...doc.querySelectorAll("article ol li")].map(e => e.textContent);
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(schema.find(o => o["@type"] === "HowTo").step.map((s: {text: string}) => s.text)).toEqual(steps);
    expect(schema.filter(o => o["@type"] === "FAQPage")).toHaveLength(1);
    expect(schema.some(o => o["@type"] === "Event")).toBe(false);
  });

  it("distingue correção da DMR fiscal e não duplica a data no calendário", () => {
    const id = "corrigir-declaracao-remuneracoes-seguranca-social";
    expect(page(id)).toContain("fevereiro e março");
    expect(page(id)).toContain("Autoridade Tributária");
    expect(fs.readFileSync(path.join(DIST, "calendario.ics"), "utf8")).not.toContain("UID:" + id);
  });
});

describe("Datalimite, páginas laborais para empresas (lidas nas fontes a 22 de dezembro de 2026)", () => {
  const AFIX = "afixacoes-obrigatorias-2027-empresas";
  const ASSEDIO = "codigo-conduta-assedio-empresas-obrigatorio";
  const ld = (id: string) => [...new JSDOM(page(id)).window.document.querySelectorAll('script[type="application/ld+json"]')].map((e) => JSON.parse(e.textContent!));

  it.each([AFIX, ASSEDIO])("%s: 200 no build, canónico próprio, sem noindex, uma entrada no sitemap, FAQ igual ao texto visível", (id) => {
    const html = page(id);
    const doc = new JSDOM(html).window.document;
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://www.datalimite.pt/${id}/`);
    expect(html).not.toContain('content="noindex"');
    expect(html).toContain("Verificado a 22 de dezembro de 2026");
    expect(fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").split(`<loc>https://www.datalimite.pt/${id}/</loc>`)).toHaveLength(2);
    const faq = ld(id).find((o) => o["@type"] === "FAQPage").mainEntity;
    const visivel = [...doc.querySelectorAll(".faq details")].map((d) => d.querySelector("p")!.textContent);
    expect(faq.slice(1).map((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text)).toEqual(visivel);
    expect(doc.querySelector("h1 + .answer")?.textContent).toBe(faq[0].acceptedAnswer.text);
  });

  it("só o sector Empresas liga às duas páginas; a página inicial e os outros sectores não", () => {
    const empresas = fs.readFileSync(path.join(DIST, "sector/empresas/index.html"), "utf8");
    for (const id of [AFIX, ASSEDIO]) expect(empresas).toContain(`href="/${id}/"`);
    for (const f of ["index.html", "sector/particulares/index.html", "proximos/index.html", "sectores/index.html"]) {
      const h = fs.readFileSync(path.join(DIST, f), "utf8");
      for (const id of [AFIX, ASSEDIO]) expect(h, f).not.toContain(id);
    }
  });

  it("afixações: 15 linhas da lista da ACT, cada uma com quem, quando, onde, fonte https com citação, artigo e data de consulta", async () => {
    const { afixacoes, paginaAfixacoes, ACESSO } = await import("../datalimite/laborais.mjs");
    expect(ACESSO).toBe("2026-12-22");
    expect(afixacoes).toHaveLength(15);
    expect(new Set(afixacoes.map((a: { id: string }) => a.id)).size).toBe(15);
    for (const a of afixacoes) {
      expect(a.quem, a.id).toBeTruthy();
      expect(a.quando, a.id).toBeTruthy();
      expect(a.onde, a.id).toBeTruthy();
      expect(a.aplica, a.id).toBeTruthy();
      expect(a.fonte.url, a.id).toMatch(/^https:\/\/diariodarepublica\.pt\//);
      expect(a.fonte.nome, a.id).toMatch(/artigo \d+\.º/);
      expect(a.fonte.citacao.length, a.id).toBeGreaterThan(40);
    }
    expect(afixacoes.filter((a: { aplica: string }) => a.aplica.startsWith("Todas as empresas"))).toHaveLength(5);
    expect(paginaAfixacoes.resposta).toContain("15 tipos");
    const doc = new JSDOM(page(AFIX)).window.document;
    expect(doc.querySelectorAll("ol.afix > li")).toHaveLength(15);
    expect(doc.querySelectorAll("ol.afix > li dt").length).toBeGreaterThanOrEqual(15 * 4);
    expect(doc.querySelector("article")!.textContent).toContain("consultado a 22 de dezembro de 2026");
    expect(page(AFIX)).toContain("portal.act.gov.pt/AnexosPDF");
  });

  it("afixações: datas e prazos do mapa de férias, do horário e da alteração de horário batem com o texto citado", () => {
    const t = new JSDOM(page(AFIX)).window.document.querySelector("article")!.textContent!;
    expect(t).toContain("até 15 de Abril de cada ano");
    expect(t).toContain("entre esta data e 31 de Outubro");
    expect(t).toContain("15 de abril de 2027");
    expect(t).toContain("31 de outubro de 2027");
    expect(t).toContain("antecedência de sete dias relativamente ao início da sua aplicação, ou três dias em caso de microempresa");
    expect(t).toContain("em lugar bem visível");
  });

  it("assédio: limite de sete trabalhadores, vigor desde 1 de outubro de 2017, sem valores de coimas nem modelo", () => {
    const doc = new JSDOM(page(ASSEDIO)).window.document;
    const t = doc.querySelector("article")!.textContent!;
    expect(doc.querySelector("h1")!.textContent).toBe("Código de conduta contra o assédio: que empresas são obrigadas e até quando");
    expect(doc.querySelector("h1 + .answer")!.textContent).toContain("sete ou mais trabalhadores");
    expect(doc.querySelector("h1 + .answer")!.textContent).toContain("1 de outubro de 2017");
    expect(t).toContain("sempre que a empresa tenha sete ou mais trabalhadores");
    expect(t).toContain("contraordenação grave (artigo 127.º, n.º 7)");
    expect(t).toContain("A lei não fixa um conteúdo mínimo");
    expect(t).not.toMatch(/\d[\d.,]*\s*(€|euros)/i);
    expect(t).not.toMatch(/modelo (para )?(descarregar|à venda)|comprar/i);
    const fontes = [...doc.querySelectorAll("p.src a")].map((a) => a.getAttribute("href")!);
    expect(fontes.every((u) => u.startsWith("https://"))).toBe(true);
    expect(fontes.some((u) => u.includes("diariodarepublica.pt"))).toBe(true);
    expect(fontes.some((u) => u.includes("portal.act.gov.pt"))).toBe(true);
  });

  it("as duas páginas ligam-se entre si e não levam marca de outros projetos nem Gymboree", () => {
    expect(page(AFIX)).toContain(`href="/${ASSEDIO}/"`);
    expect(page(ASSEDIO)).toContain(`href="/${AFIX}/"`);
    for (const id of [AFIX, ASSEDIO]) expect(page(id)).not.toMatch(/Gymboree|leadshortcut|cognixhub/i);
  });
});
