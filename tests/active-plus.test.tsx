// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import pt from "@/messages/pt-PT.json";
import en from "@/messages/en.json";

const m = vi.hoisted(() => ({
  locale: "pt-PT", user: {} as Record<string, unknown>,
  list: vi.fn(), retrieve: vi.fn(), create: vi.fn(), update: vi.fn(),
  count: vi.fn(), purchase: vi.fn(), lock: vi.fn(), stripe: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => createTranslator({
    locale: m.locale, messages: m.locale === "en" ? en : pt, namespace: namespace as never,
  }),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({children, href}: {children: ReactNode; href: string}) =>
    <a href={(m.locale === "en" ? "/en" : "") + href}>{children}</a>,
}));
vi.mock("next-auth/next", () => ({ getServerSession: async () => ({ user: { id: "u1" } }) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    $executeRaw: m.lock,
    user: {
      findUnique: async ({where}: {where: Record<string, unknown>}) =>
        Object.entries(where).every(([key, value]) => m.user[key] === value) ? {...m.user} : null,
      update: m.update,
    },
    purchase: { upsert: m.purchase }, metricCounter: { upsert: m.count },
  };
  return { prisma: { ...tx, $transaction: (run: (db: typeof tx) => unknown) => run(tx) } };
});
vi.mock("@/lib/stripe", async original => ({
  ...await original<typeof import("@/lib/stripe")>(),
  stripeConfigured: () => true, priceIdFor: () => "price_fixture", getStripe: m.stripe,
}));

const { default: Pricing } = await import("@/app/[locale]/precos/page");
const { POST: checkout } = await import("@/app/api/stripe/checkout/route");
const { POST: track } = await import("@/app/api/track/subscribe/route");
const page = async () => render(await Pricing({
  params: Promise.resolve({locale: m.locale}), searchParams: Promise.resolve({}),
}));
const active = (plan: string) => ({
  id: "sub_plus", status: "active", customer: "cus_one", created: 1800000000,
  metadata: {userId: "u1", plan},
  items: {data: [{current_period_end: plan === "plus_month" ? 1802592000 : 1831536000}]},
});

beforeEach(() => {
  vi.resetAllMocks();
  m.locale = "pt-PT";
  m.user = {id: "u1", email: "person@fixture.invalid", createdAt: new Date("2026-12-10"),
    plan: "FREE", planSource: null, stripeCustomerId: "cus_one"};
  m.update.mockImplementation(async ({where, data}) => {
    expect(where.id).toBe("u1");
    return {...Object.assign(m.user, data)};
  });
  m.stripe.mockReturnValue({
    subscriptions: {list: m.list, retrieve: m.retrieve},
    checkout: {sessions: {list: () => Object.assign([], {data: []}), create: m.create}},
  });
  vi.stubGlobal("fetch", vi.fn(async (path: string, init: RequestInit) => {
    const req = new Request("http://localhost" + path, init);
    if (path === "/api/stripe/checkout") return checkout(req);
    if (path === "/api/track/subscribe") return track(req);
    throw new Error(path);
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

for (const [locale, subscribe, open, manage, prefix] of [
  ["pt-PT", "Assinar", "Abrir o Mindwink", "Gerir a subscrição existente", ""],
  ["en", "Subscribe", "Open Mindwink", "Manage your existing subscription", "/en"],
]) {
  it.each(["plus_month", "plus_year"])(locale + " restores %s without a return URL, despite the opposite click", async plan => {
    m.locale = locale;
    const sub = active(plan);
    m.list.mockReturnValue([{status: "canceled"}, sub]);
    m.retrieve.mockResolvedValue(sub);
    await page();
    const buttons = screen.getAllByRole("button", {name: new RegExp(subscribe)});
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[plan === "plus_month" ? 1 : 0]);
    fireEvent.click(buttons[plan === "plus_month" ? 0 : 1]); // blocked while pending
    await screen.findByRole("button", {name: manage});
    expect(m.list).toHaveBeenCalledOnce();
    expect(m.retrieve).toHaveBeenCalledWith(sub.id);
    expect(m.user).toMatchObject({
      plan: "PLUS", planSource: "stripe", stripeSubscriptionId: sub.id,
      stripeSubscriptionStatus: "active", planRenewsAt: new Date(sub.items.data[0].current_period_end * 1000),
    });
    expect(screen.getByRole("link", {name: open}).getAttribute("href")).toBe(prefix + "/today");
    expect(screen.queryByText(/Payment confirmed|Pagamento confirmado/)).toBeNull();
    cleanup();
    await page();
    expect(screen.queryByRole("button", {name: new RegExp(subscribe)})).toBeNull();
    expect(screen.getByRole("button", {name: manage})).toBeTruthy();
    expect(m.count.mock.calls.map(([args]) => args.create.key)).toEqual(["plus_free_view", "plus_free_click"]);
    expect(m.create).not.toHaveBeenCalled();
    expect(m.purchase).not.toHaveBeenCalled();
  });
}

function post(plan = "plus_month") {
  return checkout(new Request("http://localhost/api/stripe/checkout", {
    method: "POST", body: JSON.stringify({plan, locale: m.locale}),
  }));
}

const valid = active("plus_year");
it.each([
  ["customer", {customer: "cus_other"}],
  ["owner", {metadata: {...valid.metadata, userId: "u2"}}],
  ["missing owner", {metadata: {plan: "plus_month"}}],
  ["missing plan", {metadata: {userId: "u1"}}],
  ["other product", {metadata: {...valid.metadata, plan: "body_month"}}],
  ["missing ID", {id: ""}],
  ["missing creation time", {created: undefined}],
  ["trial", {status: "trialing"}],
  ["paused", {status: "paused"}],
  ["unpaid", {status: "unpaid"}],
] as const)("does not recover ambiguous or ineligible subscriptions (%s)", async (_, change) => {
  m.list.mockReturnValue([{...valid, ...change}]);
  m.retrieve.mockResolvedValue(valid);
  const response = await post();
  expect(response.status).toBe(409);
  expect(await response.json()).not.toHaveProperty("plusRecovered");
  expect(m.retrieve).not.toHaveBeenCalled();
  expect(m.update).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
});

it.each([
  ["another subscription", {...valid, id: "sub_two"}],
  ["another customer", {...valid, customer: "cus_other"}],
  ["another owner", {...valid, metadata: {...valid.metadata, userId: "u2"}}],
  ["another plan", active("plus_month")],
  ["no longer active", {...valid, status: "canceled"}],
  ["Stripe unavailable", null],
] as const)("keeps only management when confirmation fails (%s)", async (_, detail) => {
  m.list.mockReturnValue([valid]);
  if (detail) m.retrieve.mockResolvedValue(detail);
  else m.retrieve.mockRejectedValue(new Error("offline"));
  await page();
  fireEvent.click(screen.getByRole("button", {name: "Assinar"}));
  await screen.findByRole("button", {name: "Gerir a subscrição existente"});
  expect(m.retrieve).toHaveBeenCalledWith(valid.id);
  expect(screen.queryByRole("link", {name: "Abrir o Mindwink"})).toBeNull();
  expect(m.update).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
});

it("refuses two live subscriptions even across pages", async () => {
  m.list.mockReturnValue({async *[Symbol.asyncIterator]() {
    yield valid;
    yield {...valid, id: "sub_two"};
  }});
  m.retrieve.mockResolvedValue(valid);
  expect((await post()).status).toBe(409);
  expect(m.update).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
});

it("does not recover or start checkout after incomplete pagination", async () => {
  m.list.mockReturnValue({async *[Symbol.asyncIterator]() {
    yield valid;
    throw new Error("offline");
  }});
  expect((await post()).status).toBe(503);
  expect(m.update).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
});

it("respects a terminal event even when Stripe returns active", async () => {
  Object.assign(m.user, {stripeSubscriptionId: valid.id, stripeSubscriptionStatus: "canceled"});
  m.list.mockReturnValue([valid]);
  m.retrieve.mockResolvedValue(valid);
  const res = await post();
  expect(res.status).toBe(409);
  expect(await res.json()).not.toHaveProperty("plusRecovered");
  expect(m.lock.mock.calls.map(([, key]) => key)).toEqual(["u1", "stripe-sync:cus_one"]);
  expect(m.update).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
});

it("aborts the transaction when a write cannot be confirmed on the same account", async () => {
  m.list.mockReturnValue([valid]);
  m.retrieve.mockResolvedValue(valid);
  m.update.mockImplementationOnce(async ({data}) => ({...m.user, ...data}));
  await expect(post()).rejects.toThrow("plus_sync_not_confirmed");
  expect(m.user.plan).toBe("FREE");
  expect(m.create).not.toHaveBeenCalled();
});

it("excludes founders from offers, counting, Stripe and writes", async () => {
  m.user.planSource = "founder";
  await page();
  expect(screen.queryByRole("button")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
  expect((await post()).status).toBe(409);
  expect(m.stripe).not.toHaveBeenCalled();
  expect(m.count).not.toHaveBeenCalled();
  expect(m.update).not.toHaveBeenCalled();
});

it("keeps the one-off report independent of any Plus recovery", async () => {
  m.create.mockResolvedValue({url: "#report"});
  expect((await post("body_report")).status).toBe(200);
  expect(m.create).toHaveBeenCalledWith(expect.objectContaining({mode: "payment"}), expect.anything());
  expect(m.list).not.toHaveBeenCalled();
  expect(m.update).not.toHaveBeenCalled();
  expect(m.count).not.toHaveBeenCalled();
});
