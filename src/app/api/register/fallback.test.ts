import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { create, findUnique, updateMany, sendVerificationEmail, guard, fallbackGuard } = vi.hoisted(() => ({
  create: vi.fn(), findUnique: vi.fn(async (): Promise<unknown> => null),
  updateMany: vi.fn(), sendVerificationEmail: vi.fn(), guard: vi.fn(), fallbackGuard: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique, create, updateMany } } }));
vi.mock("@/lib/password", () => ({
  hashPassword: async () => "hash",
  verifyPassword: async (password: string) => password === "umaboapass",
}));
vi.mock("@/lib/email-verification", () => ({ EMAIL_VERIFICATION_TTL_MS: 86_400_000, sendVerificationEmail }));
vi.mock("@/lib/public-form-security", () => ({
  guardPublicForm: guard,
  guardRegisterFallback: fallbackGuard,
  readPublicBody: (r: Request) => r.json(),
  PublicFormError: class PublicFormError extends Error {
    constructor(public status: number, public code: string) { super(code); }
  },
}));

const { POST } = await import("./route");
const { PublicFormError } = await import("@/lib/public-form-security");
const post = (body: object) => POST(new Request("http://localhost/api/register", {
  method: "POST", body: JSON.stringify({ email: "a@example.com", password: "umaboapass", ...body }),
}));

beforeEach(() => {
  vi.stubEnv("MINDWINK_SIGNUP_FALLBACK", "1");
  vi.clearAllMocks();
  guard.mockResolvedValue(undefined); fallbackGuard.mockResolvedValue(undefined);
  findUnique.mockResolvedValue(null);
  create.mockImplementation(async ({ data }) => ({ id: "new-user", locale: "pt-PT", planSource: null, role: "INDIVIDUAL", ...data }));
  sendVerificationEmail.mockResolvedValue(undefined);
});

describe("normal path (token present) is unchanged", () => {
  it("creates a normal account with no pending state and answers 201 without a verification flag", async () => {
    const r = await post({ "cf-turnstile-response": "token" });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true });
    expect(guard).toHaveBeenCalledOnce(); expect(fallbackGuard).not.toHaveBeenCalled();
    const data = create.mock.calls[0][0].data;
    expect(data).not.toHaveProperty("emailVerificationExpiresAt");
    expect(data).not.toHaveProperty("signupTurnstileOk");
    expect(sendVerificationEmail).not.toHaveBeenCalled();
  });
  it("a token wins over the fallback flag: the flag alone never skips the human check when a token is sent", async () => {
    const r = await post({ "cf-turnstile-response": "token", "turnstile-fallback": true });
    expect(r.status).toBe(201);
    expect(guard).toHaveBeenCalledOnce(); expect(fallbackGuard).not.toHaveBeenCalled();
    expect(create.mock.calls[0][0].data).not.toHaveProperty("emailVerificationExpiresAt");
  });
  it("no token and no flag still fails the human check as before", async () => {
    guard.mockRejectedValueOnce(new PublicFormError(403, "verification_required"));
    const r = await post({});
    expect(r.status).toBe(403);
    expect(create).not.toHaveBeenCalled(); expect(fallbackGuard).not.toHaveBeenCalled();
  });
  it("an existing account answers 409 as before", async () => {
    findUnique.mockResolvedValueOnce({ id: "x", planSource: null });
    expect((await post({ "cf-turnstile-response": "token" })).status).toBe(409);
  });
});

describe("fallback path (no token)", () => {
  it("creates a PENDING account marked turnstile_ok=false and emails the link; never signs in", async () => {
    const r = await post({ "turnstile-fallback": true, locale: "en" });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true, verification: "email" });
    expect(fallbackGuard).toHaveBeenCalledOnce(); expect(guard).not.toHaveBeenCalled();
    expect(create.mock.calls[0][0].data).toMatchObject({
      email: "a@example.com", emailDaily: false, locale: "en", signupTurnstileOk: false,
      emailVerificationExpiresAt: expect.any(Date),
    });
    expect(create.mock.calls[0][0].data).not.toHaveProperty("planSource");
    expect(sendVerificationEmail).toHaveBeenCalledOnce();
  });
  it("refuses over the per-IP limit, the honeypot and a foreign origin before any write", async () => {
    for (const [status, code] of [[429, "rate_limited"], [403, "verification_required"]] as const) {
      fallbackGuard.mockRejectedValueOnce(new PublicFormError(status, code));
      const r = await post({ "turnstile-fallback": true });
      expect(r.status).toBe(status);
      expect(await r.json()).toEqual({ error: code });
    }
    expect(create).not.toHaveBeenCalled(); expect(sendVerificationEmail).not.toHaveBeenCalled();
  });
  it("founders and every other existing account are never touched: 409, no update, no email", async () => {
    for (const existing of [
      { id: "f", planSource: "founder", emailVerificationExpiresAt: null },
      { id: "f2", planSource: "founder", emailVerificationExpiresAt: new Date(Date.now() + 1e6), signupTurnstileOk: false },
      { id: "n", planSource: null, emailVerificationExpiresAt: null },
      { id: "s", planSource: "stripe", emailVerificationExpiresAt: null },
    ]) {
      findUnique.mockResolvedValueOnce({ passwordHash: "hash", ...existing });
      expect((await post({ "turnstile-fallback": true })).status).toBe(409);
    }
    expect(create).not.toHaveBeenCalled(); expect(updateMany).not.toHaveBeenCalled();
    expect(sendVerificationEmail).not.toHaveBeenCalled();
  });
  it("a pending fallback account with the same password gets a fresh email; a wrong password gets 409", async () => {
    const pending = { id: "p", role: "INDIVIDUAL", planSource: null, signupTurnstileOk: false, passwordHash: "hash", emailVerificationExpiresAt: new Date(Date.now() + 1e6) };
    findUnique.mockResolvedValue(pending);
    expect((await post({ "turnstile-fallback": true })).status).toBe(200);
    expect(create).not.toHaveBeenCalled(); expect(sendVerificationEmail).toHaveBeenCalledOnce();
    findUnique.mockResolvedValue(pending);
    expect((await post({ "turnstile-fallback": true, password: "outra-password" })).status).toBe(409);
    expect(sendVerificationEmail).toHaveBeenCalledOnce();
  });
  it("keeps the account pending when the email cannot be sent", async () => {
    sendVerificationEmail.mockRejectedValueOnce(new Error("offline"));
    const r = await post({ "turnstile-fallback": true });
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: "verification_email_unavailable" });
  });
});

afterEach(() => vi.unstubAllEnvs());
