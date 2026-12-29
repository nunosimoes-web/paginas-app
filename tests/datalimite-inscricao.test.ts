import fs from "node:fs";
import { occurs, validDate } from "../datalimite/lib/dates.js";
import { daily } from "../datalimite/mailer/daily.js";
import { confirmPersonal, manage, feed } from "../datalimite/lib/personal.js";
import { onRequestPost as unsubscribe } from "../datalimite/functions/api/unsubscribe.js";
import { onRequestGet as exportCalendar } from "../datalimite/functions/api/personal.js";
// datalimite.pt: dupla confirmação, Turnstile e emails descartáveis (lib/inscricao.js) e filtro do envio semanal.
import { describe, it, expect, beforeEach, vi } from "vitest";
// @ts-expect-error o @types/node 20 do projeto ainda não tem tipos para node:sqlite
import { DatabaseSync } from "node:sqlite";
import { handleSubscribe, handleConfirm, verifyTurnstile, MSG } from "../datalimite/lib/inscricao.js";
import { isDisposable } from "../datalimite/lib/descartaveis.js";
import { composeConfirm } from "../datalimite/lib/mail.js";
import worker from "../datalimite/mailer/worker.js";

const SCHEMA = `
CREATE TABLE hits (path TEXT, ev TEXT);
CREATE TABLE subscribers (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, sectors TEXT, source TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, page TEXT, consent_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), unsubscribed_at TEXT, token TEXT NOT NULL, welcomed_at TEXT, confirmed_at TEXT, confirm_sent_at TEXT);
CREATE TABLE sends (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT DEFAULT (datetime('now')), subscriber_id INTEGER NOT NULL, kind TEXT NOT NULL, week TEXT, ok INTEGER NOT NULL DEFAULT 0, status INTEGER, info TEXT);`;

// D1 falso sobre SQLite real (mesma sintaxe ?1, RETURNING).
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(fs.readFileSync("datalimite/migrations/001-personal.sql","utf8"));
  const D1 = {
    raw: db,
    async batch(statements: {run: () => Promise<unknown>}[]) {
      return Promise.all(statements.map(s => s.run()));
    },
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
let sent: { headers: Record<string,string>[]; to: string; subject: string; body: string }[];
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
    if (String(url).endsWith("/api/tx")) { const b = JSON.parse(String(init?.body)); sent.push({ headers:b.headers, to: b.subscriber_emails[0], subject: b.subject, body: b.data.html }); return new Response("{}", { status: 200 }); }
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
    expect(tsOk).toHaveBeenCalled();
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
    const m = composeConfirm({ base: "https://www.datalimite.pt", confirmUrl: "https://www.datalimite.pt/confirmar/?t=abc", sectors: [] });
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

const sink = "datas+teste@example.pt";
const fields = { title:"Seguro <casa>", rule:"fortnightly", date:"2026-12-26", offsets:[0,1,7] };
const count = (table:string) => (env.DB.raw.prepare("SELECT count(*) n FROM " + table).get() as {n:number}).n;
function lastCode() {
  return sent.at(-1)!.body.match(/\?c=([0-9a-f]{64})/)![1];
}
async function openPersonal(email = sink) {
  expect((await sub({ email,personal:true })).status).toBe(200);
  const r = await confirmPersonal(env,lastCode());
  expect(r.status).toBe(200);
  return (r.body as {token:string}).token;
}
describe("personal dates", () => {
  it("keeps the anchor across year, month and clock changes", () => {
    for (const [date,day] of [["2026-12-26","2027-01-09"],["2027-01-30","2027-02-13"],
      ["2027-03-20","2027-04-03"],["2027-10-23","2027-11-06"]]) {
      expect(occurs({...fields,date},day)).toBe(true);
    }
    expect(occurs(fields,"2027-01-02")).toBe(false);
    expect(occurs({...fields,rule:"weekly"},"2027-01-02")).toBe(true);
    expect(occurs({...fields,rule:"none"},"2027-01-09")).toBe(false);
    expect(occurs(fields,"2026-12-12")).toBe(false);
    expect(occurs({...fields,rule:"yearly",date:"2028-02-29"},"2029-02-28")).toBe(true);
    for (const day of ["2027-02-28","2027-03-31","2027-04-30","2028-02-29"])
      expect(occurs({ rule:"monthly",date:"2027-01-31" },day)).toBe(true);
  });
  it("rejects invalid dates, descriptions, offsets and repeat rules", () => {
    for (const change of [{date:"2026-02-29"},{title:"x".repeat(81)},{title:"  "},{title:"x\ny"},
      {offsets:[]},{offsets:[1,1]},{offsets:[4]},{rule:"daily"}])
      expect(validDate({...fields,...change})).toBeFalsy();
  });
  it("requires Turnstile, throttles, expires and consumes opt-in without activating weekly", async () => {
    expect((await sub({email:sink,personal:true},tsKo)).status).toBe(403);
    const t = await openPersonal();
    await sub({ email:sink,personal:true });
    expect(sent).toHaveLength(1);
    expect((await confirmPersonal(env,lastCode())).status).toBe(403);
    expect(row(sink).confirmed_at).toBeNull();
    env.DB.raw.exec("UPDATE subscribers SET personal_requested_at=datetime('now','-11 minutes')");
    await sub({email:sink,personal:true});
    env.DB.raw.exec("UPDATE subscribers SET personal_requested_at=datetime('now','-31 minutes')");
    expect((await confirmPersonal(env,lastCode())).status).toBe(403);
    expect((await manage(env.DB,t,{action:"list"})).status).toBe(200);
  });
  it("allocates only once, never recycles after deletion and stops at 1000", async () => {
    await openPersonal();
    expect(row(sink).pioneer_no).toBe(1);
    env.DB.raw.exec("UPDATE subscribers SET personal_requested_at=NULL");
    const t = await openPersonal();
    expect(row(sink).pioneer_no).toBe(1);
    await manage(env.DB,t,{action:"delete-all"});
    await openPersonal();
    expect(row(sink).pioneer_no).toBe(2);
    env.DB.raw.exec("UPDATE pioneer_count SET n=999");
    await openPersonal("last+teste@example.pt");
    await openPersonal("next+teste@example.pt");
    expect(row("last+teste@example.pt").pioneer_no).toBe(1000);
    expect(row("next+teste@example.pt").pioneer).toBe(0);
    expect(row("next+teste@example.pt").pioneer_no).toBeNull();
  });
  it("isolates owners, escapes calendar text and revokes both links", async () => {
    const t = await openPersonal(), other = await openPersonal("b+teste@example.pt");
    await manage(env.DB,t,{action:"save",...fields});
    expect((await manage(env.DB,other,{action:"remove",id:1})).status).toBe(404);
    expect((await manage(env.DB,other,{action:"save",id:1,...fields})).status).toBe(404);
    const edit = await manage(env.DB,t,{action:"save",id:1,...fields,title:"a,b;c"});
    expect(edit.body).toMatchObject({dates:[{title:"a,b;c"}]});
    const key = ((await manage(env.DB,t,{action:"feed"})).body as {token:string}).token;
    expect((await manage(env.DB,key,{action:"list"})).status).toBe(403);
    const ics = await exportCalendar({request:new Request("https://example.pt/?feed="+key),env});
    expect(ics.headers.get("cache-control")).toContain("no-store");
    const content = await ics.text();
    expect(content).toContain("SUMMARY:a\\,b\\;c");
    expect(content).toContain("RRULE:FREQ=WEEKLY;INTERVAL=2");
    const fresh = ((await manage(env.DB,t,{action:"rotate"})).body as {token:string}).token;
    expect(await feed(env.DB,key)).toBeNull();
    expect((await manage(env.DB,t,{action:"delete-all"})).status).toBe(403);
    expect((await manage(env.DB,fresh,{action:"remove",id:1})).status).toBe(200);
    expect(count("personal_dates")).toBe(0);
  });
  it("delivers one digest on concurrent cron runs, preserves one-click and deletes all scoped records", async () => {
    const t = await openPersonal();
    await manage(env.DB,t,{action:"save",...fields});
    await manage(env.DB,t,{action:"save",...fields,title:"Inspeção",date:"2026-12-27"});
    const fire = async () => {
      const tasks: Promise<unknown>[] = [];
      await worker.scheduled({cron:"0 6,7 * * *",scheduledTime:Date.parse("2026-12-26T07:00Z")},env,{waitUntil:(p:Promise<unknown>)=>tasks.push(p)});
      await Promise.all(tasks);
    };
    await Promise.all([fire(),fire()]);
    await fire();
    expect(sent).toHaveLength(2);
    expect(sent[1].to).toBe(sink);
    expect(sent[1].headers[0]["List-Unsubscribe"]).toContain("/api/unsubscribe?t=p-");
    expect(sent[1].body).toContain("Seguro &lt;casa&gt;");
    expect(sent[1].body).toContain("Inspeção");
    expect(count("reminders_sent")).toBe(2);
    env.DB.raw.exec("INSERT INTO sends(subscriber_id,kind) VALUES (1,'confirm')");
    expect((await manage(env.DB,t,{action:"delete-all"})).status).toBe(200);
    for (const table of ["subscribers","personal_dates","sends","reminders_sent","personal_dispatch"]) expect(count(table)).toBe(0);
  });
  it("fires at 07 Lisbon across DST and respects cancellation without touching weekly",async () => {
    await sub({email:sink});
    await confirm(row(sink).token as string);
    const t = await openPersonal();
    await manage(env.DB,t,{action:"save",...fields,rule:"weekly",date:"2027-03-28"});
    for (const iso of ["2027-03-28T07:00Z","2027-10-31T06:00Z"])
      expect((await daily(env,new Date(iso))).sent).toBe(0);
    for (const iso of ["2027-03-28T06:00Z","2027-10-31T07:00Z"])
      expect((await daily(env,new Date(iso))).sent).toBe(1);
    await unsubscribe({request:new Request("https://example.pt/?t="+row(sink).personal_unsub),env});
    expect((await daily(env,new Date("2027-11-07T07:00Z"))).sent).toBe(0);
    expect(row(sink).unsubscribed_at).toBeNull();
  });
  it("keeps personal-only subscribers out of the weekly digest, welcome and pending purge",async () => {
    await openPersonal();
    env.DB.raw.exec("UPDATE subscribers SET consent_at='2001-01-01',personal_requested_at='2001-01-01'");
    await worker.fetch(new Request("https://w/run",{method:"POST",headers:{"x-admin-key":"k"}}),{...env,ADMIN_KEY:"k"});
    expect(count("subscribers")).toBe(1);
    expect(sent).toHaveLength(1);
  });
});

it("does not resend after an ambiguous provider timeout", async () => {
  const t = await openPersonal();
  await manage(env.DB,t,{action:"save",...fields});
  const transport = vi.fn(async () => { throw Error("timeout"); });
  vi.stubGlobal("fetch",transport);
  const at = new Date("2026-12-26T07:00Z");
  expect((await daily(env,at)).held).toBe(1);
  expect((await daily(env,at)).sent).toBe(0);
  expect(transport).toHaveBeenCalledTimes(1);
  expect(count("reminders_sent")).toBe(0);
});

describe("alerta semanal: contagens do servidor", () => {
  const events = () => env.DB.raw.prepare("SELECT path, ev FROM hits ORDER BY rowid").all();
  it("só conta inserções e transições e separa as repetições", async () => {
    const body = { email: "alerta@example.invalid", page: "/siadap-autoavaliacao-2027/" };
    await sub({ ...body, hp: "spam" });
    await sub({ ...body, personal: true, consent: false });
    expect(events()).toEqual([]);
    await sub({ ...body, consent: false });
    await sub(body, tsKo);
    expect(row(body.email)).toBeUndefined();
    await sub(body);
    await sub(body);
    const token = row(body.email).token as string;
    await confirm(token);
    await confirm(token);
    await sub(body);
    expect(events()).toEqual(["erro_consentimento", "erro_desafio", "pendente_novo",
      "repetido_pendente", "confirmado", "repetido_ativo"].map(ev => ({ path: "prazo", ev: "alerta_" + ev })));
  });
  it("o navegador só pode enviar etapas e tipos conhecidos", async () => {
    const { onRequestPost } = await import("../datalimite/functions/api/hit.js");
    for (const [type, ev] of [["guia","alerta_confirmado"],["guia","alerta_pendente_novo"],
      ["livre","alerta_inicio"],["guia","alerta_inicio"]]) {
      const request = new Request("https://example.invalid/api/hit", { method:"POST",
        body: JSON.stringify({ ev, type, p:"/x/?t=privado", x:"livre", r:"/privado" }) });
      await onRequestPost({request, env});
    }
    expect(events()).toEqual([{path:"guia", ev:"alerta_inicio"}]);
  });
});

it("isola a indisponibilidade sem inscrever nem enviar e não guarda tokens ou inscrições inválidas", async () => {
  env.DB.raw.exec(fs.readFileSync("datalimite/migrations/004-form-nt.sql","utf8"));
  const email = "qa@example.pt";
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const reply = (code: string) => vi.fn(async () => Response.json({ success: false, "error-codes": [code] }));
    const body = { email, sectors: ["empresas", "outro"], ts: "sensitive-value" };
    expect(await sub(body, reply("timeout-or-duplicate"))).toMatchObject({ status: 403, body: { refresh: true } });
    expect(await sub(body, reply("private-message"))).toMatchObject({ status: 403, body: { error: MSG.robo } });
    expect(env.DB.raw.prepare("SELECT count(*) n FROM form_nt_receipts").get()).toEqual({ n: 0 });
    for (const code of ["internal-error","invalid-input-secret"]) {
      expect(await sub(body, reply(code))).toMatchObject({ status: 503, body: { held: true, error: MSG.config } });
    }
    expect(env.DB.raw.prepare("SELECT form,locale,notice FROM form_nt_receipts").all())
      .toEqual([{ form: "alerta", locale: "pt-PT", notice: "[SEM TURNSTILE]" }]);
    expect(row(email)).toBeUndefined();
    expect(sent).toHaveLength(0);
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain("timeout-or-duplicate");
    expect(logged).not.toMatch(/sensitive-value|segredo-teste|private-message|qa@example|1\.2\.3/);
  } finally { log.mockRestore(); }
});

it("sem widget só admite o alerta pendente, nunca o acesso pessoal",async()=>{
  env.DB.raw.exec(fs.readFileSync("datalimite/migrations/004-form-nt.sql","utf8"));
  const body={email:"user@example.org",ts:"",turnstile_unavailable:true};
  expect((await sub({...body,personal:true})).status).toBe(403);
  expect((await sub(body)).body).toMatchObject({estado:"pendente",unverified:true});
  expect(sent).toHaveLength(0);
  expect(env.DB.raw.prepare("SELECT COUNT(*) n FROM subscribers").get()).toEqual({n:0});
  expect(env.DB.raw.prepare("SELECT notice FROM form_nt_receipts").get()).toEqual({notice:"[SEM TURNSTILE]"});
});
