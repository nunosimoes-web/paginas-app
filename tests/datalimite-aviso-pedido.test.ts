// datalimite.pt T05 (job 1986): cada pedido real de pacote avisa uma pessoa no mesmo dia (aviso interno, nunca à empresa).
// Prova: destino (real vs teste), conteúdo mínimo, falha do aviso não estraga o pedido, duplicados e recusados não avisam,
// canal Listmonk já existente (sem segredo novo) e preços das páginas intactos.
import fs from "node:fs";
import { describe, it, expect, vi, afterEach } from "vitest";
// @ts-expect-error o @types/node 20 do projeto ainda não tem tipos para node:sqlite
import { DatabaseSync } from "node:sqlite";
import { handlePedido } from "../datalimite/lib/pedidos.js";
import { PACOTES_T05 } from "../datalimite/lib/pacotes-t05.js";
import { AVISO_DESTINO_REAL, AVISO_DESTINO_TESTE, AVISO_TIMEOUT_MS, avisarPedido, comporAviso, destinoAviso } from "../datalimite/lib/aviso-pedido.js";

const mig = (n: string) => fs.readFileSync(`datalimite/migrations/${n}`, "utf8");
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  db.exec(mig("002-pedidos.sql"));
  db.exec(mig("003-pedidos-pacotes.sql"));
  db.exec(mig("004-pedidos-pacote.sql"));
  return {
    raw: db,
    prepare(sql: string) {
      let args: unknown[] = [];
      const st = {
        bind(...a: unknown[]) { args = a; return st; },
        async run() { const r = db.prepare(sql).run(...(args as never[])); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
      };
      return st;
    },
  };
}
const turnstileOk = (async () => ({ json: async () => ({ success: true, action: "pedido" }) })) as unknown as typeof fetch;
const turnstileNao = (async () => ({ json: async () => ({ success: false, "error-codes": ["invalid-input-response"] }) })) as unknown as typeof fetch;
const env = (DB: unknown, extra: Record<string, string> = {}) => ({ DB, TURNSTILE_SECRET: "x", ...extra });
const base = {
  kind: "servico_t05", teste: "T05", pacote: "A", preco: PACOTES_T05.A.preco, nome: "Ana Silva", empresa: "Oficina Silva, Lda",
  email: "geral@oficinasilva.pt", msg: "Temos 2 estabelecimentos.", consent: true, ts: "tok", page: "/mirr-preparado/",
};
// Regra de 22/12 (DIRECAO): nenhum aviso de teste pode chegar a um endereço que chegue ao Nuno. Verifica-se por padrão, sem listar endereços.
const CHEGA_AO_NUNO = /nuno|nsimoes/i;

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe("destino do aviso", () => {
  it("pedido real vai para a caixa do T03; teste vai SÓ para leadshortcut+teste@gmail.com", () => {
    expect(destinoAviso(false)).toBe("projetos@paginasemetaforas.pt");
    expect(destinoAviso(true)).toBe("leadshortcut+teste@gmail.com");
    expect(AVISO_DESTINO_REAL).not.toBe(AVISO_DESTINO_TESTE);
    expect(destinoAviso(true)).not.toMatch(CHEGA_AO_NUNO);
    expect(destinoAviso(false)).not.toMatch(CHEGA_AO_NUNO);
  });
  it("pedido real: um envio, para projetos@; pedido de teste: um envio, só para o endereço de teste", async () => {
    const enviados: string[] = [];
    const sendImpl = async (_e: unknown, m: { to: string }) => { enviados.push(m.to); return { ok: true, status: 200 }; };
    const DB = fakeD1();
    await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    await handlePedido({ body: { ...base, email: "leadshortcut+teste@gmail.com", pacote: "B", preco: PACOTES_T05.B.preco }, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    expect(enviados).toEqual(["projetos@paginasemetaforas.pt", "leadshortcut+teste@gmail.com"]);
  });
  it("qualquer endereço +teste@ (mesmo de outro domínio ou com nome do Nuno) avisa só o endereço de teste", async () => {
    const enviados: string[] = [];
    const sendImpl = async (_e: unknown, m: { to: string }) => { enviados.push(m.to); return { ok: true }; };
    const DB = fakeD1();
    await handlePedido({ body: { ...base, email: "nuno+teste@getdatalimite.com" }, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    expect(enviados).toEqual(["leadshortcut+teste@gmail.com"]);
    expect(enviados.join()).not.toMatch(CHEGA_AO_NUNO);
  });
});

describe("conteúdo do aviso", () => {
  it("assunto, pacote, preço mostrado, hora de Lisboa, id da linha e só o que a pessoa escreveu", async () => {
    const mensagens: { to: string; subject: string; text: string; html: string }[] = [];
    const sendImpl = async (_e: unknown, m: never) => { mensagens.push(m); return { ok: true }; };
    const DB = fakeD1();
    await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl, now: new Date("2026-12-28T18:05:00Z") });
    const id = DB.raw.prepare("SELECT id FROM pedidos").get().id;
    const m = mensagens[0];
    expect(m.subject).toBe("[T05] Pedido de pacote A — Oficina Silva, Lda");
    expect(m.text).toContain("Pacote: A");
    expect(m.text).toContain("Preço mostrado: 190 € + IVA por estabelecimento");
    expect(m.text).toContain("Recebido: 28/12/2026 18:05 (Lisboa)");
    expect(m.text).toContain(`Id do pedido: ${id} (D1 datalimite, tabela pedidos, kind servico_t05)`);
    for (const v of ["Oficina Silva, Lda", "Ana Silva", "geral@oficinasilva.pt", "Temos 2 estabelecimentos."]) expect(m.text).toContain(v);
    expect(m.text).not.toMatch(/\bip\b|cf-connecting|utm_|user-agent/i);
    expect(m.html).toContain("<strong>Pacote:</strong> A");
  });
  it("hora de verão em Lisboa e escape de HTML no corpo", () => {
    const m = comporAviso({ pacote: "B", preco: PACOTES_T05.B.preco, nome: "<b>x</b>", empresa: "A & B\nLda", email: "a@b.pt", msg: "", id: 7, isTest: true }, new Date("2027-07-01T11:00:00Z"));
    expect(m.text).toContain("Recebido: 01/07/2027 12:00 (Lisboa)");
    expect(m.subject).toBe("[T05] Pedido de pacote B — A & B Lda · TESTE");
    expect(m.html).toContain("&lt;b&gt;x&lt;/b&gt;");
    expect(m.html).not.toContain("<b>x</b>");
  });
});

describe("um aviso que falha nunca estraga o pedido", () => {
  const casos: [string, (e: unknown, m: unknown) => Promise<unknown>][] = [
    ["o envio lança uma exceção", async () => { throw new Error("listmonk em baixo"); }],
    ["o Listmonk responde 500", async () => ({ ok: false, status: 500, body: "erro" })],
    ["o envio está desligado (SEND_ENABLED≠1)", async () => ({ ok: false, skipped: true })],
  ];
  for (const [nome, sendImpl] of casos) {
    it(`${nome}: resposta 200 «recebido» e a linha fica no D1`, async () => {
      const erros = vi.spyOn(console, "error").mockImplementation(() => {});
      const DB = fakeD1();
      const r = await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl: sendImpl as never });
      expect(r).toEqual({ status: 200, body: { ok: true, estado: "recebido" } });
      expect(DB.raw.prepare("SELECT COUNT(*) n, is_test FROM pedidos").get()).toEqual({ n: 1, is_test: 0 });
      expect(erros).toHaveBeenCalled();
      expect(String(erros.mock.calls[0][0])).toContain('"evento":"aviso_pedido_t05"');
      expect(String(erros.mock.calls[0][0])).not.toContain("oficinasilva"); // o log não leva dados pessoais
    });
  }
  it("o envio fica pendurado: depois do limite de tempo o pedido responde na mesma", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const DB = fakeD1();
    const pendente = handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl: (() => new Promise(() => {})) as never });
    await vi.advanceTimersByTimeAsync(AVISO_TIMEOUT_MS + 100);
    expect(await pendente).toEqual({ status: 200, body: { ok: true, estado: "recebido" } });
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 1 });
  });
  it("com waitUntil a resposta não espera pelo aviso", async () => {
    const DB = fakeD1();
    const pend: Promise<unknown>[] = [];
    let saiu = false;
    const sendImpl = async () => { await new Promise((r) => setTimeout(r, 30)); saiu = true; return { ok: true }; };
    const r = await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl, waitUntil: (p: Promise<unknown>) => { pend.push(p); } });
    expect(r.status).toBe(200);
    expect(saiu).toBe(false);
    await Promise.all(pend);
    expect(saiu).toBe(true);
  });
  it("avisarPedido devolve ok:false em vez de lançar", async () => {
    const log = { error() {}, log() {} };
    const r = await avisarPedido({ env: {}, pedido: { pacote: "A", preco: "x", empresa: "E", nome: "N", email: "e@e.pt", isTest: false }, sendImpl: (async () => { throw new Error("x"); }) as never, log: log as never });
    expect(r).toEqual({ ok: false, to: "projetos@paginasemetaforas.pt" });
  });
});

describe("só avisa pedidos novos e aceites", () => {
  it("A depois B guarda duas linhas e envia um aviso interno por pacote", async () => {
    const DB = fakeD1();
    const sendImpl = vi.fn(async (_m: unknown, mail: { to: string; subject: string }) => ({ ok: !!mail }));
    const pedido = (body: Omit<typeof base, "preco"> & { preco: string }) => handlePedido({ body, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    expect((await pedido(base)).body.estado).toBe("recebido");
    const b = { ...base, email: base.email.toUpperCase(), pacote: "B", preco: PACOTES_T05.B.preco, page: "/prazos-ambientais-do-ano/" };
    expect((await pedido(b)).body.estado).toBe("recebido");
    expect((await pedido(b)).body.estado).toBe("ja-recebido");
    expect(DB.raw.prepare("SELECT pacote, preco_mostrado FROM pedidos ORDER BY id").all()).toEqual([
      { pacote: "A", preco_mostrado: PACOTES_T05.A.preco },
      { pacote: "B", preco_mostrado: PACOTES_T05.B.preco },
    ]);
    expect(sendImpl.mock.calls.map(([, mail]) => [mail.to, mail.subject])).toEqual(
      ["A", "B"].map(p => [AVISO_DESTINO_REAL, expect.stringContaining("Pedido de pacote " + p)]),
    );
  });
  it("A depois A guarda uma linha e avisa uma só vez (ja-recebido não avisa)", async () => {
    const n = { v: 0 };
    const sendImpl = async () => { n.v++; return { ok: true }; };
    const DB = fakeD1();
    await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    const r2 = await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    expect(r2.body).toEqual({ ok: true, estado: "ja-recebido" });
    expect(n.v).toBe(1);
    expect(DB.raw.prepare("SELECT COUNT(*) n FROM pedidos").get()).toEqual({ n: 1 });
  });
  it("Turnstile falhado, preço errado, honeypot e kind de T06/T11 não avisam ninguém", async () => {
    const n = { v: 0 };
    const sendImpl = async () => { n.v++; return { ok: true }; };
    const DB = fakeD1();
    await handlePedido({ body: base, env: env(DB), fetchImpl: turnstileNao, sendImpl });
    await handlePedido({ body: { ...base, preco: "1 €" }, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    await handlePedido({ body: { ...base, hp: "robo" }, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    await handlePedido({ body: { ...base, kind: "ajuda_paga_pu" }, env: env(DB), fetchImpl: turnstileOk, sendImpl });
    expect(n.v).toBe(0);
  });
});

describe("canal já existente, sem segredo novo", () => {
  it("usa o Listmonk /api/tx com as variáveis que o Pages já tem e escreve só ao destino do aviso", async () => {
    const chamadas: { url: string; body: Record<string, unknown> }[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((async (url: string, init: { body: string }) => {
      chamadas.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response("{}", { status: 200 });
    }) as never);
    const DB = fakeD1();
    const e = env(DB, { SEND_ENABLED: "1", LM_URL: "https://lm.example", LM_USER: "u", LM_TOKEN: "t", LM_TEMPLATE_ID: "96", MAIL_FROM: "datalimite.pt <alertas@datalimite.pt>" });
    const r = await handlePedido({ body: base, env: e, fetchImpl: turnstileOk });
    expect(r.status).toBe(200);
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0].url).toBe("https://lm.example/api/tx");
    expect(chamadas[0].body.subscriber_emails).toEqual(["projetos@paginasemetaforas.pt"]);
    expect(chamadas[0].body.subject).toBe("[T05] Pedido de pacote A — Oficina Silva, Lda");
    expect(chamadas[0].body.subscriber_emails).not.toContain("geral@oficinasilva.pt"); // a empresa nunca é destinatária
  });
  it("o código novo não usa fornecedores nem variáveis novas (Brevo, Resend, Mailgun, send_email, segredos)", () => {
    const src = fs.readFileSync("datalimite/lib/aviso-pedido.js", "utf8");
    expect(src).not.toMatch(/brevo|resend|mailgun|sendgrid|send_email|env\.[A-Z_]+/i);
  });
});

describe("preços das páginas não mudaram", () => {
  it("os dois preços aprovados continuam iguais", () => {
    expect(PACOTES_T05.A.preco).toBe("190 € + IVA por estabelecimento");
    expect(PACOTES_T05.B.preco).toBe("290 €/ano + IVA por estabelecimento");
  });
});
