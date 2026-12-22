// «Terapeutas pioneiros»: 1 mês de Plus, sem cartão, a quem entra pelo convite de
// um terapeuta. Provas (G0): founders nunca tocados; nenhuma chamada à Stripe;
// o mês acaba e a conta volta a FREE; bandeira desligada = comportamento de hoje.
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@prisma/client";
import { isolatedPostgres } from "./helpers/isolated-postgres";
import { THERAPIST_CONSENT_VERSION } from "../src/legal/consents/therapist-link-v1";

const state = vi.hoisted(() => ({ user: null as User | null, prisma: null as unknown, stripe: vi.fn() }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/lib/prisma", () => ({ get prisma() { return state.prisma; } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// Qualquer contacto com a Stripe falha o teste.
vi.mock("@/lib/stripe", () => ({ getStripe: state.stripe, priceIdFor: state.stripe }));
const { connectWithCode } = await import("../src/app/[locale]/(app)/connect/actions");
const { hasPlusAccess, showPaywall } = await import("../src/lib/plan");
const pioneers = await import("../src/lib/pioneers");
const { GET: cronExpire } = await import("../src/app/api/cron/pioneers-expire/route");

let database: Awaited<ReturnType<typeof isolatedPostgres>>;
const CODE = "ABCD-EFGH";
const NEW = new Date("2026-12-09T10:00:00Z");
const OLD = new Date("2026-11-01T10:00:00Z"); // antes de EXISTING_ACCOUNTS_BEFORE
const DAY = 24 * 60 * 60 * 1000;
const accept = () => ({ code: CODE, consent: {
  accepted: true, linkId: "link1", therapistId: "ther1", locale: "pt-PT", textVersion: THERAPIST_CONSENT_VERSION,
} });
const row = (id: string) => database.prisma.user.findUniqueOrThrow({ where: { id } });
const as = async (id: string) => { state.user = await row(id); };
const mk = (id: string, data: Record<string, unknown> = {}) => database.prisma.user.create({ data: {
  id, email: `${id}@example.invalid`, passwordHash: "synthetic-unused", emailDaily: false,
  role: id.startsWith("ther") ? "THERAPIST" : "INDIVIDUAL", createdAt: NEW, onboardedAt: NEW, ...data,
} });

beforeAll(async () => { database = await isolatedPostgres(); state.prisma = database.prisma; });
afterAll(async () => { await database?.close(); });
beforeEach(async () => {
  await database.prisma.$executeRawUnsafe('TRUNCATE "User" CASCADE');
  state.stripe.mockReset();
  delete process.env.MW_PIONEERS_ENABLED;
  await mk("ther1");
  await database.prisma.clientLink.create({ data: { id: "link1", therapistId: "ther1", inviteCode: CODE } });
});
afterEach(() => { delete process.env.MW_PIONEERS_ENABLED; });

describe("bandeira desligada = comportamento de hoje", () => {
  it.each([undefined, "", "0", "true", "yes", "ON"])("MW_PIONEERS_ENABLED=%j: sem mês, resultado { ok: true }, conta intacta", async (value) => {
    if (value !== undefined) process.env.MW_PIONEERS_ENABLED = value;
    await mk("client1");
    const before = await row("client1");
    await as("client1");
    expect(await connectWithCode(accept())).toStrictEqual({ ok: true });
    expect(await row("client1")).toStrictEqual(before);
    expect(await database.prisma.clientLink.findUnique({ where: { id: "link1" } })).toMatchObject({ status: "active", clientId: "client1" });
    expect(state.stripe).not.toHaveBeenCalled();
  });
  it("só o valor exato 1 liga a oferta", () => {
    expect(pioneers.pioneersEnabled({})).toBe(false);
    expect(pioneers.pioneersEnabled({ MW_PIONEERS_ENABLED: "true" })).toBe(false);
    expect(pioneers.pioneersEnabled({ MW_PIONEERS_ENABLED: "1" })).toBe(true);
  });
  it("sem concessões, hasPlusAccess e showPaywall continuam como antes", () => {
    for (const planSource of [null, "stripe", "founder"]) for (const plan of ["FREE", "PLUS", "THERAPIST_PRO"] as const) {
      const base = { plan, planSource };
      expect(hasPlusAccess(base)).toBe(hasPlusAccess({ ...base, planRenewsAt: new Date(0) }));
    }
    expect(hasPlusAccess({ plan: "FREE", planSource: null })).toBe(false);
    expect(showPaywall({ plan: "FREE", planSource: null })).toBe(true);
  });
});

describe("bandeira ligada: o mês pioneiro", () => {
  beforeEach(() => { process.env.MW_PIONEERS_ENABLED = "1"; });

  it("dá 30 dias de Plus, sem cliente nem subscrição Stripe, e nenhuma chamada à Stripe", async () => {
    await mk("client1");
    await as("client1");
    const t0 = Date.now();
    const result = await connectWithCode(accept());
    expect(result).toMatchObject({ ok: true, pioneerUntil: expect.any(String) });
    const u = await row("client1");
    expect(u).toMatchObject({ plan: "PLUS", planSource: "pioneer", stripeCustomerId: null, stripeSubscriptionId: null });
    const ends = u.planRenewsAt!.getTime();
    expect(ends).toBeGreaterThanOrEqual(t0 + 30 * DAY);
    expect(ends).toBeLessThanOrEqual(Date.now() + 30 * DAY);
    expect((result as { pioneerUntil: string }).pioneerUntil).toBe(u.planRenewsAt!.toISOString());
    expect(hasPlusAccess(u)).toBe(true);
    expect(showPaywall(u)).toBe(false);
    expect(await database.prisma.purchase.count()).toBe(0);
    expect(state.stripe).not.toHaveBeenCalled();
  });

  it("o módulo pioneers não importa nem menciona a Stripe", () => {
    const src = readFileSync("src/lib/pioneers.ts", "utf8").split("\n").filter((l) => /^\s*import /.test(l)).join("\n");
    expect(src).not.toMatch(/stripe/i);
    expect(readFileSync("src/app/api/cron/pioneers-expire/route.ts", "utf8")).not.toMatch(/from "[^"]*stripe/i);
  });

  it("founder (planSource=founder) não recebe nada, nem vê nada, e nada nele muda", async () => {
    await mk("client1", { planSource: "founder" });
    const before = await row("client1");
    await as("client1");
    expect(await connectWithCode({ code: CODE })).toStrictEqual({ ok: true });
    expect(await row("client1")).toStrictEqual(before);
    expect(state.stripe).not.toHaveBeenCalled();
  });

  it("conta antiga (criada antes de 27/11, sem planSource) é tratada como amiga", async () => {
    await mk("client1", { createdAt: OLD });
    const before = await row("client1");
    await as("client1");
    expect(await connectWithCode({ code: CODE })).toStrictEqual({ ok: true });
    expect(await row("client1")).toStrictEqual(before);
  });

  it.each([{ planSource: "founder" }, { createdAt: OLD }])("convite de terapeuta amigo (%j) não dá o mês", async (fields) => {
    await database.prisma.user.update({ where: { id: "ther1" }, data: fields });
    await mk("client1");
    const before = await row("client1");
    await as("client1");
    expect(await connectWithCode(accept())).toStrictEqual({ ok: true });
    expect(await row("client1")).toStrictEqual(before);
  });

  it.each([
    ["já usou o mês", { planSource: "pioneer_ended" }],
    ["já paga (Stripe)", { plan: "PLUS", planSource: "stripe", stripeSubscriptionId: "sub_x" }],
    ["tem subscrição", { stripeSubscriptionId: "sub_y" }],
  ])("só uma vez e só a quem é FREE comum: %s", async (_n, fields) => {
    await mk("client1", fields);
    const before = await row("client1");
    await as("client1");
    expect(await connectWithCode(accept())).toStrictEqual({ ok: true });
    expect(await row("client1")).toStrictEqual(before);
  });

  it("segundo convite de outro terapeuta não renova nem repete o mês", async () => {
    await mk("client1");
    await mk("ther2");
    await database.prisma.clientLink.create({ data: { id: "link2", therapistId: "ther2", inviteCode: "WXYZ-2345" } });
    await as("client1");
    expect(await connectWithCode(accept())).toMatchObject({ pioneerUntil: expect.any(String) });
    const first = await row("client1");
    await as("client1");
    expect(await connectWithCode({ code: "WXYZ-2345", consent: { ...accept().consent, linkId: "link2", therapistId: "ther2" } }))
      .toStrictEqual({ ok: true });
    expect(await row("client1")).toStrictEqual(first);
  });

  it("código inválido ou do próprio não dá nada", async () => {
    await as("ther1");
    expect(await connectWithCode({ code: CODE, consent: accept().consent })).toEqual({ error: "self" });
    await mk("client1");
    await as("client1");
    expect(await connectWithCode({ code: "NOPE-NOPE", consent: accept().consent })).toEqual({ error: "invalid" });
    expect(await row("client1")).toMatchObject({ plan: "FREE", planSource: null, planRenewsAt: null });
  });
});

describe("o mês acaba e a conta volta ao grátis", () => {
  const granted = async (endsInMs: number) => {
    await mk("client1", { plan: "PLUS", planSource: "pioneer", planRenewsAt: new Date(Date.now() + endsInMs) });
    return row("client1");
  };

  it("a meio do mês tem Plus; passada a data, o acesso acaba mesmo antes da base de dados", async () => {
    const mid = await granted(10 * DAY);
    expect(hasPlusAccess(mid)).toBe(true);
    expect(pioneers.pioneerExpired(mid)).toBe(false);
    const day31 = new Date(mid.planRenewsAt!.getTime() + 1);
    expect(pioneers.pioneerExpired(mid, day31)).toBe(true);
    expect(hasPlusAccess({ ...mid, planRenewsAt: new Date(Date.now() - 1) })).toBe(false);
    expect(hasPlusAccess({ plan: "PLUS", planSource: "pioneer" })).toBe(false); // sem data de fim: falha fechado
  });

  it("expirePioneer devolve a conta a FREE, sem renovação, e marca o mês como usado", async () => {
    const late = await granted(-1000);
    const after = await pioneers.expirePioneer(database.prisma, late);
    expect(after).toMatchObject({ plan: "FREE", planSource: "pioneer_ended", planRenewsAt: null });
    expect(await row("client1")).toMatchObject({ plan: "FREE", planSource: "pioneer_ended", planRenewsAt: null, stripeCustomerId: null, stripeSubscriptionId: null });
    expect(hasPlusAccess(await row("client1"))).toBe(false);
    expect(showPaywall(await row("client1"))).toBe(true);
    // idempotente
    expect(await pioneers.expirePioneer(database.prisma, await row("client1"))).toMatchObject({ plan: "FREE" });
    expect(state.stripe).not.toHaveBeenCalled();
  });

  it("expirePioneer não toca num mês ainda a decorrer nem em contas Stripe/founder", async () => {
    const mid = await granted(5 * DAY);
    expect(await pioneers.expirePioneer(database.prisma, mid)).toBe(mid);
    expect(await row("client1")).toStrictEqual(mid);
    for (const [id, fields] of [["c2", { plan: "PLUS", planSource: "stripe", planRenewsAt: new Date(0) }], ["c3", { plan: "FREE", planSource: "founder" }]] as const) {
      await mk(id, fields);
      const b = await row(id);
      expect(await pioneers.expirePioneer(database.prisma, b)).toBe(b);
      expect(await row(id)).toStrictEqual(b);
    }
  });

  it("o varrimento expira só os meses acabados e o cron exige segredo", async () => {
    await granted(-1000);
    await mk("client2", { plan: "PLUS", planSource: "pioneer", planRenewsAt: new Date(Date.now() + 5 * DAY) });
    await mk("client3", { plan: "PLUS", planSource: "stripe", planRenewsAt: new Date(Date.now() - DAY) });
    await mk("client4", { plan: "FREE", planSource: "founder" });
    process.env.CRON_SECRET = "s3cret";
    expect((await cronExpire(new Request("http://x/api/cron/pioneers-expire"))).status).toBe(404);
    expect((await cronExpire(new Request("http://x/api/cron/pioneers-expire", { headers: { "x-cron-secret": "bad" } }))).status).toBe(404);
    const ok = await cronExpire(new Request("http://x/api/cron/pioneers-expire", { headers: { "x-cron-secret": "s3cret" } }));
    expect(await ok.json()).toEqual({ expired: 1 });
    expect(await row("client1")).toMatchObject({ plan: "FREE", planSource: "pioneer_ended" });
    expect(await row("client2")).toMatchObject({ plan: "PLUS", planSource: "pioneer" });
    expect(await row("client3")).toMatchObject({ plan: "PLUS", planSource: "stripe" });
    expect(await row("client4")).toMatchObject({ plan: "FREE", planSource: "founder" });
    expect(state.stripe).not.toHaveBeenCalled();
    delete process.env.CRON_SECRET;
  });

  it("a expiração corre mesmo com a bandeira desligada", async () => {
    delete process.env.MW_PIONEERS_ENABLED;
    const late = await granted(-1000);
    expect(await pioneers.expirePioneer(database.prisma, late)).toMatchObject({ plan: "FREE", planSource: "pioneer_ended" });
  });
});
