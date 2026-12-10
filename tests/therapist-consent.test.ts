import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@prisma/client";
import { isolatedPostgres } from "./helpers/isolated-postgres";
import { THERAPIST_CONSENT_PURPOSE, THERAPIST_CONSENT_VERSION } from "../src/legal/consents/therapist-link-v1";

const state = vi.hoisted(() => ({ user: null as User | null, prisma: null as unknown }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/lib/prisma", () => ({ get prisma() { return state.prisma; } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/stripe-cancellation", () => ({ cancelBeforeAccountDeletion: vi.fn() }));
const { connectWithCode, previewTherapistInvite } = await import("../src/app/[locale]/(app)/connect/actions");
const { unlinkTherapist, deleteAccount } = await import("../src/app/[locale]/(app)/settings/actions");

let database: Awaited<ReturnType<typeof isolatedPostgres>>;
const CODE = "ABCD-EFGH";
const NEW = new Date("2026-12-09T10:00:00Z");
const acceptance = (overrides = {}) => ({ code: CODE, consent: {
  accepted: true, linkId: "link1", therapistId: "ther1", locale: "pt-PT",
  textVersion: THERAPIST_CONSENT_VERSION, ...overrides,
} });

beforeAll(async () => {
  database = await isolatedPostgres();
  state.prisma = database.prisma;
});
afterAll(async () => { await database?.close(); });
beforeEach(async () => {
  const p = database.prisma;
  await p.$executeRawUnsafe('TRUNCATE "User" CASCADE');
  for (const id of ["client1", "other1", "ther1", "ther2"]) {
    await p.user.create({ data: {
      id, email: `${id}@example.invalid`, passwordHash: "synthetic-unused",
      displayName: id === "ther1" ? "Ana Terapeuta" : null,
      role: id.startsWith("ther") ? "THERAPIST" : "INDIVIDUAL",
      emailDaily: false, createdAt: NEW, onboardedAt: NEW,
    } });
  }
  await p.clientLink.create({ data: { id: "link1", therapistId: "ther1", inviteCode: CODE } });
  state.user = await p.user.findUniqueOrThrow({ where: { id: "client1" } });
});
async function untouched() {
  expect(await database.prisma.clientLink.findUnique({ where: { id: "link1" } })).toMatchObject({ status: "pending", clientId: null });
  expect(await database.prisma.therapistConsent.count()).toBe(0);
}

describe("C2 actions with real Prisma and isolated PostgreSQL", () => {
  it("preview reads the authenticated invite, without writes or unrelated user fields", async () => {
    expect(await previewTherapistInvite({ code: " abcd - efgh ", locale: "en" })).toEqual({ preview: {
      code: CODE, linkId: "link1", therapistId: "ther1", therapistName: "Ana Terapeuta",
      locale: "en", textVersion: THERAPIST_CONSENT_VERSION,
    } });
    await untouched();
    await database.prisma.user.update({ where: { id: "ther1" }, data: { displayName: null } });
    expect(await previewTherapistInvite({ code: CODE, locale: "pt-PT" })).toMatchObject({ preview: { therapistName: "ther1@example.invalid" } });
  });
  it("requires authentication for preview, acceptance and withdrawal", async () => {
    state.user = null;
    expect(await previewTherapistInvite({ code: CODE, locale: "en" })).toEqual({ error: "unauthorized" });
    expect(await connectWithCode(acceptance())).toEqual({ error: "unauthorized" });
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "unauthorized" });
    await untouched();
  });
  it.each([undefined, false, "true", 1, null])("rejects missing/non-boolean explicit consent: %s", async (accepted) => {
    expect(await connectWithCode(acceptance({ accepted }))).toEqual({ error: "consent_required" });
    expect(await connectWithCode({ code: CODE })).toEqual({ error: "consent_required" });
    await untouched();
  });
  it.each([
    { textVersion: "arbitrary" }, { textVersion: "therapist-link-old" },
    { locale: "fr" }, { locale: undefined }, { userId: "other1" },
  ])("rejects unsupported version/locale and injected identity: %j", async (fields) => {
    expect(await connectWithCode(acceptance(fields))).toEqual({ error: "consent_required" });
    await untouched();
  });
  it("cannot impersonate a founder or another client with extra request fields", async () => {
    expect(await connectWithCode({ ...acceptance(), planSource: "founder", userId: "other1" })).toEqual({ error: "consent_required" });
    expect(await connectWithCode({ code: CODE, planSource: "founder" })).toEqual({ error: "consent_required" });
    await untouched();
  });
  it.each(["pt-PT", "en"])("stores one minimal proof in %s, with server timestamp/version", async (locale) => {
    const before = Date.now();
    expect(await connectWithCode(acceptance({ locale }))).toEqual({ ok: true });
    const proof = await database.prisma.therapistConsent.findUniqueOrThrow({ where: { linkId: "link1" } });
    expect(proof).toMatchObject({ userId: "client1", linkId: "link1", therapistId: "ther1", purpose: THERAPIST_CONSENT_PURPOSE,
      locale, textVersion: THERAPIST_CONSENT_VERSION, withdrawnAt: null });
    expect(proof.givenAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(proof.givenAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect(await database.prisma.clientLink.findUnique({ where: { id: "link1" } })).toMatchObject({ status: "active", clientId: "client1" });
    expect(await connectWithCode(acceptance({ locale }))).toEqual({ ok: true });
    expect(await database.prisma.therapistConsent.findMany()).toEqual([proof]);
  });
  it("serializes repeated submissions into one link/proof", async () => {
    expect(await Promise.all([connectWithCode(acceptance()), connectWithCode(acceptance())])).toEqual([{ ok: true }, { ok: true }]);
    expect(await database.prisma.therapistConsent.count()).toBe(1);
    expect(await database.prisma.clientLink.count({ where: { status: "active" } })).toBe(1);
  });
  it("rejects invalid codes and manipulated therapist/link identities", async () => {
    for (const input of [{ ...acceptance(), code: "WRNG-CODE" }, acceptance({ therapistId: "ther2" }), acceptance({ linkId: "other" })]) {
      expect(await connectWithCode(input)).toEqual({ error: "invalid" });
    }
    await untouched();
  });
  it("refuses an invite already claimed by another person", async () => {
    await connectWithCode(acceptance());
    state.user = await database.prisma.user.findUniqueOrThrow({ where: { id: "other1" } });
    expect(await previewTherapistInvite({ code: CODE, locale: "en" })).toEqual({ error: "invalid" });
    expect(await connectWithCode(acceptance())).toEqual({ error: "invalid" });
    expect(await database.prisma.therapistConsent.count()).toBe(1);
  });
  it("refuses self-connection and a second invite to the same therapist", async () => {
    const client = state.user;
    state.user = await database.prisma.user.findUniqueOrThrow({ where: { id: "ther1" } });
    expect(await connectWithCode(acceptance())).toEqual({ error: "self" });
    state.user = client;
    await connectWithCode(acceptance());
    await database.prisma.clientLink.create({ data: { id: "link2", inviteCode: "JKLM-NPQR", therapistId: "ther1" } });
    expect(await connectWithCode({ ...acceptance({ linkId: "link2" }), code: "JKLM-NPQR" })).toEqual({ error: "already_linked" });
    expect(await database.prisma.therapistConsent.count()).toBe(1);
  });
  it("does not manufacture consent for a legacy active link", async () => {
    await database.prisma.clientLink.update({ where: { id: "link1" }, data: { status: "active", clientId: "client1" } });
    expect(await connectWithCode(acceptance())).toEqual({ error: "invalid" });
    expect(await database.prisma.therapistConsent.count()).toBe(0);
  });
  it("rolls back activation if storing proof fails", async () => {
    await database.db.exec(`CREATE FUNCTION fail_consent() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'synthetic proof failure'; END $$;
      CREATE TRIGGER fail_consent BEFORE INSERT ON "TherapistConsent" FOR EACH ROW EXECUTE FUNCTION fail_consent();`);
    try {
      await expect(connectWithCode(acceptance())).rejects.toThrow();
      await untouched();
    } finally { await database.db.exec('DROP TRIGGER fail_consent ON "TherapistConsent"; DROP FUNCTION fail_consent();'); }
  });
  it("withdrawal is owner-only, atomic, retains proof and preserves journal/mood/account", async () => {
    const p = database.prisma;
    await connectWithCode(acceptance());
    await p.clientLink.create({ data: { id: "otherlink", inviteCode: "JKLM-NPQR", therapistId: "ther1", clientId: "other1", status: "active" } });
    await p.journalEntry.create({ data: { id: "journal", userId: "client1", body: "Synthetic private note" } });
    await p.moodCheckIn.create({ data: { id: "mood", userId: "client1", mood: 3 } });
    const before = await Promise.all([p.user.findMany(), p.journalEntry.findMany(), p.moodCheckIn.findMany()]);
    expect(await unlinkTherapist({ linkId: "otherlink" })).toEqual({ error: "invalid" });
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ ok: true });
    const proof = await p.therapistConsent.findUniqueOrThrow({ where: { linkId: "link1" } });
    expect(proof.withdrawnAt).toBeInstanceOf(Date);
    expect(await p.clientLink.findUnique({ where: { id: "link1" } })).toBeNull();
    expect(await p.clientLink.findUnique({ where: { id: "otherlink" } })).toBeTruthy();
    expect(await Promise.all([p.user.findMany(), p.journalEntry.findMany(), p.moodCheckIn.findMany()])).toEqual(before);
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
    expect(await connectWithCode(acceptance())).toEqual({ error: "invalid" });
    expect(await p.therapistConsent.findMany()).toEqual([proof]);
    await p.clientLink.create({ data: { id: "newlink", inviteCode: "RSTU-VWXY", therapistId: "ther1" } });
    expect(await connectWithCode({ code: "RSTU-VWXY" })).toEqual({ error: "consent_required" });
    expect(await connectWithCode({ ...acceptance({ linkId: "newlink" }), code: "RSTU-VWXY" })).toEqual({ ok: true });
    expect(await p.therapistConsent.count()).toBe(2);
  });
  it("rolls back deletion when withdrawal proof cannot be saved", async () => {
    await connectWithCode(acceptance());
    await database.db.exec(`CREATE FUNCTION fail_withdrawal() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'synthetic withdrawal failure'; END $$;
      CREATE TRIGGER fail_withdrawal BEFORE UPDATE ON "TherapistConsent" FOR EACH ROW EXECUTE FUNCTION fail_withdrawal();`);
    try {
      await expect(unlinkTherapist({ linkId: "link1" })).rejects.toThrow();
      expect(await database.prisma.clientLink.findUnique({ where: { id: "link1" } })).toMatchObject({ status: "active" });
      expect(await database.prisma.therapistConsent.findUnique({ where: { linkId: "link1" } })).toMatchObject({ withdrawnAt: null });
    } finally { await database.db.exec('DROP TRIGGER fail_withdrawal ON "TherapistConsent"; DROP FUNCTION fail_withdrawal();'); }
  });
  it.each([{ planSource: "founder" }, { createdAt: new Date("2026-06-01") }])("preserves founder/legacy acceptance without new consent: %j", async (fields) => {
    state.user = await database.prisma.user.update({ where: { id: "client1" }, data: fields });
    expect(await connectWithCode({ code: CODE })).toEqual({ ok: true });
    expect(await database.prisma.therapistConsent.count()).toBe(0);
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ ok: true });
  });
  it("account deletion removes its consent proof through the foreign key", async () => {
    await connectWithCode(acceptance());
    expect(await deleteAccount()).toEqual({ ok: true });
    expect(await database.prisma.therapistConsent.count()).toBe(0);
    expect(await database.prisma.user.findUnique({ where: { id: "client1" } })).toBeNull();
  });
});
