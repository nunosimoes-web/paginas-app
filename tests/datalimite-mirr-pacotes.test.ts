// datalimite.pt T05 (MIRR): pedido de pacote A/B gravado com teste, pacote, preço mostrado e is_test;
// migração 003 sem perda de dados; páginas noindex sempre, fora do sitemap, sem ligação entre A e B, um preço por página.
import { JSDOM } from "jsdom";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describe, it, expect } from "vitest";
// @ts-expect-error o @types/node 20 do projeto ainda não tem tipos para node:sqlite
import { DatabaseSync } from "node:sqlite";
import { handlePedido, MSG } from "../datalimite/lib/pedidos.js";
import { PACOTES_T05 } from "../datalimite/lib/pacotes-t05.js";
import { APROVADO_NUNO_T05 } from "../datalimite/mirr-pacotes.mjs";

const mig = (n: string) => fs.readFileSync(`datalimite/migrations/${n}`, "utf8");
function fakeD1(antes?: (db: InstanceType<typeof DatabaseSync>) => void) {
  const db = new DatabaseSync(":memory:");
  db.exec(mig("002-pedidos.sql"));
  antes?.(db);
  db.exec(mig("003-pedidos-pacotes.sql"));
  db.exec(mig("004-pedidos-pacote.sql"));
  return {
    raw: db,
    prepare(sql: string) {
      let args: unknown[] = [];
      const st = {
        bind(...a: unknown[]) { args = a; return st; },
        async run() { const r = db.prepare(sql).run(...(args as never[])); return { meta: { changes: Number(r.changes) } }; },
      };
      return st;
    },
  };
}
const turnstileOk = (async () => ({ json: async () => ({ success: true, action: "pedido" }) })) as unknown as typeof fetch;
const env = (DB: unknown) => ({ DB, TURNSTILE_SECRET: "x" });
const baseA = {
  kind: "servico_t05", teste: "T05", pacote: "A", preco: PACOTES_T05.A.preco, nome: "Teste", empresa: "Empresa de teste",
  email: "leadshortcut+teste@gmail.com", msg: "", consent: true, ts: "tok", page: "/mirr-preparado/",
  utm_source: "email", utm_medium: "b2b", utm_campaign: "datalimite-mirr", utm_content: "a",
};

describe("migração 003", () => {
  it("copia as linhas que já existiam e guarda a tabela antiga", () => {
    const DB = fakeD1((db) => db.exec("INSERT INTO pedidos (kind, email, consent_at, is_test) VALUES ('lembrete_pu','x+teste@gmail.com','2026-12-27',1)"));
    expect(DB.raw.prepare("SELECT kind, email, is_test, pacote FROM pedidos").all()).toEqual([{ kind: "lembrete_pu", email: "x+teste@gmail.com", is_test: 1, pacote: null }]);
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos_v1_20261227").get()).toEqual({ n: 1 });
  });
});

describe("migração 004", () => {
  it("preserva a unicidade sem pacote e permite repor o índice anterior sem tocar nos dados", () => {
    const db = fakeD1().raw;
    const insert = "INSERT INTO pedidos (kind,email,consent_at,is_test) VALUES ('lembrete_pu','x+teste@gmail.com','2026-12-27',1)";
    db.exec(insert);
    expect(() => db.exec(insert)).toThrow(/UNIQUE/);
    db.exec(mig("rollback/004-pedidos-pacote.sql"));
    expect(() => db.exec(insert)).toThrow(/UNIQUE/);
    expect(db.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 1 });
  });
});

describe("handlePedido T05", () => {
  it("pacote A de teste: grava teste, pacote, preço mostrado, nome, empresa e is_test=1", async () => {
    const DB = fakeD1();
    const r = await handlePedido({ body: baseA, env: env(DB), fetchImpl: turnstileOk, now: new Date("2026-12-27T15:00:00Z") });
    expect(r).toEqual({ status: 200, body: { ok: true, estado: "recebido" } });
    expect(DB.raw.prepare("SELECT kind, teste, pacote, preco_mostrado, nome, empresa, is_test, utm_content FROM pedidos").get()).toEqual({
      kind: "servico_t05", teste: "T05", pacote: "A", preco_mostrado: "190 € + IVA por estabelecimento", nome: "Teste", empresa: "Empresa de teste", is_test: 1, utm_content: "a",
    });
  });
  it("pacote B com email real: is_test=0, preço do B, sem duplicar", async () => {
    const DB = fakeD1();
    const b = { ...baseA, pacote: "B", preco: PACOTES_T05.B.preco, email: "Geral@Oficina.pt", utm_content: "b", page: "/prazos-ambientais-do-ano/" };
    await handlePedido({ body: b, env: env(DB), fetchImpl: turnstileOk });
    expect((await handlePedido({ body: b, env: env(DB), fetchImpl: turnstileOk })).body).toEqual({ ok: true, estado: "ja-recebido" });
    expect(DB.raw.prepare("SELECT COUNT(*) n, email, pacote, preco_mostrado, is_test FROM pedidos").get()).toEqual({
      n: 1, email: "geral@oficina.pt", pacote: "B", preco_mostrado: "290 €/ano + IVA por estabelecimento", is_test: 0,
    });
  });
  it("recusa sem nome, sem empresa, pacote desconhecido e preço diferente do da página (não conta sem ver o preço)", async () => {
    const DB = fakeD1();
    expect((await handlePedido({ body: { ...baseA, nome: " " }, env: env(DB), fetchImpl: turnstileOk })).body).toMatchObject({ error: MSG.nome });
    expect((await handlePedido({ body: { ...baseA, empresa: "" }, env: env(DB), fetchImpl: turnstileOk })).body).toMatchObject({ error: MSG.empresa });
    expect((await handlePedido({ body: { ...baseA, pacote: "C" }, env: env(DB), fetchImpl: turnstileOk })).status).toBe(400);
    expect((await handlePedido({ body: { ...baseA, preco: "" }, env: env(DB), fetchImpl: turnstileOk })).status).toBe(409);
    expect((await handlePedido({ body: { ...baseA, preco: PACOTES_T05.B.preco }, env: env(DB), fetchImpl: turnstileOk })).status).toBe(409);
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 0 });
  });
  it("produção só aceita o T05: kinds de T06/T11 (PR #177, não aprovado) dão 400 e Turnstile falhado dá 403, sem gravar", async () => {
    const DB = fakeD1();
    for (const kind of ["orcamento_limpeza", "lembrete_pu", "ajuda_paga_pu"]) {
      expect((await handlePedido({ body: { ...baseA, kind }, env: env(DB), fetchImpl: turnstileOk })).status).toBe(400);
    }
    const turnstileNao = async () => new Response(JSON.stringify({ success: false, "error-codes": ["invalid-input-response"] }));
    expect((await handlePedido({ body: baseA, env: env(DB), fetchImpl: turnstileNao })).status).toBe(403);
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 0 });
  });
});

describe("build das páginas T05", () => {
  const run = (e: Record<string, string>) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dl-t05-"));
    try {
      execFileSync("node", ["build.mjs"], { cwd: "datalimite", env: { ...process.env, BUILD_DATE: "2026-12-27", DIST_DIR: dir, ...e }, stdio: "pipe" });
      return dir;
    } catch (err) { fs.rmSync(dir, { recursive: true, force: true }); throw err; }
  };
  const ler = (dir: string, p: string) => fs.readFileSync(path.join(dir, p, "index.html"), "utf8");
  const verificar = (dir: string) => {
    const sitemap = fs.readFileSync(path.join(dir, "sitemap.xml"), "utf8");
    const headers = fs.readFileSync(path.join(dir, "_headers"), "utf8");
    const a = ler(dir, "mirr-preparado"), b = ler(dir, "prazos-ambientais-do-ano");
    for (const [html, p, outra] of [[a, "mirr-preparado", "prazos-ambientais-do-ano"], [b, "prazos-ambientais-do-ano", "mirr-preparado"]]) {
      expect(html).toContain('<meta name="robots" content="noindex">');
      expect(headers).toContain(`/${p}/*\n  X-Robots-Tag: noindex`);
      expect(sitemap).not.toContain(p);
      expect(html).not.toContain(`/${outra}/`); // sem ligação de A para B nem de B para A
      expect(html).not.toMatch(/gymboree|<s>|<del>|(?<!não )garantimos|testemunho/i);
      expect(html).toContain("A lista: quem está obrigado e até quando");
      expect(html).toContain("apambiente.pt/residuos/mapa-integrado-de-registo-de-residuos-mirr");
      expect(html).toContain("Quero este serviço");
      expect(html).toContain("Não damos parecer jurídico");
      expect(html).toContain("Não entregamos o mapa em vosso nome");
      expect(html).toContain("Quem responde e quando");
      for (const n of ["nome", "empresa", "email", "msg"]) expect(html).toContain(`name="${n}"`);
      // T05 28/12: textos verdadeiros (P9 taxa SIRER sem valor, P10 prazo de conservação junto da privacidade)
      expect(html).toContain("A taxa SIRER da APA, que é paga por vocês à APA e tem de estar paga para submeter o mapa.");
      expect(html).not.toMatch(/30\s*€|€\s*30\b/);
      expect(html).toContain("Os documentos que nos enviarem servem só para preparar a vossa folha e os avisos. Apagamo-los até 90 dias depois do fim do serviço, exceto o que a lei obriga a guardar para a fatura.");
      expect(html).not.toMatch(/o ano inteiro/i);
    }
    // um pacote e um preço por página
    expect(a).toContain(`data-t05="A" data-preco="${PACOTES_T05.A.preco}"`);
    expect(a).not.toContain("290");
    expect(b).toContain(`data-t05="B" data-preco="${PACOTES_T05.B.preco}"`);
    expect(b).not.toContain("190");
    expect(b).toContain("Sem renovação automática");
    expect(b.match(/<h1>(.*?)<\/h1>/)?.[1]).toBe("As datas ambientais da vossa empresa, com fonte oficial, durante 12 meses");
    // títulos diferentes
    expect(a.match(/<h1>(.*?)<\/h1>/)?.[1]).not.toEqual(b.match(/<h1>(.*?)<\/h1>/)?.[1]);
    // nem o menu nem a página inicial ligam às páginas
    expect(fs.readFileSync(path.join(dir, "index.html"), "utf8")).not.toMatch(/mirr-preparado|prazos-ambientais-do-ano/);
  };
  it("A depois A mostra a confirmação de repetição e não conta testes no placar", async () => {
    const dir = run({});
    const DB = fakeD1();
    try {
      const html = ler(dir, "mirr-preparado");
      const enviar = async () => {
        const { window } = new JSDOM(html, { runScripts: "outside-only", url: "https://www.datalimite.pt/mirr-preparado/" });
        try {
          const doc = window.document;
          const f = doc.querySelector<HTMLFormElement>("form[data-t05]")!;
          for (const [k, v] of Object.entries({ nome: baseA.nome, empresa: baseA.empresa, email: baseA.email })) {
            f.querySelector<HTMLInputElement>(`[name="${k}"]`)!.value = v;
          }
          f.querySelector<HTMLInputElement>("[name=consent]")!.checked = true;
          let hits = 0;
          window.navigator.sendBeacon = () => { hits++; return true; };
          window.fetch = async (_, init) => {
            const r = await handlePedido({ body: JSON.parse(String(init?.body)), env: env(DB), fetchImpl: turnstileOk, sendImpl: async () => ({ ok: true }) });
            return Response.json(r.body);
          };
          window.eval(doc.querySelector("main script")!.textContent!);
          Object.assign(window, { turnstile: {
            render(_: Element, options: { callback: (token: string) => void }) { options.callback("tok"); return 1; },
            remove() {},
          } });
          f.dispatchEvent(new window.Event("submit", { cancelable: true }));
          await new Promise(resolve => setImmediate(resolve));
          expect(hits).toBe(0);
          return f.querySelector(".msg")!.textContent;
        } finally { window.close(); }
      };
      expect(await enviar()).toContain("Pedido recebido.");
      expect(await enviar()).toBe("Já recebemos o vosso pedido para este pacote. Respondemos por email.");
      expect(DB.raw.prepare("SELECT COUNT(*) n, is_test FROM pedidos").get()).toEqual({ n: 1, is_test: 1 });
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it("menu T05 reutiliza os três links, mantém o alerta fora e devolve o foco com Escape", () => {
    const dir = run({});
    try {
      for (const slug of ["mirr-preparado", "prazos-ambientais-do-ano"]) {
        const { window } = new JSDOM(ler(dir, slug), { runScripts: "outside-only", url: "https://www.datalimite.pt/" });
        const doc = window.document;
        const button = doc.querySelector<HTMLButtonElement>("nav.top button")!;
        const links = doc.getElementById(button.getAttribute("aria-controls")!)!;
        expect(button.getAttribute("aria-label")).toBe("Menu principal");
        expect(button.getAttribute("aria-expanded")).toBe("false");
        expect(Array.from(links.querySelectorAll("a"), a => a.pathname)).toEqual(["/proximos/", "/sectores/", "/sobre/"]);
        expect(doc.querySelector("nav.top > a.cta")?.textContent).toBe("Alerta grátis");
        // O jsdom não aplica a media query móvel. O CSS é verificado no Chrome.
        button.style.display = "block";
        window.eval(doc.querySelector("main script")!.textContent!);
        button.click();
        expect(button.getAttribute("aria-expanded")).toBe("true");
        links.querySelector("a")!.focus();
        doc.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
        expect(button.getAttribute("aria-expanded")).toBe("false");
        expect(doc.activeElement).toBe(button);
        window.close();
      }
      expect(ler(dir, "proximos")).not.toContain("m5-toggle");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it("prévia: tudo noindex, fora do sitemap, sem ligações cruzadas", () => {
    const dir = run({ MIRR_PACOTES: "previa" });
    try { verificar(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it("publicação (sim do Nuno a 27/12): sem a variável as duas páginas saem, noindex e fora do sitemap; valor inválido falha", () => {
    expect(APROVADO_NUNO_T05).toBe("2026-12-27");
    expect(() => run({ MIRR_PACOTES: "sim" })).toThrow();
    for (const e of [{}, { MIRR_PACOTES: "publico" }] as Record<string, string>[]) {
      const dir = run(e);
      try { verificar(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
  });
  it("MIRR_PACOTES=0 desliga: nenhuma das páginas nem os cabeçalhos", () => {
    const dir = run({ MIRR_PACOTES: "0" });
    try {
      expect(fs.existsSync(path.join(dir, "mirr-preparado"))).toBe(false);
      expect(fs.existsSync(path.join(dir, "prazos-ambientais-do-ano"))).toBe(false);
      expect(fs.readFileSync(path.join(dir, "_headers"), "utf8")).not.toContain("mirr-preparado");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
});
