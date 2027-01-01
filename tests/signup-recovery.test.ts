import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { isolatedPostgres } from "./helpers/isolated-postgres";
import { POST } from "@/app/api/register/route";
import { GET } from "@/app/api/metrics/route";
import { authOptions } from "@/lib/auth";

const state = vi.hoisted(() => ({ prisma: null as unknown, mail: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ get prisma() { return state.prisma; } }));
vi.mock("@/lib/email", () => ({ sendEmail: state.mail }));

let database: Awaited<ReturnType<typeof isolatedPostgres>>;
const email = "delivery@example.invalid";
const password = "test-password";
const fallback = { "turnstile-fallback": true };
const token = (n: number) => ({ "cf-turnstile-response": "valid-" + n });
const origin = "https://smoke.example.invalid";
const authorize = (authOptions.providers[0] as unknown as {
  options: { authorize: (c: Record<string, string>) => Promise<unknown> }
}).options.authorize;
const post = (body: object, ip = "192.0.2.1") => POST(new Request(origin + "/api/register", {
  method: "POST", headers: { origin, "content-type": "application/json", "cf-connecting-ip": ip },
  body: JSON.stringify({ email, password, ...body }),
}));
async function counts() {
  const res = await GET(new Request(origin + "/api/metrics", { headers: { "x-cron-secret": "local" } }));
  const m = await res.json();
  const sum = (key: string) => m.days.reduce((n: number, d: Record<string, number>) => n + d[key], 0);
  return [m.totalUsers, m.pendingUsers, m.activation.newAccounts, sum("signups"), sum("pending")];
}

beforeAll(async () => { database = await isolatedPostgres(); state.prisma = database.prisma; });
afterAll(async () => { await database?.close(); });
beforeEach(async () => {
  await database.db.exec('TRUNCATE "User", "PublicFormQuota" CASCADE');
  state.mail.mockReset();
  vi.stubEnv("MINDWINK_SIGNUP_FALLBACK", "1");
  vi.stubEnv("TURNSTILE_HOSTNAMES", "smoke.example.invalid");
  vi.stubEnv("TURNSTILE_SECRET", "synthetic");
  vi.stubEnv("NEXTAUTH_SECRET", "synthetic");
  vi.stubEnv("EMAIL_FROM", "hello@mindwink.cognixhub.com");
  vi.stubEnv("CRON_SECRET", "local");
  vi.stubGlobal("fetch", vi.fn(async (url, opts) => {
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    return Response.json({ success: opts.body.get("response").startsWith("valid-"), action: "register", hostname: "smoke.example.invalid" });
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("503 then a valid token resends without activation, even across a rollback", async () => {
  state.mail.mockRejectedValueOnce(new Error("offline"));
  expect((await post(fallback)).status).toBe(503);
  expect(await counts()).toEqual([0, 1, 0, 0, 1]);
  const retry = await post(token(1));
  expect(retry.status).toBe(200);
  expect(await retry.json()).toEqual({ ok: true, verification: "email" });
  expect(state.mail).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenCalledOnce();
  expect(await counts()).toEqual([0, 1, 0, 0, 1]);
  const verificationToken = state.mail.mock.calls[1][0].text.match(/#([a-f0-9]{64})/)[1];
  vi.stubEnv("MINDWINK_SIGNUP_FALLBACK", "0");
  expect((await post(fallback)).status).toBe(403);
  expect((await post(token(2))).status).toBe(409);
  expect(await authorize({ email, password })).toBeNull();
  expect(await counts()).toEqual([0, 1, 0, 0, 1]);
  expect(await authorize({ email, password, verificationToken })).toMatchObject({ email });
  expect(await counts()).toEqual([1, 0, 1, 1, 0]);
  expect(state.mail).toHaveBeenCalledTimes(2);
});

it.each([{ convite: "ABCD-EFGH" }])("strict signup for %o", async entry => {
  expect((await post({ ...entry, ...fallback })).status).toBe(403);
  expect(await counts()).toEqual([0, 0, 0, 0, 0]);
  expect((await post({ ...entry, ...token(1) })).status).toBe(201);
  expect(await counts()).toEqual([1, 0, 1, 1, 0]);
  expect(state.mail).not.toHaveBeenCalled();
});

it("therapist with a failed human check gets a pending account and the emailed link, unusable until confirmed", async () => {
  const r = await post({ perfil: "terapeuta", ...fallback });
  expect(r.status).toBe(201);
  expect(await r.json()).toEqual({ ok: true, verification: "email" });
  expect(await counts()).toEqual([0, 1, 0, 0, 1]);
  const mail = state.mail.mock.calls[0][0];
  expect(mail.text).toContain("perfil=terapeuta");
  const verificationToken = mail.text.match(/#([a-f0-9]{64})/)[1];
  expect(await authorize({ email, password })).toBeNull();
  expect(await authorize({ email, password, verificationToken: "0".repeat(64) })).toBeNull();
  expect(await counts()).toEqual([0, 1, 0, 0, 1]);
  expect(await authorize({ email, password, verificationToken })).toMatchObject({ email });
  expect(await counts()).toEqual([1, 0, 1, 1, 0]);
  const user = await database.prisma.user.findUniqueOrThrow({ where: { email } });
  expect(user).toMatchObject({ role: "INDIVIDUAL", planSource: null, signupTurnstileOk: false });
  // Once confirmed the account is active: a repeat registration is refused and nothing is touched.
  expect((await post({ perfil: "terapeuta", ...fallback })).status).toBe(409);
});

it("rejects a bad token, replay, wrong password and cross-entry resend", async () => {
  expect((await post(fallback)).status).toBe(201);
  expect((await post({ ...fallback, "cf-turnstile-response": "invalid" })).status).toBe(403);
  expect((await post({ ...token(1), password: "wrong-password" })).status).toBe(409);
  expect((await post(token(1))).status).toBe(403);
  // A therapist entry may resend to the same pending mailbox (same password, same quotas); an invite never may.
  expect((await post({ ...token(2), perfil: "terapeuta" })).status).toBe(200);
  expect((await post({ ...token(3), convite: "ABCD-EFGH" })).status).toBe(409);
  expect(state.mail).toHaveBeenCalledTimes(2);
  expect(await counts()).toEqual([0, 1, 0, 0, 1]);
});

it("shares the normalised email quota across both paths and different IPs", async () => {
  expect((await post(fallback)).status).toBe(201);
  expect((await post(token(1), "192.0.2.2")).status).toBe(200);
  expect((await post(fallback, "192.0.2.3")).status).toBe(200);
  expect((await post({ ...token(2), email: "  DELIVERY@example.invalid " }, "192.0.2.4")).status).toBe(429);
  expect(state.mail).toHaveBeenCalledTimes(3);
});

it("a founder matching even an expired pending record is never updated or emailed", async () => {
  const founder = await database.prisma.user.create({ data: {
    email, passwordHash: "fixture", planSource: "founder", signupTurnstileOk: false, emailVerificationExpiresAt: new Date(0),
  } });
  for (const body of [fallback, token(1)]) expect((await post(body)).status).toBe(409);
  expect(await database.prisma.user.findUnique({ where: { email } })).toEqual(founder);
  expect(state.mail).not.toHaveBeenCalled();
});

it("renews an expired link with a token and charges the shared IP quota", async () => {
  expect((await post(fallback)).status).toBe(201);
  await database.prisma.user.update({ where: { email }, data: { emailVerificationExpiresAt: new Date(0) } });
  expect((await post(token(1))).status).toBe(200);
  const updated = await database.prisma.user.findUniqueOrThrow({ where: { email } });
  expect(updated.emailVerificationExpiresAt!.getTime()).toBeGreaterThan(Date.now());
  expect(updated.emailVerifiedAt).toBeNull();
  expect((await post({ ...fallback, email: "other@example.invalid" })).status).toBe(201);
  expect((await post(token(2))).status).toBe(429);
  expect(state.mail).toHaveBeenCalledTimes(3);
});
