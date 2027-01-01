import { beforeEach, describe, expect, it, vi } from "vitest";
const { findUnique, updateMany } = vi.hoisted(() => ({ findUnique: vi.fn(), updateMany: vi.fn() }));
vi.mock("./prisma", () => ({ prisma: { user: { findUnique, updateMany } } }));
vi.mock("./password", () => ({ verifyPassword: async (p: string) => p === "umaboapass" }));
import { authOptions } from "./auth";
import { privateDigest } from "./public-form-security";

const authorize = (authOptions.providers[0] as unknown as { options: { authorize: (c: Record<string, string>) => Promise<unknown> } }).options.authorize;
const expiry = new Date(Date.now() + 3_600_000);
const pending = { id: "u1", email: "a@example.com", displayName: null, passwordHash: "h", planSource: null, emailVerificationExpiresAt: expiry };
const token = () => privateDigest("register:verify-email", `u1:${expiry.getTime()}`);
beforeEach(() => { vi.stubEnv("NEXTAUTH_SECRET", "test-hmac-secret"); findUnique.mockReset(); updateMany.mockReset().mockResolvedValue({ count: 1 }); });

describe("pending (fallback) accounts cannot sign in before the email link is used", () => {
  it("refuses the right password without a token, with a wrong token and with an expired one", async () => {
    findUnique.mockResolvedValue(pending);
    expect(await authorize({ email: "a@example.com", password: "umaboapass" })).toBeNull();
    expect(await authorize({ email: "a@example.com", password: "umaboapass", verificationToken: "0".repeat(64) })).toBeNull();
    findUnique.mockResolvedValue({ ...pending, emailVerificationExpiresAt: new Date(Date.now() - 1000) });
    expect(await authorize({ email: "a@example.com", password: "umaboapass", verificationToken: token() })).toBeNull();
    expect(updateMany).not.toHaveBeenCalled();
  });
  it("activates the account with the right token and password", async () => {
    findUnique.mockResolvedValue(pending);
    expect(await authorize({ email: "a@example.com", password: "umaboapass", verificationToken: token() })).toMatchObject({ id: "u1" });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "u1", planSource: null, emailVerificationExpiresAt: expiry, passwordHash: "h" },
      data: { emailVerificationExpiresAt: null, emailVerifiedAt: expect.any(Date) },
    });
  });
  it("a normal account (no expiry) signs in exactly as before, and founders never go through the check or an update", async () => {
    findUnique.mockResolvedValue({ ...pending, emailVerificationExpiresAt: null });
    expect(await authorize({ email: "a@example.com", password: "umaboapass" })).toMatchObject({ id: "u1" });
    findUnique.mockResolvedValue({ ...pending, planSource: "founder", emailVerificationExpiresAt: null });
    expect(await authorize({ email: "a@example.com", password: "umaboapass" })).toMatchObject({ id: "u1" });
    findUnique.mockResolvedValue({ ...pending, planSource: "founder" });
    expect(await authorize({ email: "a@example.com", password: "umaboapass" })).toMatchObject({ id: "u1" });
    expect(updateMany).not.toHaveBeenCalled();
  });
});
