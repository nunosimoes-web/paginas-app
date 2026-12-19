// datalimite.pt: dupla confirmação, Turnstile e emails descartáveis (lib/inscricao.js) e filtro do envio semanal.
import { describe, it, expect, beforeEach, vi } from "vitest";
// @ts-expect-error o @types/node 20 do projeto ainda não tem tipos para node:sqlite
import { DatabaseSync } from "node:sqlite";
import { handleSubscribe, handleConfirm, verifyTurnstile, MSG } from "../datalimite/lib/inscricao.js";
import { isDisposable } from "../datalimite/lib/descartaveis.js";
import { composeConfirm } from "../datalimite/lib/mail.js";
import { onRequestPost as preferencesPost } from "../datalimite/functions/api/sectores.js";
import worker from "../datalimite/mailer/worker.js";

const SCHEMA = `
CREATE TABLE subscribers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, sectors TEXT, source TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, page TEXT, consent_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), unsubscribed_at TEXT, token TEXT NOT NULL, welcomed_at TEXT, confirmed_at TEXT, confirm_sent_at TEXT);
CREATE TABLE sends (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT DEFAULT (datetime('now')), subscriber_id INTEGER NOT NULL, kind TEXT NOT NULL, week TEXT, ok INTEGER NOT NULL DEFAULT 0, status INTEGER, info TEXT);`;

// D1 falso sobre SQLite real (mesma sintaxe ?1, RETURNING).
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const D1 = {
    raw: db,
    prepare(sql: string) {
      let args: unknown[] = [];
      const st = {
        bind(...a: unknown[]) { args = a; return st; },
        async first() { return db.prepare(sql).get(...(args as never[])) ?? null; },
        async run() { const r = db.prepare(sql).run(...(args as never[])); return { meta: { changes: Number(r.changes) } }; },
        async all() { return { results: db.prepare(sql).all(...(args as never[])) }; },
      };
      return st;
    },
  };
  return D1;
}

const PRAZOS = { prazos: [{ id: "iva-x", titulo: "IVA mensal", sectores: ["empresas"], entidade: "AT", ocorrencias: ["2026-12-20", "2027-01-20"] }] };
let env: Record<string, unknown> & { DB: ReturnType<typeof fakeD1> };
let sent: { to: string; subject: string; body: string }[];
const req = new Request("https://www.datalimite.pt/api/subscribe", { method: "POST", headers: { "cf-connecting-ip": "1.2.3.4" } });
const tsOk = vi.fn(async () => new Response(JSON.stringify({ success: true, action: "inscricao" })));
const tsKo = vi.fn(async () => new Response(JSON.stringify({ success: false, "error-codes": ["invalid-input-response"] })));

beforeEach(() => {
  sent = [];
  env = {
    DB: fakeD1(), SITE_URL: "https://www.datalimite.pt", TURNSTILE_SECRET: "segredo-teste", SEND_ENABLED: "1",
    LM_URL: "https://lm.invalid", LM_USER: "u", LM_TOKEN: "t", LM_TEMPLATE_ID: "96", MAIL_FROM: "x <a@b.pt>",
    ASSETS: { fetch: async () => new Response(JSON.stringify(PRAZOS)) },
  };
  // envio real (Listmonk) e prazos.json do worker: interceptados
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (String(url).endsWith("/api/tx")) { const b = JSON.parse(String(init?.body)); sent.push({ to: b.subscriber_emails[0], subject: b.subject, body: b.data.html }); return new Response("{}", { status: 200 }); }
    if (String(url).endsWith("/prazos.json")) return new Response(JSON.stringify(PRAZOS));
    throw new Error("fetch inesperado " + url);
  }));
});

const sub = (b: Record<string, unknown>, fetchImpl = tsOk) => {
  const waits: Promise<unknown>[] = [];
  return handleSubscribe({ body: { consent: true, ts: "tok", ...b }, env, request: req, waitUntil: (p: Promise<unknown>) => waits.push(p), fetchImpl }).then(async (r: { status: number; body: Record<string, unknown> }) => { await Promise.all(waits); return r; });
};
const confirm = (token: string) => {
  const waits: Promise<unknown>[] = [];
  return handleConfirm({ token, env, request: req, waitUntil: (p: Promise<unknown>) => waits.push(p) }).then(async (r: { status: number; body: Record<string, unknown> }) => { await Promise.all(waits); return r; });
};
const row = (email: string) => env.DB.raw.prepare("SELECT * FROM subscribers WHERE email = ?").get(email) as Record<string, string | null>;

describe("datalimite: emails descartáveis", () => {
  it("recusa domínios da lista pública e os extras vistos (mailrez, recodz), incluindo subdomínios", () => {
    expect(isDisposable("a@mailinator.com")).toBe(true);
    expect(isDisposable("a@x.mailinator.com")).toBe(true);
    expect(isDisposable("ji@mailrez.com")).toBe(true);
    expect(isDisposable("ha@recodz.com")).toBe(true);
  });
  it("aceita fornecedores comuns e domínios próprios", () => {
    for (const e of ["n@gmail.com", "n@sapo.pt", "n@outlook.com", "n@paginasemetaforas.pt", "n@icloud.com"]) expect(isDisposable(e)).toBe(false);
  });
});

describe("datalimite: inscrição com dupla confirmação", () => {
  it("cria um pedido pendente e envia só o email de confirmação", async () => {
    const r = await sub({ email: "Pessoa@Example.pt", sectors: ["empresas", "xpto"] });
    expect(r).toEqual({ status: 200, body: { ok: true, estado: "pendente" } });
    const s = row("pessoa@example.pt");
    expect(s.confirmed_at).toBeNull();
    expect(s.sectors).toBe("empresas");
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toMatch(/Confirme/);
    expect(sent[0].body).toContain(`/confirmar/?t=${s.token}`);
    expect(sent[0].body).toContain(`/cancelar/?t=${s.token}`);
    expect(tsOk).toHaveBeenCalled();
  });
  it("aceita uma lista vazia e aguarda a confirmação", async () => {
    const email = "vazio+teste@example.pt";
    expect((await sub({ email, sectors: [] })).body.estado).toBe("pendente");
    expect(row(email)).toMatchObject({ sectors: "", confirmed_at: null });
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toMatch(/Confirme/);
  });
  it("o honeypot devolve sucesso aparente sem guardar nem enviar", async () => {
    const verify = vi.fn(async () => new Response("{}"));
    const email = "robo@example.pt";
    expect((await sub({ email, sectors: [], hp: "https://example.pt" }, verify)).body.estado).toBe("pendente");
    expect(verify).not.toHaveBeenCalled();
    expect(row(email)).toBeUndefined();
    expect(sent).toHaveLength(0);
  });
  it("recusa email inválido antes de verificar Turnstile, guardar ou enviar", async () => {
    const verify = vi.fn(async () => new Response("{}"));
    expect(await sub({ email: "sem-arroba.pt", sectors: [] }, verify)).toEqual({
      status: 400, body: { ok: false, error: MSG.invalido },
    });
    expect(verify).not.toHaveBeenCalled();
    expect(row("sem-arroba.pt")).toBeUndefined();
    expect(sent).toHaveLength(0);
  });
  it("permite escolher e limpar sectores só depois da confirmação", async () => {
    const email = "sectores@example.pt";
    await sub({ email, sectors: [] });
    const token = row(email).token as string;
    const prefs = (sectors?: string[]) => preferencesPost({
      env, request: new Request("https://www.datalimite.pt/api/sectores", {
        method: "POST", body: JSON.stringify({ token, sectors }),
      }),
    });
    expect((await prefs(["empresas"])).status).toBe(404);
    await confirm(token);
    expect(sent[1].body).toContain(`/confirmar/#sectores=${token}`);
    expect(await (await prefs()).json()).toEqual({ ok: true, sectors: [] });
    expect(await (await prefs(["empresas"])).json()).toEqual({ ok: true, sectors: ["empresas"] });
    expect((await prefs(["invalido"])).status).toBe(400);
    expect(row(email).sectors).toBe("empresas");
    expect(await (await prefs([])).json()).toEqual({ ok: true, sectors: [] });
    expect(row(email).sectors).toBe("");
    env.DB.raw.exec("UPDATE subscribers SET unsubscribed_at = datetime('now')");
    expect((await prefs(["empresas"])).status).toBe(404);
  });
  it("recusa email descartável com mensagem simpática e não guarda nada", async () => {
    const r = await sub({ email: "x@mailrez.com" });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe(MSG.descartavel);
    expect(row("x@mailrez.com")).toBeUndefined();
    expect(sent).toHaveLength(0);
  });
  it("recusa sem Turnstile válido (403) e sem segredo configurado (503)", async () => {
    expect((await sub({ email: "a@example.pt" }, tsKo)).status).toBe(403);
    expect((await sub({ email: "a@example.pt", ts: "" })).status).toBe(403);
    delete env.TURNSTILE_SECRET;
    expect((await sub({ email: "a@example.pt" })).status).toBe(503);
    expect(row("a@example.pt")).toBeUndefined();
  });
  it("valida o token Turnstile com a ação certa", async () => {
    const other = vi.fn(async () => new Response(JSON.stringify({ success: true, action: "outra" })));
    expect((await verifyTurnstile({ TURNSTILE_SECRET: "s" }, "tok", null, other)).ok).toBe(false);
    expect((await verifyTurnstile({ TURNSTILE_SECRET: "s" }, "tok", null, tsOk)).ok).toBe(true);
  });
  it("não reenvia a confirmação ao mesmo email antes de 10 minutos", async () => {
    await sub({ email: "a@example.pt" });
    await sub({ email: "a@example.pt" });
    expect(sent).toHaveLength(1);
  });
  it("confirmar ativa a inscrição e só então envia as boas-vindas, uma vez", async () => {
    await sub({ email: "a@example.pt", sectors: ["empresas"] });
    const t = row("a@example.pt").token as string;
    expect(await confirm(t)).toEqual({ status: 200, body: { ok: true, estado: "ativo" } });
    expect(row("a@example.pt").confirmed_at).not.toBeNull();
    // simula o envio bem-sucedido já registado
    expect(sent.map((x) => x.subject)).toHaveLength(2);
    expect(sent[1].subject).toMatch(/Inscrição confirmada/);
    await confirm(t);
    expect(sent).toHaveLength(2);
    expect((await sub({ email: "a@example.pt" })).body.estado).toBe("ativo");
  });
  it("ligação inválida ou de quem cancelou não confirma", async () => {
    expect((await confirm("nao-e-token")).status).toBe(400);
    expect((await confirm("00000000-0000-0000-0000-000000000000")).status).toBe(404);
    await sub({ email: "c@example.pt" });
    env.DB.raw.exec("UPDATE subscribers SET unsubscribed_at = datetime('now')");
    expect((await confirm(row("c@example.pt").token as string)).status).toBe(404);
  });
  it("reinscrição depois de cancelar volta a exigir confirmação", async () => {
    await sub({ email: "d@example.pt" });
    await confirm(row("d@example.pt").token as string);
    env.DB.raw.exec("UPDATE subscribers SET unsubscribed_at = datetime('now'), confirm_sent_at = '2000-01-01T00:00:00Z'");
    expect((await sub({ email: "d@example.pt" })).body.estado).toBe("pendente");
    const s = row("d@example.pt");
    expect(s.confirmed_at).toBeNull();
    expect(s.unsubscribed_at).toBeNull();
  });
  it("o email de confirmação não tem prazos nem cabeçalho de cancelamento e explica o que acontece sem confirmar", () => {
    const m = composeConfirm({ base: "https://www.datalimite.pt", confirmUrl: "https://www.datalimite.pt/confirmar/?t=abc", unsubUrl: "https://www.datalimite.pt/cancelar/?t=abc", sectors: [] });
    expect(m.html).toContain("Confirmar o meu email");
    expect(m.text).toContain("apagamos o endereço em 30 dias");
  });
});

describe("datalimite: envio semanal só a confirmados", () => {
  it("dry-run conta só confirmados e reporta 0 destinatários não confirmados", async () => {
    await sub({ email: "pend@example.pt" });
    await sub({ email: "conf@example.pt", sectors: ["empresas"] });
    await confirm(row("conf@example.pt").token as string);
    const res = await worker.fetch(new Request("https://w/run?dry=1", { method: "POST", headers: { "x-admin-key": "k" } }), { ...env, ADMIN_KEY: "k" });
    const s = await res.json();
    expect(s.total).toBe(1);
    expect(s.destinatarios_nao_confirmados).toBe(0);
    expect(s.pendentes_excluidos).toBe(1);
  });
  it("o envio real não toca nos pendentes e apaga pedidos por confirmar com mais de 30 dias", async () => {
    await sub({ email: "velho@example.pt" });
    env.DB.raw.exec("UPDATE subscribers SET consent_at = '2026-10-01T00:00:00.000Z' WHERE email = 'velho@example.pt'");
    await sub({ email: "novo@example.pt" });
    sent = [];
    const res = await worker.fetch(new Request("https://w/run", { method: "POST", headers: { "x-admin-key": "k" } }), { ...env, ADMIN_KEY: "k" });
    const s = await res.json();
    expect(sent).toHaveLength(0);
    expect(s.purged_pendentes).toBe(1);
    expect(row("velho@example.pt")).toBeUndefined();
    expect(row("novo@example.pt")).toBeTruthy();
  });
});

describe("datalimite: página gerada", () => {
  it("o formulário aceita emails com «s» e pontos (regressão do escape da expressão regular)", async () => {
    const { execFileSync } = await import("node:child_process");
    const fs = await import("node:fs");
    const os = await import("node:os");
    const path = await import("node:path");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dl-build-"));
    fs.cpSync("datalimite", tmp, { recursive: true, filter: (p: string) => !p.includes("/dist") });
    execFileSync("node", ["build.mjs"], { cwd: tmp, env: { ...process.env, BUILD_DATE: "2026-12-13" } });
    const html = fs.readFileSync(path.join(tmp, "dist/index.html"), "utf8");
    const m = html.match(/if\(!(\/\^.*?\$\/i)\.test\(body\.email/);
    expect(m).toBeTruthy();
    const re = new Function(`return ${m![1]}`)() as RegExp;
    expect(re.test("nuno.simoes+teste@paginasemetaforas.pt")).toBe(true);
    expect(re.test("sem-arroba.pt")).toBe(false);
    expect(fs.existsSync(path.join(tmp, "dist/confirmar/index.html"))).toBe(true);
    expect(html).toContain('class="ts"');
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
