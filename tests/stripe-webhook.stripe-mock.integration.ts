import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { mockCredential } from "./fixtures/checkout-prices";

// PR #39 — ordem dos eventos do webhook, provada com:
// - o servidor oficial stripe-mock (fixado, sem conta nem chave): dá a forma
//   real dos objetos Subscription/Checkout Session/Event e responde à listagem
//   de subscrições feita pelo código depois de um cancelamento;
// - assinatura real (Stripe SDK generateTestHeaderString + constructEvent na
//   rota) com um segredo sintético;
// - PostgreSQL real em memória (PGlite) com todas as migrações e o Prisma da app.
// O stripe-mock não guarda estado: cada cenário define explicitamente status,
// created e customer sobre o objeto devolvido. Não se afirma nada sobre uma
// conta Stripe real.

const WEBHOOK_SECRET = "whsec_synthetic_mw39";
const CUSTOMER = "cus_fixture_mw39";
const m = vi.hoisted(() => ({ stripe: null as unknown as Stripe }));
vi.mock("@/lib/stripe", async original => ({
  ...await original<typeof import("@/lib/stripe")>(), getStripe: () => m.stripe, stripeConfigured: () => true,
}));

vi.mock("next-auth/next", () => ({ getServerSession: async () => ({ user: { id: "u1" } }) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));

let mock: ChildProcess;
let db: PGlite;
let server: PGLiteSocketServer;
let POST: (request: Request) => Promise<Response>;
const requests: Array<{ method: string; path: string }> = [];

beforeAll(async () => {
  if (!process.env.STRIPE_MOCK_BINARY) throw new Error("Use npm run test:stripe-mock; no external endpoint is accepted");
  mock = spawn(process.env.STRIPE_MOCK_BINARY, ["-http-addr", "127.0.0.1:0", "-https-addr", "127.0.0.1:0"], {
    env: { PATH: process.env.PATH, NODE_ENV: "test" }, stdio: ["ignore", "pipe", "pipe"],
  });
  const port = await new Promise<number>((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error("stripe-mock startup timed out")), 15000);
    mock.once("error", error => { clearTimeout(timer); reject(error); });
    mock.once("exit", code => { clearTimeout(timer); reject(new Error(`stripe-mock exited ${code}`)); });
    mock.stdout!.on("data", data => {
      output = (output + data.toString()).slice(-4000);
      const found = output.match(/Listening for HTTP at address: 127\.0\.0\.1:(\d+)/);
      if (found) { clearTimeout(timer); resolve(Number(found[1])); }
    });
    mock.stderr!.resume();
  });
  m.stripe = new Stripe(mockCredential, {
    host: "127.0.0.1", port, protocol: "http", apiVersion: "2024-06-20" as Stripe.LatestApiVersion,
    maxNetworkRetries: 0, timeout: 5000,
  });
  m.stripe.on("request", (r: { method: string; path: string }) => requests.push({ method: r.method, path: r.path }));

  // Migrações até à anterior, contas de teste (founder incluído), depois a nova:
  // prova que a migração não toca nos founders.
  db = await PGlite.create();
  const migrations = (await readdir("prisma/migrations")).filter(n => /^\d/.test(n)).sort();
  for (const name of migrations.slice(0, -1)) await db.exec(await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"));
  await db.exec(`INSERT INTO "User" ("id","email","passwordHash","plan","planSource","stripeCustomerId")
    VALUES ('founder1','founder@example.invalid','x','PLUS','founder','cus_founder_mw39')`);
  founderBefore = await founderRow();
  await db.exec(await readFile(`prisma/migrations/${migrations.at(-1)}/migration.sql`, "utf8"));
  server = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0, maxConnections: 10 });
  await server.start();
  vi.stubEnv("DATABASE_URL", `postgresql://postgres@${server.getServerConn()}/postgres`);
  ({ POST } = await import("@/app/api/stripe/webhook/route"));
}, 30000);

let founderBefore: Record<string, unknown>;
async function founderRow() {
  const { rows } = await db.query<Record<string, unknown>>(
    `SELECT count(*)::int AS count, md5(string_agg(u::text, E'\\n' ORDER BY u.id)) AS hash FROM "User" u WHERE "planSource"='founder'`);
  return { rows };
}

afterAll(async () => {
  const { prisma } = await import("@/lib/prisma");
  await prisma.$disconnect();
  if (server) await server.stop();
  if (db) await db.close();
  if (mock && mock.exitCode === null) { mock.kill("SIGTERM"); await once(mock, "exit"); }
});

beforeEach(async () => {
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", WEBHOOK_SECRET);
  requests.length = 0;
  await db.exec(`DELETE FROM "User" WHERE "id"='u1';
    INSERT INTO "User" ("id","email","passwordHash") VALUES ('u1','u1@example.invalid','x')`);
});
afterEach(async () => {
  // Só leituras no stripe-mock; nenhuma criação, alteração ou cancelamento.
  for (const r of requests) expect(r.method).toBe("GET");
  // Regra fixa: founders intactos em todos os cenários.
  expect(await founderRow()).toEqual(founderBefore);
  vi.restoreAllMocks();
});

async function userState() {
  const { rows } = await db.query<Record<string, unknown>>(
    `SELECT "plan","planSource","stripeCustomerId","stripeSubscriptionId","stripeSubscriptionStatus" FROM "User" WHERE "id"='u1'`);
  return rows[0];
}

// Objetos com a forma real devolvida pelo stripe-mock; os campos de estado são
// definidos pelo cenário porque o mock não guarda estado.
async function subscription(id: string, created: number, status: string, customer = CUSTOMER) {
  const fixture = await m.stripe.subscriptions.retrieve(id);
  expect(fixture.object).toBe("subscription");
  return { ...fixture, id, customer, created, status, metadata: { userId: "u1", plan: "plus_month" } };
}
async function checkoutSession(subscriptionId: string, created: number) {
  const fixture = await m.stripe.checkout.sessions.retrieve(`cs_test_${subscriptionId}`);
  expect(fixture.object).toBe("checkout.session");
  return { ...fixture, mode: "subscription", created, customer: CUSTOMER, subscription: subscriptionId,
    payment_status: "paid", amount_total: 499, metadata: { userId: "u1", plan: "plus_month" } };
}
let seq = 0;
async function deliver(type: string, created: number, object: object, eventId = `evt_mw39_${++seq}`) {
  const fixture = await m.stripe.events.retrieve(eventId);
  expect(fixture.object).toBe("event");
  const payload = JSON.stringify({ ...fixture, id: eventId, type, created, data: { object } });
  const header = m.stripe.webhooks.generateTestHeaderString({ payload, secret: WEBHOOK_SECRET });
  const response = await POST(new Request("http://127.0.0.1:3139/api/stripe/webhook", {
    method: "POST", headers: { "stripe-signature": header }, body: payload,
  }));
  return { status: response.status, eventId, payload: { type, created, object } };
}
async function redeliver(sent: { eventId: string; payload: { type: string; created: number; object: object } }) {
  return deliver(sent.payload.type, sent.payload.created, sent.payload.object, sent.eventId);
}

describe("stripe-mock + PostgreSQL: ordem dos eventos do webhook", () => {
  it("assinatura falsa é recusada antes de tocar na base", async () => {
    const response = await POST(new Request("http://127.0.0.1:3139/api/stripe/webhook", {
      method: "POST", headers: { "stripe-signature": "t=1,v1=bad" }, body: "{}",
    }));
    expect(response.status).toBe(400);
    expect(await userState()).toMatchObject({ plan: "FREE", stripeCustomerId: null });
  });

  it("cenário 1 — mesmo evento entregue 2x: estado igual", async () => {
    const created = await deliver("customer.subscription.created", 5002, await subscription("sub_mw39_a", 5000, "active"));
    expect(created.status).toBe(200);
    const afterOnce = await userState();
    expect(afterOnce).toMatchObject({ plan: "PLUS", stripeCustomerId: CUSTOMER, stripeSubscriptionId: "sub_mw39_a" });
    expect((await redeliver(created)).status).toBe(200);
    expect(await userState()).toEqual(afterOnce);
    const deleted = await deliver("customer.subscription.deleted", 6000, await subscription("sub_mw39_a", 5000, "canceled"));
    const afterDelete = await userState();
    expect(afterDelete).toMatchObject({ plan: "FREE", stripeSubscriptionStatus: "canceled" });
    expect((await redeliver(deleted)).status).toBe(200);
    expect(await userState()).toEqual(afterDelete);
  });

  it("cenário 2 — eventos fora de ordem: um 'active' atrasado não reativa a subscrição cancelada", async () => {
    // Chegam: deleted (7000), depois updated (6000), created (5001) e checkout (5002).
    expect((await deliver("customer.subscription.deleted", 7000, await subscription("sub_mw39_b", 5000, "canceled"))).status).toBe(200);
    expect((await deliver("customer.subscription.updated", 6000, await subscription("sub_mw39_b", 5000, "active"))).status).toBe(200);
    expect((await deliver("customer.subscription.created", 5001, await subscription("sub_mw39_b", 5000, "active"))).status).toBe(200);
    expect((await deliver("checkout.session.completed", 5002, await checkoutSession("sub_mw39_b", 4990))).status).toBe(200);
    expect(await userState()).toMatchObject({ plan: "FREE", stripeSubscriptionId: "sub_mw39_b", stripeSubscriptionStatus: "canceled" });
  });

  it("cenário 3 — falha a meio: 500, nada fica meio escrito, e a repetição recupera", async () => {
    // (a) A escrita na base falha: a transação desfaz tudo (nem o customer fica).
    await db.exec(`CREATE FUNCTION mw39_fail() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'injected'; END $$ LANGUAGE plpgsql;
      CREATE TRIGGER mw39_fail BEFORE UPDATE ON "User" FOR EACH ROW WHEN (NEW."id" = 'u1') EXECUTE FUNCTION mw39_fail();`);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const checkout = await deliver("checkout.session.completed", 5002, await checkoutSession("sub_mw39_c", 4990));
    expect(checkout.status).toBe(500);
    expect(await userState()).toMatchObject({ plan: "FREE", stripeCustomerId: null, stripeSubscriptionId: null });
    await db.exec(`DROP TRIGGER mw39_fail ON "User"; DROP FUNCTION mw39_fail();`);
    expect((await redeliver(checkout)).status).toBe(200);
    expect(await userState()).toMatchObject({ plan: "PLUS", stripeCustomerId: CUSTOMER, stripeSubscriptionId: "sub_mw39_c" });

    // (b) O cancelamento é gravado, mas a consulta seguinte à Stripe falha:
    // 500, a Stripe repete, e a repetição termina sem efeitos duplicados.
    const list = vi.spyOn(m.stripe.subscriptions, "list").mockImplementationOnce(() => { throw new Error("injected Stripe outage"); });
    const deleted = await deliver("customer.subscription.deleted", 6000, await subscription("sub_mw39_c", 5000, "canceled"));
    expect(deleted.status).toBe(500);
    list.mockRestore();
    expect((await redeliver(deleted)).status).toBe(200);
    expect(await userState()).toMatchObject({ plan: "FREE", stripeSubscriptionStatus: "canceled" });
    // A repetição consultou o stripe-mock real (GET /v1/subscriptions).
    expect(requests.some(r => r.path.startsWith("/v1/subscriptions?"))).toBe(true);
    consoleError.mockRestore();
  });

  it("cenário 4 — cancelamento antigo entregue depois de uma subscrição nova ativa", async () => {
    expect((await deliver("customer.subscription.created", 1001, await subscription("sub_mw39_old", 1000, "active"))).status).toBe(200);
    expect((await deliver("checkout.session.completed", 5002, await checkoutSession("sub_mw39_new", 4990))).status).toBe(200);
    expect((await deliver("customer.subscription.created", 5003, await subscription("sub_mw39_new", 5000, "active"))).status).toBe(200);
    expect(await userState()).toMatchObject({ plan: "PLUS", stripeSubscriptionId: "sub_mw39_new" });
    // O cancelamento da antiga chega agora (atrasado), e repetido.
    const old = await deliver("customer.subscription.deleted", 4000, await subscription("sub_mw39_old", 1000, "canceled"));
    expect(old.status).toBe(200);
    expect((await redeliver(old)).status).toBe(200);
    expect(await userState()).toMatchObject({ plan: "PLUS", stripeSubscriptionId: "sub_mw39_new", stripeSubscriptionStatus: "active" });
  });

  it("founder: eventos com o customer de um founder não lhe tocam", async () => {
    for (const [type, created, status] of [
      ["customer.subscription.created", 5002, "active"],
      ["customer.subscription.updated", 5500, "past_due"],
      ["customer.subscription.deleted", 6000, "canceled"],
    ] as const) {
      expect((await deliver(type, created, await subscription("sub_mw39_f", 5000, status, "cus_founder_mw39"))).status).toBe(200);
    }
  });
});


describe("one-off report fulfillment", () => {
  it.each([["paid", 900], ["no_payment_required", 0]])("%s creates one report, without a subscription", async (payment_status, amount_total) => {
    const fixture = await m.stripe.checkout.sessions.retrieve("cs_test_report0012");
    const session = { ...fixture, id: "cs_test_report0012", mode: "payment", customer: CUSTOMER,
      subscription: null, payment_intent: null, payment_status, amount_total,
      metadata: { userId: "u1", plan: "body_report" } };
    const sent = await deliver("checkout.session.completed", 5002, session);
    expect(sent.status).toBe(200);
    expect((await redeliver(sent)).status).toBe(200);
    const {rows} = await db.query(`SELECT sku, "amountCents" FROM "Purchase" WHERE "userId"='u1'`);
    expect(rows).toEqual([{sku: "body_report_30d", amountCents: amount_total}]);
    expect(await userState()).toMatchObject({plan: "FREE", stripeSubscriptionId: null});
    const founder = await deliver("checkout.session.completed", 5003, {...session, id: "cs_test_founder0012", metadata: {userId: "founder1", plan: "body_report"}});
    expect(founder.status).toBe(200);
    expect((await db.query(`SELECT id FROM "Purchase" WHERE "userId"='founder1'`)).rows).toEqual([]);
  });
});

it("dois checkouts concorrentes recuperam uma só vez e o webhook posterior é idempotente", async () => {
  const { POST: checkout } = await import("@/app/api/stripe/checkout/route");
  vi.stubEnv("STRIPE_PRICE_PLUS_MONTH", "price_month");
  vi.stubEnv("STRIPE_PRICE_PLUS_YEAR", "price_year");
  await db.query('UPDATE "User" SET "stripeCustomerId"=$1 WHERE "id"=$2', [CUSTOMER, "u1"]);
  const now = Math.floor(Date.now() / 1000);
  const sub = await subscription("sub_existing", now - 60, "active");
  vi.spyOn(m.stripe.subscriptions, "list").mockReturnValue({
    async *[Symbol.asyncIterator]() { yield sub; },
  } as unknown as ReturnType<typeof m.stripe.subscriptions.list>);
  const retrieve = vi.spyOn(m.stripe.subscriptions, "retrieve")
    .mockResolvedValue(sub as Stripe.Response<Stripe.Subscription>);
  const attempts = await Promise.all(["plus_year", "plus_month"].map(plan =>
    checkout(new Request("http://127.0.0.1/api/stripe/checkout", {
      method: "POST", body: JSON.stringify({plan}),
    }))));
  expect(attempts.map(r => r.status)).toEqual([409, 409]);
  const bodies = await Promise.all(attempts.map(r => r.json()));
  expect(bodies.filter(body => body.plusRecovered)).toHaveLength(1);
  expect(retrieve).toHaveBeenCalledTimes(1);
  const recovered = await userState();
  expect(recovered).toMatchObject({plan: "PLUS", planSource: "stripe", stripeSubscriptionId: sub.id});
  const sent = await deliver("customer.subscription.created", now - 30, sub);
  expect(sent.status).toBe(200);
  expect((await redeliver(sent)).status).toBe(200);
  expect(await userState()).toEqual(recovered);
  const updated = await deliver("customer.subscription.updated", now + 60, sub);
  expect(updated.status).toBe(200);
  expect((await redeliver(updated)).status).toBe(200);
  expect(await userState()).toEqual(recovered);
  expect((await db.query(`SELECT id FROM "Purchase" WHERE "userId"='u1'`)).rows).toEqual([]);
  expect(requests.some(r => r.path.startsWith("/v1/checkout"))).toBe(false);
});
