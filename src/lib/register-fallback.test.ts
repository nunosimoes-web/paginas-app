import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ $queryRaw: vi.fn(), $executeRaw: vi.fn() }));
vi.mock("./prisma", () => ({ prisma: db }));
import { guardRegisterFallback, FALLBACK_SIGNUPS_PER_IP_PER_HOUR } from "./public-form-security";

const host = "https://mindwink.cognixhub.com";
const req = (ip = "203.0.113.7", origin = host) => new Request(`${host}/api/register`, { method: "POST", headers: { Origin: origin, "cf-connecting-ip": ip } });
const counters = new Map<string, number>();
beforeEach(() => {
  counters.clear();
  vi.stubEnv("TURNSTILE_HOSTNAMES", "mindwink.cognixhub.com"); vi.stubEnv("NEXTAUTH_SECRET", "test-hmac-secret");
  db.$executeRaw.mockReset().mockResolvedValue(0);
  db.$queryRaw.mockReset().mockImplementation(async (_sql, id, _expires, limit) => {
    const count = (counters.get(id) || 0) + 1; if (count > limit) return []; counters.set(id, count); return [{ count }];
  });
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("fallback guard", () => {
  it("allows 3 per IP per hour and refuses the 4th with 429", async () => {
    expect(FALLBACK_SIGNUPS_PER_IP_PER_HOUR).toBe(3);
    for (let i = 0; i < 3; i++) await expect(guardRegisterFallback(req(), { email: `p${i}@example.org` })).resolves.toBeUndefined();
    await expect(guardRegisterFallback(req(), { email: "p4@example.org" })).rejects.toMatchObject({ status: 429, code: "rate_limited" });
    await expect(guardRegisterFallback(req("198.51.100.9"), { email: "other@example.org" })).resolves.toBeUndefined();
  });
  it("limits one mailbox to 3 confirmation emails per hour even across IPs", async () => {
    for (let i = 0; i < 3; i++) await guardRegisterFallback(req(`192.0.2.${i}`), { email: "same@example.org" });
    await expect(guardRegisterFallback(req("192.0.2.99"), { email: "same@example.org" })).rejects.toMatchObject({ status: 429 });
  });
  it("refuses a filled honeypot, a foreign origin and a request that carries a token, before any counter", async () => {
    await expect(guardRegisterFallback(req(), { website: "https://spam.example" })).rejects.toMatchObject({ status: 403 });
    await expect(guardRegisterFallback(req("203.0.113.7", "https://attacker.example"), {})).rejects.toMatchObject({ status: 403 });
    await expect(guardRegisterFallback(req(), { "cf-turnstile-response": "tok" })).rejects.toMatchObject({ status: 403 });
    expect(db.$queryRaw).not.toHaveBeenCalled();
  });
  it("fails closed when the allowed hostnames are not configured and stores only digests", async () => {
    vi.stubEnv("TURNSTILE_HOSTNAMES", "");
    await expect(guardRegisterFallback(req(), {})).rejects.toMatchObject({ status: 503 });
    vi.stubEnv("TURNSTILE_HOSTNAMES", "mindwink.cognixhub.com");
    await guardRegisterFallback(req(), { email: "private@example.org" });
    expect(JSON.stringify(db.$queryRaw.mock.calls)).not.toContain("private@example.org");
    expect(JSON.stringify(db.$queryRaw.mock.calls)).not.toContain("203.0.113.7");
  });
});

it("caps all verification attempts at 30 per hour across distinct IPs and emails", async () => {
  for (let i = 1; i <= 30; i++) await guardRegisterFallback(req("192.0.2." + i), { email: i + "@example.org" });
  await expect(guardRegisterFallback(req("192.0.2.31"), { email: "31@example.org" })).rejects.toMatchObject({ status: 429 });
});
