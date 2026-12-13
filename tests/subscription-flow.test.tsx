// @vitest-environment jsdom
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { afterAuthPath, parseEntry } from "@/lib/entry";
import { ManageSubscriptionButton } from "@/components/ManageSubscriptionButton";
import en from "../src/messages/en.json";
import pt from "../src/messages/pt-PT.json";

const m = vi.hoisted(() => ({
  locale: "pt-PT",
  signedIn: true,
  user: {} as Record<string, unknown>,
  subscriptions: [] as {status: string}[],
  checkout: vi.fn(), portal: vi.fn(), purchase: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: m.locale, messages: m.locale === "en" ? en : pt, namespace: namespace as never }),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({children, href}: {children: ReactNode; href: string | { pathname: string; query: Record<string, string> }}) => {
    const path = typeof href === "string" ? href : href.pathname + "?" + new URLSearchParams(href.query);
    return <a href={(m.locale === "en" ? "/en" : "") + path}>{children}</a>;
  },
}));
vi.mock("next-auth/next", () => ({
  getServerSession: async () => m.signedIn ? { user: { id: m.user.id } } : null,
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    user: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === m.user.id ? { ...m.user } : null,
    },
    $executeRaw: vi.fn(),
  };
  return { prisma: {
    ...tx, purchase: { upsert: m.purchase },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  }};
});
vi.mock("@/lib/stripe", () => ({
  stripeConfigured: () => true, priceIdFor: () => "price_test", isSubscriptionPlan: () => true,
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
  params: Promise.resolve({ locale: m.locale }), searchParams: Promise.resolve({}),
}));
const subscribe = () => screen.getByRole("button", {name: "Assinar"});

beforeEach(() => {
  vi.clearAllMocks();
  m.locale = "pt-PT";
  m.signedIn = true;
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
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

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

for (const locale of ["pt-PT", "en"]) {
  const english = locale === "en";
  const resolve = english ? "Resolve payment" : "Regularizar pagamento";
  const login = english ? "Sign in again" : "Voltar a entrar";
  const manage = english ? "Manage your existing subscription" : "Gerir a subscrição existente";
  const retryMessage = english ? "Please try again." : "Tenta de novo.";
  const pricing = english ? en.pricing : pt.pricing;

  for (const status of ["incomplete", "unpaid", "past_due"]) {
    it.each([false, true])(`${locale} ${status}: expired portal session needs a new click (checkout 409: %s)`, async stale => {
      m.locale = locale;
      m.subscriptions = [{ status }];
      const subscription = { stripeSubscriptionId: "sub_test", stripeSubscriptionStatus: status };
      if (!stale) Object.assign(m.user, subscription);
      const initial = await page();
      if (stale) fireEvent.click(screen.getByRole("button", { name: pricing.subscribe }));
      const button = await screen.findByRole("button", { name: resolve });
      m.signedIn = false;
      fireEvent.click(button);
      fireEvent.click(button);
      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toMatch(english ? /session has expired/i : /sessão expirou/i);
      expect(screen.queryByRole("button", { name: resolve })).toBeNull();
      const link = screen.getByRole("link", { name: login });
      expect(link.getAttribute("href")).toBe((english ? "/en" : "") + "/login?next=%2Fprecos");
      const query = new URL((link as HTMLAnchorElement).href).searchParams;
      expect(afterAuthPath(parseEntry(Object.fromEntries(query)))).toBe("/precos");
      expect(screen.getByRole("button", { name: pricing.buyReport })).toBeDefined();
      expect(window.location.hash).toBe("");
      expect(m.portal).not.toHaveBeenCalled();

      initial.unmount();
      m.signedIn = true;
      // Exercise both a same-account return and a different signed-in customer.
      if (stale) m.user = { ...m.user, id: "u2", stripeCustomerId: "cus_current", ...subscription };
      await page();
      const retry = screen.getByRole("button", { name: resolve });
      expect(m.portal).not.toHaveBeenCalled();
      const responses = await Promise.all(vi.mocked(fetch).mock.results.map(result => result.value as Response));
      expect(responses.map(res => res.status)).toEqual(stale ? [200, 200, 409, 401] : [401]);
      fireEvent.click(retry);
      fireEvent.click(retry);
      await waitFor(() => expect(window.location.hash).toBe("#portal"));
      expect(m.portal).toHaveBeenCalledOnce();
      expect(m.portal).toHaveBeenCalledWith(expect.objectContaining({
        customer: stale ? "cus_current" : "cus_test",
      }));
      expect(new URL(m.portal.mock.calls[0][0].return_url).pathname).toBe(english ? "/en/settings" : "/settings");
      expect(m.checkout).not.toHaveBeenCalled();
      expect(m.purchase).not.toHaveBeenCalled();
      expect(m.user.plan).toBe("FREE");
      const calls = vi.mocked(fetch).mock.calls;
      expect(calls.map(([path]) => path)).toEqual([
        ...(stale ? ["/api/track/subscribe", "/api/track/subscribe", "/api/stripe/checkout"] : []),
        "/api/stripe/portal", "/api/stripe/portal",
      ]);
      if (stale) {
        expect(calls.slice(0, 2).map(([, init]) => init?.headers)).toEqual([
          { "X-Plus-Event": "view" }, { "X-Plus-Event": "click" },
        ]);
      }
    });
  }

  it.each(["active", "founder"])(`${locale}: a return as %s discards the payment action`, async state => {
    m.locale = locale;
    Object.assign(m.user, { stripeSubscriptionId: "sub_test", stripeSubscriptionStatus: "past_due" });
    const initial = await page();
    m.signedIn = false;
    fireEvent.click(screen.getByRole("button", { name: resolve }));
    await screen.findByRole("link", { name: login });
    initial.unmount();

    m.signedIn = true;
    if (state === "active") m.user.stripeSubscriptionStatus = "active";
    else m.user = { ...m.user, id: "friend", planSource: "founder" };
    const before = { ...m.user };
    await page();
    expect(screen.queryByRole("button", { name: resolve })).toBeNull();
    expect(screen.queryByRole("link", { name: login })).toBeNull();
    if (state === "active") {
      const button = screen.getByRole("button", { name: manage });
      m.signedIn = false;
      fireEvent.click(button);
      await screen.findByText(retryMessage);
      expect(screen.getByRole("button", { name: manage })).toBe(button);
      expect(screen.queryByRole("link", { name: login })).toBeNull();
    } else {
      expect(screen.getByText(pricing.founderTitle)).toBeDefined();
      expect(screen.queryByRole("button")).toBeNull();
      expect(screen.queryByText(pricing.plus.price)).toBeNull();
    }
    expect(fetch).toHaveBeenCalledTimes(state === "active" ? 2 : 1);
    expect(m.portal).not.toHaveBeenCalled();
    expect(m.checkout).not.toHaveBeenCalled();
    expect(m.purchase).not.toHaveBeenCalled();
    expect(m.user).toEqual(before);
  });

  it(`${locale}: portal 503 stays retryable without signing in`, async () => {
    m.locale = locale;
    Object.assign(m.user, { stripeSubscriptionId: "sub_test", stripeSubscriptionStatus: "unpaid" });
    await page();
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 503 }));
    fireEvent.click(screen.getByRole("button", { name: resolve }));
    await screen.findByText(retryMessage);
    expect(screen.queryByRole("link", { name: login })).toBeNull();
    expect(fetch).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: resolve }));
    await waitFor(() => expect(window.location.hash).toBe("#portal"));
    expect(m.portal).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
}

it("settings keeps its own error and button on portal 401", async () => {
  m.signedIn = false;
  render(<ManageSubscriptionButton locale="en" label="Billing" errorLabel="Billing error" />);
  fireEvent.click(screen.getByRole("button", { name: "Billing" }));
  await screen.findByText("Billing error");
  expect(screen.getByRole("button", { name: "Billing" })).toBeDefined();
  expect(screen.queryByRole("link")).toBeNull();
  expect(m.portal).not.toHaveBeenCalled();
});
