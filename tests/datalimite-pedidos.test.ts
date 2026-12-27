// datalimite.pt T06/T11: sinal gravado em D1 com is_test, anti-robô, páginas só com PEDIDOS_TESTE e sem alterar a build normal.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { describe, it, expect } from "vitest";
// @ts-expect-error o @types/node 20 do projeto ainda não tem tipos para node:sqlite
import { DatabaseSync } from "node:sqlite";
import { handlePedido, isTestEmail, MSG } from "../datalimite/lib/pedidos.js";

function fakeD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync("datalimite/migrations/002-pedidos.sql", "utf8"));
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
const turnstileOk = (action = "pedido") => (async () => ({ json: async () => ({ success: true, action }) })) as unknown as typeof fetch;
const turnstileNo = (async () => ({ json: async () => ({ success: false, "error-codes": ["invalid-input-response"] }) })) as unknown as typeof fetch;
const base = { kind: "orcamento_limpeza", email: "leadshortcut+teste@gmail.com", consent: true, ts: "tok", concelho: "Mação", area: "2-10", page: "/limpeza-de-terrenos-prazo/", utm_source: "junta" };
const env = (DB: unknown) => ({ DB, TURNSTILE_SECRET: "x" });

describe("handlePedido", () => {
  it("grava o pedido de teste com is_test=1 e sem cobrar nada", async () => {
    const DB = fakeD1();
    const r = await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk(), now: new Date("2026-12-27T13:00:00Z") });
    expect(r).toEqual({ status: 200, body: { ok: true, estado: "recebido" } });
    const row = DB.raw.prepare("SELECT * FROM pedidos").get();
    expect(row).toMatchObject({ kind: "orcamento_limpeza", email: "leadshortcut+teste@gmail.com", is_test: 1, concelho: "Mação", area: "2-10", utm_source: "junta" });
  });
  it("um email real fica com is_test=0 e o mesmo pedido repetido não duplica", async () => {
    const DB = fakeD1();
    const b = { ...base, kind: "lembrete_pu", email: "Agricultor@Exemplo.PT", preco: "29 EUR" };
    await handlePedido({ body: b, env: env(DB), fetchImpl: turnstileOk() });
    const r2 = await handlePedido({ body: b, env: env(DB), fetchImpl: turnstileOk() });
    expect(r2.body).toEqual({ ok: true, estado: "ja-recebido" });
    expect(DB.raw.prepare("SELECT COUNT(*) n, MIN(is_test) t FROM pedidos").get()).toEqual({ n: 1, t: 0 });
    expect(DB.raw.prepare("SELECT email, preco_mostrado FROM pedidos").get()).toEqual({ email: "agricultor@exemplo.pt", preco_mostrado: null }); // nunca se guarda preço
  });
  it("a ajuda paga deixou de existir: o tipo antigo é recusado e nada é gravado", async () => {
    const DB = fakeD1();
    const r = await handlePedido({ body: { ...base, kind: "ajuda_paga_pu" }, env: env(DB), fetchImpl: turnstileOk() });
    expect(r.status).toBe(400);
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 0 });
  });
  it("recusa robôs, tipos desconhecidos, emails maus, sem consentimento e descartáveis", async () => {
    const DB = fakeD1();
    expect((await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileNo })).status).toBe(403);
    expect((await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk("inscricao") })).status).toBe(403);
    expect((await handlePedido({ body: base, env: { DB }, fetchImpl: turnstileOk() })).status).toBe(503);
    expect((await handlePedido({ body: { ...base, kind: "x" }, env: env(DB), fetchImpl: turnstileOk() })).status).toBe(400);
    expect((await handlePedido({ body: { ...base, email: "sem-arroba" }, env: env(DB), fetchImpl: turnstileOk() })).body).toMatchObject({ error: MSG.invalido });
    expect((await handlePedido({ body: { ...base, consent: false }, env: env(DB), fetchImpl: turnstileOk() })).body).toMatchObject({ error: MSG.consent });
    expect((await handlePedido({ body: { ...base, email: "a@mailinator.com" }, env: env(DB), fetchImpl: turnstileOk() })).body).toMatchObject({ error: MSG.descartavel });
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 0 });
  });
  it("o honeypot finge sucesso e não grava", async () => {
    const DB = fakeD1();
    const r = await handlePedido({ body: { ...base, hp: "http://spam" }, env: env(DB), fetchImpl: turnstileOk() });
    expect(r.status).toBe(200);
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 0 });
  });
  it("isTestEmail só aceita +teste", () => {
    expect(isTestEmail("leadshortcut+teste@gmail.com")).toBe(true);
    expect(isTestEmail("teste@gmail.com")).toBe(false);
  });
});

describe("build das páginas T06/T11", () => {
  const run = (env: Record<string, string>) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dl-pedidos-"));
    try {
      execFileSync("node", ["build.mjs"], { cwd: "datalimite", env: { ...process.env, BUILD_DATE: "2026-12-27", DIST_DIR: dir, ...env }, stdio: "pipe" });
      return dir;
    } catch (e) { fs.rmSync(dir, { recursive: true, force: true }); throw e; }
  };
  it("prévia: noindex, fora do sitemap, 2027 «não publicado», sem Gymboree, T11 só aviso grátis (sem 29 € nem linha paga), T06 sem garantia de orçamento", () => {
    const dir = run({ PEDIDOS_TESTE: "previa" });
    try {
      const sitemap = fs.readFileSync(path.join(dir, "sitemap.xml"), "utf8");
      for (const p of ["limpeza-de-terrenos-prazo", "pedido-unico-prazo"]) {
        const html = fs.readFileSync(path.join(dir, p, "index.html"), "utf8");
        expect(html).toContain('<meta name="robots" content="noindex">');
        expect(sitemap).not.toContain(p);
        expect(html).toMatch(/ainda não (foi )?publicad/);
        expect(html).not.toMatch(/gymboree/i);
        expect(html).toContain("Fontes oficiais");
        expect(html).toContain("/incorporar/");
      }
      const pu = fs.readFileSync(path.join(dir, "pedido-unico-prazo", "index.html"), "utf8");
      const limpeza = fs.readFileSync(path.join(dir, "limpeza-de-terrenos-prazo", "index.html"), "utf8");
      for (const html of [pu, limpeza]) {
        expect(html).not.toMatch(/29\s*(€|EUR|euros)/i);
        expect(html).not.toMatch(/ajuda[ _]paga|data-preco|pagamento único|name="quero"/i);
        expect(html).not.toMatch(/\d+(,\d+)?\s*(€|EUR)\s*(\+|por|\/)/i);
      }
      expect(pu).toContain("Quero o aviso grátis");
      expect(pu).toContain('data-pedido="lembrete_pu"');
      expect(pu).toMatch(/este botão não cobra nada/i);
      expect(limpeza).toContain("Não garantimos que receba um orçamento");
      expect(limpeza).toContain("não o passamos a nenhuma empresa");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it("publicação sem o sim do Nuno falha; modo inválido falha; com o sim sai indexável", () => {
    expect(() => run({ PEDIDOS_TESTE: "publico" })).toThrow();
    expect(() => run({ PEDIDOS_TESTE: "sim" })).toThrow();
    const dir = run({ PEDIDOS_TESTE: "publico", PEDIDOS_APROVADO_NUNO: "1" });
    try {
      expect(fs.readFileSync(path.join(dir, "sitemap.xml"), "utf8")).toContain("/limpeza-de-terrenos-prazo/");
      expect(fs.readFileSync(path.join(dir, "limpeza-de-terrenos-prazo", "index.html"), "utf8")).toContain("index,follow");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
  it("sem a variável não aparece nenhuma das páginas", () => {
    const dir = run({});
    try {
      expect(fs.existsSync(path.join(dir, "limpeza-de-terrenos-prazo"))).toBe(false);
      expect(fs.existsSync(path.join(dir, "pedido-unico-prazo"))).toBe(false);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
});
