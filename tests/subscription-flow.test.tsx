// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";

const m = vi.hoisted(() => ({
  user: {} as Record<string, unknown>,
  subscriptions: [] as {status: string}[],
  checkout: vi.fn(), portal: vi.fn(), purchase: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({children, href}: {children: ReactNode; href: string}) => <a href={href}>{children}</a>,
}));
vi.mock("next-auth/next", () => ({ getServerSession: async () => ({user: {id: "u1"}}) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => {
  const tx = { user: { findUnique: async () => ({ ...m.user }) }, $executeRaw: vi.fn() };
  return { prisma: {
    ...tx, purchase: { upsert: m.purchase },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  }};
});
vi.mock("@/lib/stripe", async () => ({
  ...await vi.importActual<typeof import("../src/lib/stripe")>("@/lib/stripe"),
  stripeConfigured: () => true,
  getStripe: () => ({
    subscriptions: { list: () => m.subscriptions },
    billingPortal: { sessions: { create: m.portal } },
    checkout: { sessions: {
      list: () => Object.assign([], { data: [] }), create: m.checkout,
    }},
  }),
}));

const { default: Pricing } = await import("../src/app/[locale]/precos/page");
const { POST: checkout } = await import("../src/app/api/stripe/checkout/route");
const { POST: portal } = await import("../src/app/api/stripe/portal/route");
const { handleCheckoutCompleted } = await import("../src/lib/stripe-sync");
const page = async () => render(await Pricing({
  params: Promise.resolve({locale: "pt-PT"}), searchParams: Promise.resolve({}),
}));
const subscribe = () => screen.getByRole("button", {name: "Assinar"});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("STRIPE_PRICE_PLUS_MONTH", "price_month");
  vi.stubEnv("STRIPE_PRICE_PLUS_YEAR", "price_year");
  m.user = {id: "u1", plan: "FREE", planSource: null, stripeCustomerId: "cus_test"};
  m.subscriptions = [];
  // Local fragments let the real buttons navigate without leaving jsdom.
  window.location.hash = "";
  m.portal.mockResolvedValue({url: "#portal"});
  m.checkout.mockResolvedValue({url: "#checkout"});
  vi.stubGlobal("fetch", vi.fn(async (path: string, init: RequestInit) => {
    const req = new Request("http://localhost" + path, init);
    if (path === "/api/stripe/portal") return portal(req);
    if (path === "/api/stripe/checkout") return checkout(req);
    if (path === "/api/track/subscribe") return new Response();
    throw new Error(path);
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

for (const [status, label] of [
  ["unpaid", "Regularizar pagamento"],
  ["incomplete", "Regularizar pagamento"],
  ["paused", "Gerir a subscrição existente"],
]) {
  it.each([false, true])(`${status} opens the portal without a duplicate (stale page: %s)`, async stale => {
    m.subscriptions = [{status}];
    if (!stale) Object.assign(m.user, {stripeSubscriptionId: "sub_test", stripeSubscriptionStatus: status});
    await page();
    if (stale) fireEvent.click(subscribe());
    const button = await screen.findByRole("button", {name: label});
    expect(screen.queryByRole("button", {name: /Assinar/})).toBeNull();
    if (!stale) expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(button);
    await waitFor(() => expect(window.location.hash).toBe("#portal"));
    expect(m.portal).toHaveBeenCalledWith(expect.objectContaining({customer: "cus_test"}));
    expect(m.checkout).not.toHaveBeenCalled();
  });
}

it("a confirmed report alone still lets its buyer start Plus", async () => {
  await handleCheckoutCompleted({
    id: "cs_test_report", customer: "cus_test", mode: "payment", payment_status: "paid",
    metadata: {userId: "u1", plan: "body_report"},
  } as never);
  expect(m.purchase).toHaveBeenCalledOnce();
  await page();
  fireEvent.click(subscribe());
  await waitFor(() => expect(window.location.hash).toBe("#checkout"));
  expect(m.checkout).toHaveBeenCalledWith(expect.objectContaining({
    mode: "subscription", customer: "cus_test", metadata: {userId: "u1", plan: "plus_month"},
  }), expect.anything());
  expect(m.portal).not.toHaveBeenCalled();
});

it("shows only available plans and records one Plus offer and click", async () => {
  await page();
  expect(screen.queryByText("Terapeuta Pro")).toBeNull();
  expect(screen.queryByText("Em breve")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith("/api/track/subscribe",expect.objectContaining({headers:{"X-Plus-Event":"view"}}));
  fireEvent.click(subscribe());
  await waitFor(() => expect(window.location.hash).toBe("#checkout"));
  expect(fetch).toHaveBeenCalledWith("/api/track/subscribe",expect.objectContaining({headers:{"X-Plus-Event":"click"}}));
});

it("does not attribute a standalone report click to Plus", async () => {
  await page();
  const post = vi.fn(async () => Response.json({url:"#report"}));
  vi.stubGlobal("fetch", post);
  fireEvent.click(screen.getByRole("button", {name: "Comprar relatório"}));
  await waitFor(() => expect(window.location.hash).toBe("#report"));
  expect(post).toHaveBeenCalledOnce();
  expect(post).toHaveBeenCalledWith("/api/stripe/checkout",expect.anything());
});

it.each([
  ["Assinar", "plus_month", "price_month"],
  ["Assinar · anual", "plus_year", "price_year"],
])("%s uses its configured Plus price", async (label, plan, price) => {
  await page();
  fireEvent.click(screen.getByRole("button", { name: label }));
  await waitFor(() => expect(window.location.hash).toBe("#checkout"));
  expect(m.checkout).toHaveBeenCalledOnce();
  expect(m.checkout).toHaveBeenCalledWith(expect.objectContaining({
    mode: "subscription", metadata: { userId: "u1", plan },
    line_items: [{ price, quantity: 1 }],
  }), expect.anything());
});
