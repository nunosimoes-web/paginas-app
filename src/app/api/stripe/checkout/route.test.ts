import { isDeepStrictEqual } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const m = vi.hoisted(() => ({
  auth: vi.fn(), transaction: vi.fn(), lock: vi.fn(), findUser: vi.fn(), updateUser: vi.fn(),
  getStripe: vi.fn(), createCustomer: vi.fn(), subscriptions: vi.fn(), sessions: vi.fn(), createSession: vi.fn(),
  fetch: vi.fn(), sendEmail: vi.fn(), sendDailyEmail: vi.fn(),
}));
vi.mock("next-auth/next", () => ({ getServerSession: m.auth }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: m.transaction } }));
vi.mock("@/lib/stripe", async (original) => ({
  ...await original<typeof import("@/lib/stripe")>(), getStripe: m.getStripe,
}));
vi.mock("@/lib/email", () => ({ sendEmail: m.sendEmail, sendDailyEmail: m.sendDailyEmail }));

const { POST } = await import("./route");
type Pending = Partial<Stripe.Checkout.Session>;
let pending: Pending[];
let recent: Pending[];
let subscriptions: Array<{ status: string }>;
let user: { id: string; email: string; planSource: string | null; stripeCustomerId: string | null };

// Match both Stripe ApiListPromise behaviours: awaiting a page and auto-pagination.
function page<T>(items: T[]) {
  return Object.assign(Promise.resolve({ data: items }), {
    async *[Symbol.asyncIterator]() { for (const item of items) yield item; },
  });
}
function request(body: unknown = { plan: "plus_month" }) {
  return new Request("https://preview.example.invalid/api/stripe/checkout", {
    method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" },
  });
}
async function response(body: unknown = { plan: "plus_month" }) {
  const res = await POST(request(body));
  return { status: res.status, body: await res.json() };
}
function noWrites() {
  expect(m.createCustomer).not.toHaveBeenCalled();
  expect(m.updateUser).not.toHaveBeenCalled();
  expect(m.createSession).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", m.fetch);
  vi.stubEnv("STRIPE_SECRET_KEY", "rk_test_FAKEcheckout");
  vi.stubEnv("STRIPE_PRICE_PLUS_MONTH", "price_synthetic_month");
  vi.stubEnv("STRIPE_PRICE_PLUS_YEAR", "price_synthetic_year");
  vi.stubEnv("STRIPE_PRICE_BODY_REPORT", "price_synthetic_report");
  vi.stubEnv("NEXTAUTH_URL", "https://preview.example.invalid");
  pending = []; recent = []; subscriptions = [];
  user = { id: "synthetic-user", email: "checkout@example.invalid", planSource: null, stripeCustomerId: "cus_synthetic" };
  m.auth.mockResolvedValue({ user: { id: user.id } });
  m.findUser.mockImplementation(async () => user);
  m.transaction.mockImplementation(async (run) => run({ $executeRaw: m.lock, user: { findUnique: m.findUser, update: m.updateUser } }));
  m.createCustomer.mockResolvedValue({ id: "cus_synthetic_new" });
  m.subscriptions.mockImplementation(() => page(subscriptions));
  m.sessions.mockImplementation((args) => page(args.status === "open" ? pending : recent));
  m.createSession.mockResolvedValue({ url: "https://checkout.stripe.com/synthetic" });
  m.getStripe.mockReturnValue({ customers: { create: m.createCustomer }, subscriptions: { list: m.subscriptions }, checkout: { sessions: { list: m.sessions, create: m.createSession } } });
});
afterEach(() => {
  expect(m.fetch).not.toHaveBeenCalled();
  expect(m.sendEmail).not.toHaveBeenCalled();
  expect(m.sendDailyEmail).not.toHaveBeenCalled();
  vi.unstubAllEnvs(); vi.unstubAllGlobals();
});

describe("new checkout contract", () => {
  it.each([
    ["pt-PT", "pt", ""], ["pt", "pt", ""], ["en", "en", "/en"],
    [undefined, "pt", ""], ["unsupported", "pt", ""],
  ])("maps locale %s and preserves both return URLs", async (locale, stripeLocale, prefix) => {
    expect(await response({ plan: "plus_month", locale })).toEqual({ status: 200, body: { url: "https://checkout.stripe.com/synthetic" } });
    const expected: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription", customer: "cus_synthetic", payment_method_collection: "if_required",
      line_items: [{ price: "price_synthetic_month", quantity: 1 }],
      success_url: `https://preview.example.invalid${prefix}/precos?status=ok&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `https://preview.example.invalid${prefix}/precos?status=cancel`,
      allow_promotion_codes: true, locale: stripeLocale as "pt" | "en",
      client_reference_id: "synthetic-user", metadata: { userId: "synthetic-user", plan: "plus_month" },
      subscription_data: { metadata: { userId: "synthetic-user", plan: "plus_month" } },
    };
    // Exact equality rejects new currency, country, coupon, price_data or email options.
    expect(m.createSession).toHaveBeenCalledExactlyOnceWith(expected, { idempotencyKey: "mw-checkout-synthetic-user-plus_month-first" });
    expect(m.createCustomer).not.toHaveBeenCalled();
    expect(m.updateUser).not.toHaveBeenCalled();
  });

  it.each([
    ["plus_year", "price_synthetic_year", "subscription", "subscription_data"],
    ["body_report", "price_synthetic_report", "payment", "payment_intent_data"],
  ])("preserves %s mode, configured price and metadata", async (plan, price, mode, dataKey) => {
    expect((await response({ plan, locale: "en" })).status).toBe(200);
    const params = m.createSession.mock.calls[0][0];
    expect(params).toEqual({
      mode, ...(mode === "subscription" ? {payment_method_collection: "if_required"} : {}), customer: "cus_synthetic", line_items: [{ price, quantity: 1 }],
      success_url: "https://preview.example.invalid/en/precos?status=ok&session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://preview.example.invalid/en/precos?status=cancel",
      allow_promotion_codes: true, locale: "en",
      client_reference_id: user.id, metadata: { userId: user.id, plan },
      [dataKey]: { metadata: { userId: user.id, plan } },
    });
    if (mode === "payment") expect(m.subscriptions).not.toHaveBeenCalled();
  });

  it("locks the authenticated account before reading it or touching Stripe", async () => {
    await response();
    expect(m.lock).toHaveBeenCalledExactlyOnceWith(expect.any(Array), "synthetic-user");
    expect(m.lock.mock.calls[0][0].join("?")).toBe("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))");
    expect(m.findUser).toHaveBeenCalledExactlyOnceWith({ where: { id: "synthetic-user" } });
    expect(m.lock.mock.invocationCallOrder[0]).toBeLessThan(m.findUser.mock.invocationCallOrder[0]);
    expect(m.findUser.mock.invocationCallOrder[0]).toBeLessThan(m.getStripe.mock.invocationCallOrder[0]);
  });

  it("creates and saves only the authenticated customer's ID with stable idempotency", async () => {
    user.stripeCustomerId = null;
    await response({ plan: "plus_year", userId: "attacker", customer: "cus_other" });
    expect(m.createCustomer).toHaveBeenCalledExactlyOnceWith({ email: user.email, metadata: { userId: user.id } }, { idempotencyKey: "mw-customer-synthetic-user" });
    expect(m.updateUser).toHaveBeenCalledExactlyOnceWith({ where: { id: user.id }, data: { stripeCustomerId: "cus_synthetic_new" } });
    expect(m.createSession.mock.calls[0][0].customer).toBe("cus_synthetic_new");
    expect(m.createCustomer.mock.invocationCallOrder[0]).toBeLessThan(m.updateUser.mock.invocationCallOrder[0]);
    expect(m.updateUser.mock.invocationCallOrder[0]).toBeLessThan(m.createSession.mock.invocationCallOrder[0]);
  });

  it("retries the same generation with identical parameters and idempotency key", async () => {
    recent = [{ id: "cs_expired_previous", status: "expired" }];
    m.createSession.mockRejectedValueOnce(new Error("synthetic network failure"));
    await expect(POST(request())).rejects.toThrow("synthetic network failure");
    expect(m.createSession).toHaveBeenCalledTimes(1); // No generic automatic retry.
    await response();
    expect(m.createSession.mock.calls[1]).toEqual(m.createSession.mock.calls[0]);
    expect(m.createSession.mock.calls[1][1]).toEqual({ idempotencyKey: "mw-checkout-synthetic-user-plus_month-cs_expired_previous" });
    expect(m.sessions).toHaveBeenCalledWith({ customer: "cus_synthetic", status: "open", limit: 100 });
    expect(m.sessions).toHaveBeenCalledWith({ customer: "cus_synthetic", limit: 1 });
  });
});

describe("first checkout after a local rollback", () => {
  const url = "https://checkout.stripe.com/synthetic";
  const customer = "cus_synthetic_new";
  function failList() { throw new Error("session list unavailable"); }

  beforeEach(() => {
    user.stripeCustomerId = null;
    // Stripe keeps the original request and customer even if Prisma rolls back.
    let first: { key: string; params: Stripe.CustomerCreateParams } | undefined;
    m.createCustomer.mockImplementation(async (params, { idempotencyKey: key }) => {
      first ??= { key, params: structuredClone(params) };
      if (key !== first.key) throw new Error("second customer key");
      if (!isDeepStrictEqual(params, first.params)) throw new Error("idempotency parameter mismatch");
      return { id: customer };
    });
    m.sessions.mockImplementationOnce(failList);
    m.createSession.mockImplementation(async ({ mode, metadata }) => {
      pending.push({ mode, metadata, url });
      return { url };
    });

    // Serialize only when the handler takes the advisory lock. Publish the
    // staged customer ID on commit and discard it on a rejected transaction.
    let unlocked = Promise.resolve();
    m.transaction.mockImplementation(async run => {
      let release: (() => void) | undefined;
      let staged: string | undefined;
      try {
        const result = await run({
          $executeRaw: async (...args: unknown[]) => {
            m.lock(...args);
            const previous = unlocked;
            unlocked = new Promise<void>(resolve => { release = resolve; });
            await previous;
          },
          user: {
            findUnique: m.findUser,
            update: async (args: { data: { stripeCustomerId: string } }) => {
              m.updateUser(args);
              staged = args.data.stripeCustomerId;
            },
          },
        });
        if (staged) user.stripeCustomerId = staged;
        return result;
      } finally {
        release?.();
      }
    });
  });

  async function rolledBack(plan: string, locale: string) {
    await expect(response({ plan, locale })).rejects.toThrow("session list unavailable");
    expect(m.updateUser).toHaveBeenLastCalledWith({ where: { id: user.id }, data: { stripeCustomerId: customer } });
    expect(user.stripeCustomerId).toBeNull();
    expect(m.createSession).not.toHaveBeenCalled();
  }

  for (const [locale, stripeLocale] of [["pt-PT", "pt"], ["en", "en"]]) {
    it.each([
      ["plus_month", "plus_year", "price_synthetic_year"],
      ["plus_year", "plus_month", "price_synthetic_month"],
      ["plus_month", "plus_month", "price_synthetic_month"],
      ["plus_year", "plus_year", "price_synthetic_year"],
    ])(`${locale}: retries %s as %s on the same customer`, async (initial, plan, price) => {
      await rolledBack(initial, locale);
      expect(await response({ plan, locale })).toEqual({ status: 200, body: { url } });
      expect(m.createCustomer).toHaveBeenCalledTimes(2);
      expect(m.createCustomer.mock.calls[1]).toEqual(m.createCustomer.mock.calls[0]);
      expect(user.stripeCustomerId).toBe(customer);
      const metadata = { userId: user.id, plan };
      expect(m.createSession).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
        customer, mode: "subscription", locale: stripeLocale, line_items: [{ price, quantity: 1 }],
        metadata, subscription_data: { metadata },
      }), { idempotencyKey: `mw-checkout-${user.id}-${plan}-first` });
    });
  }

  it("keeps a persistent list failure closed across plan changes", async () => {
    m.sessions.mockImplementation(failList);
    await rolledBack("plus_month", "pt-PT");
    await rolledBack("plus_year", "en");
    expect(m.createCustomer).toHaveBeenCalledTimes(2);
    expect(m.sessions).toHaveBeenCalledTimes(2);
    expect(m.updateUser).toHaveBeenCalledTimes(2);
  });

  it("serializes concurrent retries and reuses the newly open checkout", async () => {
    await rolledBack("plus_month", "en");
    const retry = () => response({ plan: "plus_year", locale: "en" });
    const ok = { status: 200, body: { url } };
    expect(await Promise.all([retry(), retry()])).toEqual([ok, ok]);
    expect(m.lock).toHaveBeenCalledTimes(3);
    expect(m.createCustomer).toHaveBeenCalledTimes(2);
    expect(user.stripeCustomerId).toBe(customer);
    expect(m.createSession).toHaveBeenCalledTimes(1);
    expect(pending).toHaveLength(1);
  });

  it("can retry as a one-off report without creating a subscription", async () => {
    await rolledBack("plus_month", "en");
    expect(await response({ plan: "body_report", locale: "en" })).toEqual({ status: 200, body: { url } });
    expect(m.subscriptions).toHaveBeenCalledTimes(1);
    expect(user.stripeCustomerId).toBe(customer);
    expect(m.createSession).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      customer, mode: "payment", line_items: [{ price: "price_synthetic_report", quantity: 1 }],
      payment_intent_data: { metadata: { userId: user.id, plan: "body_report" } },
    }), { idempotencyKey: `mw-checkout-${user.id}-body_report-first` });
  });
});

describe("refusals have no customer/session writes", () => {
  it("returns 503 without auth, DB or Stripe when unconfigured", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    expect(await response()).toEqual({ status: 503, body: { error: "stripe_not_configured" } });
    expect(m.auth).not.toHaveBeenCalled(); expect(m.transaction).not.toHaveBeenCalled(); expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it.each([null, {}, { user: {} }])("rejects unauthenticated session %j", async session => {
    m.auth.mockResolvedValue(session);
    expect(await response()).toEqual({ status: 401, body: { error: "unauthorized" } });
    expect(m.transaction).not.toHaveBeenCalled(); expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it("rejects malformed JSON before DB or Stripe", async () => {
    const res = await POST(new Request("http://localhost/api/stripe/checkout", { method: "POST", body: "{" }));
    expect(res.status).toBe(400); expect(await res.json()).toEqual({ error: "bad_request" });
    expect(m.transaction).not.toHaveBeenCalled(); expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it.each([null, [], "plus_month", 1])("rejects a non-object JSON body %j", async body => {
    expect(await response(body)).toEqual({ status: 400, body: { error: "bad_request" } });
    expect(m.transaction).not.toHaveBeenCalled(); expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it.each([undefined, "", "bad", "pro_month", "body_month", "body_year", {}])("rejects invalid/unavailable plan %j", async plan => {
    expect(await response({ plan })).toEqual({ status: 400, body: { error: "bad_plan" } });
    expect(m.transaction).not.toHaveBeenCalled(); expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it("refuses an authenticated ID no longer in the database", async () => {
    m.findUser.mockResolvedValue(null);
    expect(await response()).toEqual({ status: 401, body: { error: "unauthorized" } });
    expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it.each([null, "cus_synthetic"])("blocks founder before Stripe even with customer %s", async customer => {
    user.planSource = "founder"; user.stripeCustomerId = customer;
    expect(await response()).toEqual({ status: 409, body: { error: "founder_no_checkout" } });
    expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it("refuses a missing configured price before creating a customer", async () => {
    vi.stubEnv("STRIPE_PRICE_PLUS_MONTH", ""); user.stripeCustomerId = null;
    expect(await response()).toEqual({ status: 503, body: { error: "price_not_configured" } });
    expect(m.getStripe).not.toHaveBeenCalled(); noWrites();
  });
  it.each(["active", "trialing", "past_due", "unpaid", "incomplete", "paused", "unknown"])("blocks existing %s subscriptions, including later iterator results", async status => {
    subscriptions = [{ status: "canceled" }, { status: "incomplete_expired" }, { status }];
    const action = ["unpaid", "incomplete", "past_due"].includes(status) ? "resolve_payment" : "manage";
    expect(await response()).toEqual({ status: 409, body: { error: "manage_existing_subscription", action } });
    expect(m.subscriptions).toHaveBeenCalledExactlyOnceWith({ customer: "cus_synthetic", status: "all", limit: 100 });
    expect(m.sessions).not.toHaveBeenCalled(); noWrites();
  });
  it.each(["canceled", "incomplete_expired"])("allows checkout after %s subscriptions", async status => {
    subscriptions = [{ status }];
    expect((await response()).status).toBe(200); expect(m.createSession).toHaveBeenCalledTimes(1);
  });
});

describe("existing sessions are not retroactively changed", () => {
  it("recovers an expired checkout only through this handler: new generation, then refusal once subscribed", async () => {
    // S1 expired (created by the handler, so it carries no Stripe recovery URL).
    recent = [{ id: "cs_expired_old", status: "expired", mode: "subscription", after_expiration: null }];
    expect((await response()).status).toBe(200);
    const params = m.createSession.mock.calls[0][0];
    expect(params).not.toHaveProperty("after_expiration");
    expect(m.createSession.mock.calls[0][1]).toEqual({ idempotencyKey: "mw-checkout-synthetic-user-plus_month-cs_expired_old" });
    expect(m.sessions).toHaveBeenCalledTimes(2);
    expect(m.createCustomer).not.toHaveBeenCalled();
    expect(m.updateUser).not.toHaveBeenCalled();
    // S2 subscribes. Every further attempt (the only recovery path) is refused.
    subscriptions = [{ status: "active" }];
    m.createSession.mockClear();
    expect(await response()).toEqual({ status: 409, body: { error: "manage_existing_subscription", action: "manage" } });
    noWrites();
  });

  it.each(["plus_month", "plus_year", "body_report"])("never asks Stripe for a recovery URL (%s, PT and EN)", async plan => {
    for (const locale of ["pt-PT", "en"]) {
      m.createSession.mockClear();
      expect((await response({ plan, locale })).status).toBe(200);
      const params = m.createSession.mock.calls[0][0] as Record<string, unknown>;
      expect(Object.keys(params)).not.toContain("after_expiration");
      expect(JSON.stringify(params)).not.toMatch(/recovery/);
    }
  });

  it.each(["plus_month", "body_report"])("reuses an open %s session, including its original language and recovery settings", async plan => {
    pending = [{ id: "cs_legacy", mode: plan === "body_report" ? "payment" : "subscription", metadata: { plan }, url: "https://checkout.stripe.com/legacy", locale: "en", after_expiration: null }];
    expect(await response({ plan, locale: "pt-PT" })).toEqual({ status: 200, body: { url: "https://checkout.stripe.com/legacy" } });
    expect(m.sessions).toHaveBeenCalledTimes(1); noWrites();
  });
  it("blocks switching subscription plan while another checkout is open", async () => {
    pending = [{ mode: "subscription", metadata: { plan: "plus_year" }, url: "https://checkout.stripe.com/pending" }];
    expect(await response()).toEqual({ status: 409, body: { error: "checkout_pending", url: pending[0].url } }); noWrites();
  });
  it("does not create another checkout when the matching open session has no URL", async () => {
    pending = [{ mode: "subscription", metadata: { plan: "plus_month" }, url: null }];
    expect(await response()).toEqual({ status: 409, body: { error: "checkout_pending", url: null } }); noWrites();
  });
  it("finds the matching open session after an unrelated payment checkout", async () => {
    pending = [{ mode: "payment", metadata: { plan: "body_report" } }, { mode: "subscription", metadata: { plan: "plus_month" }, url: "https://checkout.stripe.com/matching" }];
    expect(await response()).toEqual({ status: 200, body: { url: "https://checkout.stripe.com/matching" } }); noWrites();
  });
});
