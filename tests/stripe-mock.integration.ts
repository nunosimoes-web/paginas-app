import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";
import { createServer, request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { connect, type AddressInfo } from "node:net";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { checkoutPrices, mockCredential } from "./fixtures/checkout-prices";

const m = vi.hoisted(() => ({ auth: vi.fn(), transaction: vi.fn(), findUser: vi.fn(), getStripe: vi.fn() }));
vi.mock("next-auth/next", () => ({ getServerSession: m.auth }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: m.transaction } }));
vi.mock("@/lib/stripe", async original => ({
  ...await original<typeof import("@/lib/stripe")>(), getStripe: m.getStripe,
}));
const { POST } = await import("@/app/api/stripe/checkout/route");

type Recorded = { method: string; path: string; headers: IncomingHttpHeaders; body: string; status: number; responseBody: string; version: string | string[] | undefined };
const received: Recorded[] = [];
let mock: ChildProcess;
let mockPort: number;
let stripe: Stripe;
// Records actual HTTP bytes then transparently forwards them. Never changes
// request/response data or uses Stripe's generic fixture amounts as catalogue data.
const recorder = createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const body = Buffer.concat(chunks).toString();
  const record: Recorded = { method: req.method!, path: req.url!, headers: req.headers, body, status: 0, responseBody: "", version: undefined };
  received.push(record);
  const upstream = httpRequest({ hostname: "127.0.0.1", port: mockPort, method: req.method, path: req.url, headers: req.headers }, response => {
    record.status = response.statusCode!;
    record.version = response.headers["stripe-mock-version"];
    res.writeHead(response.statusCode!, response.headers);
    response.on("data", chunk => { record.responseBody += chunk.toString(); });
    response.pipe(res);
  });
  upstream.on("error", () => { res.writeHead(502); res.end(); });
  upstream.end(body);
});

beforeAll(async () => {
  if (!process.env.STRIPE_MOCK_BINARY) throw new Error("Use npm run test:stripe-mock; no external endpoint is accepted");
  mock = spawn(process.env.STRIPE_MOCK_BINARY, ["-http-addr", "127.0.0.1:0", "-https-addr", "127.0.0.1:0"], {
    env: { PATH: process.env.PATH, NODE_ENV: "test" }, stdio: ["ignore", "pipe", "pipe"],
  });
  mockPort = await new Promise<number>((resolve, reject) => {
    let output = "";
    const timer = setTimeout(() => reject(new Error("stripe-mock startup timed out")), 15000);
    mock.once("error", error => { clearTimeout(timer); reject(error); });
    mock.once("exit", code => { clearTimeout(timer); reject(new Error(`stripe-mock exited ${code}`)); });
    mock.stdout!.on("data", data => {
      output = (output + data.toString()).slice(-4000);
      const port = output.match(/Listening for HTTP at address: 127\.0\.0\.1:(\d+)/);
      if (port) { clearTimeout(timer); resolve(Number(port[1])); }
    });
    // Drain without logging synthetic request/customer details.
    mock.stderr!.resume();
  });
  recorder.listen(0, "127.0.0.1");
  await once(recorder, "listening");
  stripe = new Stripe(mockCredential, {
    host: "127.0.0.1", port: (recorder.address() as AddressInfo).port, protocol: "http",
    // Match production request version; mock does NOT validate historical APIs.
    apiVersion: "2024-06-20" as Stripe.LatestApiVersion,
    maxNetworkRetries: 0, timeout: 5000,
  });
});
afterAll(async () => {
  recorder.closeAllConnections();
  if (recorder.listening) await new Promise<void>(resolve => recorder.close(() => resolve()));
  if (mock && mock.exitCode === null) { mock.kill("SIGTERM"); await once(mock, "exit"); }
});
beforeEach(() => {
  received.length = 0;
  vi.stubEnv("STRIPE_SECRET_KEY", mockCredential);
  vi.stubEnv("NEXTAUTH_URL", "http://127.0.0.1:3139");
  vi.stubEnv("STRIPE_PRICE_PLUS_MONTH", checkoutPrices.plus_month.id);
  vi.stubEnv("STRIPE_PRICE_PLUS_YEAR", checkoutPrices.plus_year.id);
  vi.stubEnv("STRIPE_PRICE_BODY_REPORT", checkoutPrices.body_report.id);
  m.auth.mockResolvedValue({ user: { id: "fixture-user" } });
  m.findUser.mockResolvedValue({ id: "fixture-user", email: "fixture@example.invalid", planSource: null, stripeCustomerId: "cus_fixture" });
  m.transaction.mockImplementation(run => run({ $executeRaw: vi.fn(), user: { findUnique: m.findUser } }));
  m.getStripe.mockReturnValue(stripe);
});
afterEach(() => {
  // Every recorded request must reach the pinned official mock, even negative probes.
  for (const request of received) {
    expect(request.version).toBe("0.197.0");
    expect(request.headers.authorization).toBe(`Bearer ${mockCredential}`);
    expect(request.headers["stripe-version"]).toBe("2024-06-20");
    expect(request.headers.host).toMatch(/^127\.0\.0\.1:\d+$/);
    // The test may only read resources, create a checkout or request its expiry.
    expect(request.method === "GET" || (request.method === "POST" && /^\/v1\/checkout\/sessions(?:\/[^/]+\/expire)?$/.test(request.path))).toBe(true);
  }
  vi.restoreAllMocks(); vi.unstubAllEnvs();
});

function emptyPage() {
  return Object.assign(Promise.resolve({ object: "list", data: [], has_more: false, url: "/synthetic-state" }), {
    async *[Symbol.asyncIterator]() { /* explicit empty state; mock is stateless */ },
  });
}

// State preconditions alone are deterministic mocks. Session create/retrieve/
// expire below use the unmodified real SDK and the actual local HTTP server.
describe("handler requests through real SDK to official stripe-mock", () => {
  for (const plan of ["plus_month", "plus_year", "body_report"] as const) {
    it.each(["pt-PT", "en"])(`${plan}: create/read/expire contract in %s`, async locale => {
      vi.spyOn(stripe.subscriptions, "list").mockImplementation(() => emptyPage() as unknown as ReturnType<typeof stripe.subscriptions.list>);
      vi.spyOn(stripe.checkout.sessions, "list").mockImplementation(() => emptyPage() as unknown as ReturnType<typeof stripe.checkout.sessions.list>);
      const response = await POST(new Request("http://127.0.0.1:3139/api/stripe/checkout", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan, locale, currency: "usd", amount: 1, price: "price_attacker", stripeEndpoint: "https://example.invalid" }),
      }));
      expect(response.status).toBe(200);
      expect(Object.keys(await response.json())).toEqual(["url"]);
      expect(received).toHaveLength(1);
      const creation = received[0];
      expect([creation.method, creation.path, creation.status]).toEqual(["POST", "/v1/checkout/sessions", 200]);
      const prefix = locale === "en" ? "/en" : "";
      const fixture = checkoutPrices[plan];
      const dataKey = fixture.mode === "subscription" ? "subscription_data" : "payment_intent_data";
      const form = Object.fromEntries(new URLSearchParams(creation.body));
      // Exact serialization: no inline amounts, price_data, price mutations, email or endpoint override.
      expect(form).toEqual({
        mode: fixture.mode, customer: "cus_fixture",
        ...(fixture.mode === "subscription" ? { payment_method_collection: "if_required" } : {}),
        "line_items[0][price]": fixture.id, "line_items[0][quantity]": "1",
        success_url: `http://127.0.0.1:3139${prefix}/precos?status=ok&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `http://127.0.0.1:3139${prefix}/precos?status=cancel`,
        allow_promotion_codes: "true", locale: locale === "en" ? "en" : "pt",
        client_reference_id: "fixture-user", "metadata[userId]": "fixture-user", "metadata[plan]": plan,
        [`${dataKey}[metadata][userId]`]: "fixture-user", [`${dataKey}[metadata][plan]`]: plan,
      });
      // PR #39 design: no Stripe recovery URL, so no checkout can be cloned outside the handler.
      expect(Object.keys(form).some(key => key.startsWith("after_expiration"))).toBe(false);
      expect(creation.headers["idempotency-key"]).toBe(`mw-checkout-fixture-user-${plan}-first`);
      // Resolve the emitted ID against explicit approved-price fixtures only.
      const selected = Object.values(checkoutPrices).find(price => price.id === form["line_items[0][price]"])!;
      expect([selected.currency, selected.unit_amount, selected.interval]).toEqual({
        plus_month: ["eur", 499, "month"], plus_year: ["eur", 3900, "year"], body_report: ["eur", 900, null],
      }[plan]);
      const id = JSON.parse(creation.responseBody).id as string;
      expect(id).toMatch(/^cs_/);
      const read = await stripe.checkout.sessions.retrieve(id);
      expect(read.object).toBe("checkout.session"); expect(read.id).toBe(id);
      const expired = await stripe.checkout.sessions.expire(id);
      expect(expired.object).toBe("checkout.session");
      // No claim about status transitions, amounts, payment or recovery URL values.
      expect(received.slice(1).map(r => [r.method, r.path, r.status])).toEqual([
        ["GET", `/v1/checkout/sessions/${id}`, 200], ["POST", `/v1/checkout/sessions/${id}/expire`, 200],
      ]);
    });
  }
});

it("exercises real list and price-read contracts without treating fixtures as account state", async () => {
  const subscriptions = await stripe.subscriptions.list({ customer: "cus_fixture", status: "all", limit: 100 });
  const sessions = await stripe.checkout.sessions.list({ customer: "cus_fixture", status: "open", limit: 100 });
  const recent = await stripe.checkout.sessions.list({ customer: "cus_fixture", limit: 1 });
  const price = await stripe.prices.retrieve(checkoutPrices.plus_month.id);
  expect([subscriptions.object, sessions.object, recent.object, price.object]).toEqual(["list", "list", "list", "price"]);
  expect(received.map(r => [r.method, r.path.split("?")[0], r.status])).toEqual([
    ["GET", "/v1/subscriptions", 200], ["GET", "/v1/checkout/sessions", 200],
    ["GET", "/v1/checkout/sessions", 200], ["GET", `/v1/prices/${checkoutPrices.plus_month.id}`, 200],
  ]);
  expect(Object.fromEntries(new URL(received[0].path, "http://127.0.0.1").searchParams)).toEqual({ customer: "cus_fixture", status: "all", limit: "100" });
  expect(Object.fromEntries(new URL(received[1].path, "http://127.0.0.1").searchParams)).toEqual({ customer: "cus_fixture", status: "open", limit: "100" });
  expect(Object.fromEntries(new URL(received[2].path, "http://127.0.0.1").searchParams)).toEqual({ customer: "cus_fixture", limit: "1" });
});

it.each([
  { unsupported_contract_field: "must fail" },
  { line_items: [{ price: "price_fixture_plus_month", quantity: "not-an-integer" }] },
])("fails on invalid wire schema %j", async invalid => {
  await expect(stripe.checkout.sessions.create({ mode: "subscription", ...invalid } as unknown as Stripe.Checkout.SessionCreateParams)).rejects.toMatchObject({ statusCode: 400, type: "StripeInvalidRequestError" });
  expect(received).toHaveLength(1); expect(received[0].status).toBe(400);
});

it("blocks non-loopback fetch and TCP before DNS or a request is emitted", async () => {
  await expect(fetch("https://example.invalid")).rejects.toThrow("Integration network blocked");
  expect(() => connect({ host: "example.invalid", port: 443 })).toThrow("Integration network blocked");
  expect(received).toHaveLength(0);
});
