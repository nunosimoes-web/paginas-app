// Contagens agregadas do funil em /api/metrics: sem dados pessoais, founders fora.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isolatedPostgres } from "./helpers/isolated-postgres";

const state = vi.hoisted(() => ({ prisma: null as unknown, session: null as unknown }));
vi.mock("@/lib/prisma", () => ({ get prisma() { return state.prisma; } }));
vi.mock("next-auth/next", () => ({ getServerSession: async () => state.session }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
const { funnelCounts } = await import("../src/lib/funnel-counts");
const metrics = await import("../src/app/api/metrics/route");
const subscribe = await import("../src/app/api/track/subscribe/route");

let database: Awaited<ReturnType<typeof isolatedPostgres>>;
const NEW = "2026-12-09T10:00:00Z";
const OLD = "2026-05-01T10:00:00Z";

async function user(id: string, o: { role?: string; src?: string | null; at?: string; onboarded?: boolean } = {}) {
  await database.db.query(
    `INSERT INTO "User" (id,email,"passwordHash",role,"planSource","createdAt","onboardedAt") VALUES ($1,$2,'x',$3,$4,$5,$6)`,
    [id, `${id}@example.invalid`, o.role ?? "INDIVIDUAL", o.src ?? null, o.at ?? NEW, o.onboarded ? NEW : null],
  );
}
async function link(id: string, therapistId: string, clientId: string | null, status: string, seeded: object | null) {
  await database.db.query(
    `INSERT INTO "ClientLink" (id,"therapistId","clientId","inviteCode",status,"seededThemes") VALUES ($1,$2,$3,$4,$5,$6)`,
    [id, therapistId, clientId, `C-${id}`, status, seeded ? JSON.stringify(seeded) : null],
  );
}

beforeAll(async () => { database = await isolatedPostgres(); state.prisma = database.prisma; });
afterAll(async () => { await database?.close(); });
beforeEach(async () => {
  state.session = null;
  await database.prisma.$executeRawUnsafe('TRUNCATE "User", "MetricCounter" CASCADE');
});

describe("funnelCounts", () => {
  it("base vazia: tudo a zero", async () => {
    expect(await funnelCounts(database.prisma)).toEqual({
      onboardingsCompleted: 0, therapistAccounts: 0, invitesGenerated: 0,
      invitesAccepted: 0, clientsWithSeededThemes: 0, subscribeClicks: 0,
    });
  });

  it("onboardings concluídos: só contas novas com onboardedAt", async () => {
    await user("a", { onboarded: true });
    await user("b");
    await user("f1", { src: "founder", onboarded: true });
    await user("f2", { at: OLD, onboarded: true });
    expect((await funnelCounts(database.prisma)).onboardingsCompleted).toBe(1);
  });

  it("contas de terapeuta: só novas", async () => {
    await user("t1", { role: "THERAPIST" });
    await user("t2", { role: "THERAPIST" });
    await user("tf", { role: "THERAPIST", src: "founder" });
    await user("to", { role: "THERAPIST", at: OLD });
    await user("i1");
    expect((await funnelCounts(database.prisma)).therapistAccounts).toBe(2);
  });

  it("convites gerados e aceites; founders fora dos dois lados", async () => {
    await user("t1", { role: "THERAPIST" });
    await user("tf", { role: "THERAPIST", src: "founder" });
    await user("c1"); await user("c2"); await user("cf", { src: "founder" });
    await link("l1", "t1", null, "pending", null);
    await link("l2", "t1", "c1", "active", null);
    await link("l3", "t1", "c2", "pending", null);
    await link("l4", "t1", "cf", "active", null); // cliente amigo: fora de ambas as contagens
    await link("l5", "tf", "c1", "active", { ansiedade: "2026-12-09" }); // terapeuta amigo: fora de tudo
    const c = await funnelCounts(database.prisma);
    expect(c.invitesGenerated).toBe(3);
    expect(c.invitesAccepted).toBe(1);
  });

  it("clientes com temas semeados: distintos, só ligações aceites e novas", async () => {
    await user("t1", { role: "THERAPIST" });
    await user("tf", { role: "THERAPIST", src: "founder" });
    await user("c1"); await user("c2"); await user("cf", { src: "founder" });
    await link("l1", "t1", "c1", "active", { ansiedade: "2026-12-09" });
    await link("l2", "t1", "c2", "active", {});
    await link("l3", "t1", "cf", "active", { limites: "2026-12-09" });
    await link("l4", "tf", "c2", "active", { limites: "2026-12-09" });
    expect((await funnelCounts(database.prisma)).clientsWithSeededThemes).toBe(1);
  });
});

describe("/api/track/subscribe", () => {
  const call = () => subscribe.POST(new Request("https://x.invalid"));
  it("anónimo: conta, 204, sem cookies definidos", async () => {
    const res = await call();
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toBeNull();
    await call();
    expect((await funnelCounts(database.prisma)).subscribeClicks).toBe(2);
    const rows = (await database.db.query(`SELECT * FROM "MetricCounter"`)).rows;
    expect(rows).toHaveLength(1); // uma linha por dia, sem identificadores
    expect(Object.keys(rows[0] as object).sort()).toEqual(["count", "day", "key"]);
  });
  it("conta nova com sessão conta; founder com sessão não conta", async () => {
    await user("n1"); await user("f1", { src: "founder" });
    state.session = { user: { id: "n1" } };
    await call();
    state.session = { user: { id: "f1" } };
    expect((await call()).status).toBe(204);
    expect((await funnelCounts(database.prisma)).subscribeClicks).toBe(1);
  });
});

describe("/api/metrics", () => {
  it("devolve as 6 contagens novas atrás da mesma autenticação", async () => {
    process.env.CRON_SECRET = "segredo-de-teste";
    const denied = await metrics.GET(new Request("https://x.invalid/api/metrics"));
    expect(denied.status).toBe(404);
    await user("t1", { role: "THERAPIST", onboarded: true });
    const res = await metrics.GET(new Request("https://x.invalid/api/metrics", { headers: { "x-cron-secret": "segredo-de-teste" } }));
    const body = await res.json();
    for (const k of ["onboardingsCompleted", "therapistAccounts", "invitesGenerated", "invitesAccepted", "clientsWithSeededThemes", "subscribeClicks"]) {
      expect(typeof body[k]).toBe("number");
    }
    expect(body.onboardingsCompleted).toBe(1);
    expect(body.therapistAccounts).toBe(1);
    expect(body.activation).toBeDefined();
    expect(body.totalUsers).toBe(1);
  });
});

it("isolates Plus offers and clicks from founders, QA, unknown and legacy accounts", async () => {
  for (const id of ["real","qa","friend","old","paid"]) {
    await user(id, {src: id === "friend" ? "founder" : null, at: id === "old" ? OLD : NEW});
    await database.prisma.user.update({where:{id},data:{email:id+"@mail.invalid",stripeSubscriptionId:id==="paid"?"sub_test":null}});
  }
  for (const id of [null,"real","qa","friend","old","paid","missing"]) {
    state.session = id ? { user: { id } } : null;
    for (const event of ["view","click","bogus"]) {
      const res = await subscribe.POST(new Request("https://x.invalid", {headers:{"X-Plus-Event":event}}));
      expect(res.status).toBe(204);
    }
  }
  const rows = await database.prisma.metricCounter.findMany();
  expect(Object.fromEntries(rows.map(r => [r.key,r.count]))).toEqual({
    plus_free_click:1, plus_free_view:1, plus_anon_click:1, plus_anon_view:1,
  });
  expect((await funnelCounts(database.prisma)).subscribeClicks).toBe(2);
});

it("validates the third reading server-side and exports only daily totals", async () => {
  const { createHmac } = await import("node:crypto");
  const { GET } = await import("../src/app/api/metrics/plus-invite/route");
  await database.db.exec(`INSERT INTO "ContentPiece" (id,"externalId",day,type,principle,"bodyI18n","moodFit")
    VALUES ('p','p',1,'REFLECTION','p','{}','{}')`);
  const send = async () => {
    for (const event of ["view", "click"]) {
      await subscribe.POST(new Request("https://x.invalid", { headers: {
        "X-Plus-Event": event, "X-Plus-Source": "third",
      } }));
    }
  };
  await send();
  for (const id of ["friend", "old", "new", "paid", "qa"]) {
    await user(id, { src: id === "friend" ? "founder" : null, at: id === "old" ? OLD : NEW });
    await database.prisma.user.update({ where: { id }, data: {
      email: id + "@mail.invalid", plan: id === "paid" ? "PLUS" : "FREE",
    } });
    state.session = { user: { id } };
    for (const offset of [2, 1, 0, 3]) {
      const date = new Date();
      date.setUTCHours(0, 0, 0, 0);
      date.setUTCDate(date.getUTCDate() - offset);
      await database.prisma.promptDelivery.create({ data: { userId: id, date, opened: true, pieceId: "p" } });
      await send();
    }
  }
  expect((await funnelCounts(database.prisma)).subscribeClicks).toBe(0);
  expect((await GET(new Request("https://x.invalid"))).status).toBe(404);
  vi.stubEnv("CRON_SECRET", "test");
  try {
    const key = createHmac("sha256", "test").update("mindwink-invite-sync-v1").digest("hex");
    const res = await GET(new Request("https://x.invalid", { headers: { "x-invite-key": key } }));
    const day = new Date().toISOString().slice(0, 10);
    expect((await res.json()).slice(0, 2)).toEqual([
      { day, event: "plus_third_view", total: 1 }, { day, event: "plus_third_click", total: 1 },
    ]);
  } finally { vi.unstubAllEnvs(); }
});

it("exports only four UTC totals, excluding both sides of protected links", async () => {
  const { snapshot } = await import("../ops/mindwink-invite/entry");
  // CI uses Node 24, while the app still targets Node 20 types.
  const { createRequire } = await import("node:module");
  const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
  await user("therapist", { role: "THERAPIST", onboarded: true });
  await user("friend", { src: "founder", onboarded: true });
  await user("legacy", { at: OLD });
  await user("client", { onboarded: true });
  await link("pending", "therapist", null, "pending", null);
  await link("used", "therapist", "client", "active", null);
  await link("protected", "therapist", "friend", "pending", null);
  await link("old", "therapist", "legacy", "active", null);
  const db = new DatabaseSync(":memory:");
  vi.stubEnv("CRON_SECRET", "test");
  try {
    const res = await metrics.GET(new Request("https://x.invalid/api/metrics", {
      headers: { "x-cron-secret": "test" },
    }));
    expect(res.status).toBe(200);
    const data = await res.json();
    const now = new Date("2026-12-15T00:30:00+01:00");
    const { sql, params } = snapshot(data, now);
    db.exec("CREATE TABLE daily_counts(day,project,event,total INTEGER,PRIMARY KEY(day,project,event))");
    const write = db.prepare(sql);
    write.run(...params);
    write.run(...params);
    expect(db.prepare("SELECT event,total FROM daily_counts WHERE day='2026-12-14' AND project='mindwink' ORDER BY event").all()).toEqual([
      { event: "entry_snapshot_invitesAccepted", total: 1 },
      { event: "entry_snapshot_invitesGenerated", total: 2 },
      { event: "entry_snapshot_onboardingsCompleted", total: 2 },
      { event: "entry_snapshot_therapistAccounts", total: 1 },
    ]);
    for (const invitesAccepted of [undefined, -1, 0.1, "client"]) {
      expect(() => snapshot({ ...data, invitesAccepted })).toThrow();
    }
  } finally { db.close(); vi.unstubAllEnvs(); }
});
