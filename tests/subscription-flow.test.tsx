// @vitest-environment jsdom
import { afterAuthPath, parseEntry } from "@/lib/entry";
import { getPathname } from "@/i18n/navigation";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../src/messages/en.json";
import pt from "../src/messages/pt-PT.json";

const m = vi.hoisted(() => ({
  signedIn: true,
  locale: "pt-PT" as "pt-PT" | "en",
  count: vi.fn(), getStripe: vi.fn(), request: vi.fn<(req: Request) => Promise<Response>>(),
  configured: true,
  user: {} as Record<string, unknown>,
  subscriptions: [] as {status: string}[],
  checkout: vi.fn(), portal: vi.fn(), purchase: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: m.locale, messages: m.locale === "en" ? en : pt, namespace: namespace as never }),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("next-auth/next", () => ({ getServerSession: async () => m.signedIn ? {user: {id: m.user.id}} : null }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/prisma", () => {
  const tx = { user: { findUnique: async () => ({ ...m.user }) }, $executeRaw: vi.fn() };
  return { prisma: {
    ...tx, metricCounter: { upsert: m.count }, purchase: { upsert: m.purchase },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  }};
});
vi.mock("@/lib/stripe", () => ({
  stripeConfigured: () => m.configured, priceIdFor: () => "price_test", isSubscriptionPlan: () => true,
  getStripe: m.getStripe,
}));

const { POST: track } = await import("../src/app/api/track/subscribe/route");
const { default: Pricing } = await import("../src/app/[locale]/precos/page");
const { POST: checkout } = await import("../src/app/api/stripe/checkout/route");
const { POST: portal } = await import("../src/app/api/stripe/portal/route");
const { handleCheckoutCompleted } = await import("../src/lib/stripe-sync");
async function page(locale: typeof m.locale = "pt-PT") {
  m.locale = locale;
  const content = await Pricing({ params: Promise.resolve({locale}), searchParams: Promise.resolve({}) });
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : pt}>
      {content}
    </NextIntlClientProvider>,
  );
}
const subscribe = () => screen.getByRole("button", {name: "Assinar"});

beforeEach(() => {
  vi.clearAllMocks();
  m.signedIn = true;
  m.user = {createdAt: new Date("2026-12-01"), id: "u1", plan: "FREE", planSource: null, stripeCustomerId: "cus_test"};
  m.subscriptions = [];
  m.configured = true;
  m.request.mockImplementation(req => checkout(req.clone()));
  m.getStripe.mockReturnValue({
    subscriptions: { list: () => m.subscriptions },
    billingPortal: { sessions: { create: m.portal } },
    checkout: { sessions: {
      list: () => Object.assign([], { data: [] }), create: m.checkout,
    }},
  });
  // Local fragments let the real buttons navigate without leaving jsdom.
  window.location.hash = "";
  m.portal.mockResolvedValue({url: "#portal"});
  m.checkout.mockResolvedValue({url: "#checkout"});
  vi.stubGlobal("fetch", vi.fn(async (path: string, init: RequestInit) => {
    const req = new Request("http://localhost" + path, init);
    if (path === "/api/stripe/portal") return portal(req);
    if (path === "/api/stripe/checkout") return m.request(req);
    if (path === "/api/track/subscribe") return track(req);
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

for (const [locale, messages, prefix] of [["pt-PT", pt, ""], ["en", en, "/en"]] as const) {
  const { subscribe, buyReport } = messages.pricing;
  const button = (plan: string) => screen.getByRole("button", {
    name: plan === "plus_month" ? subscribe : new RegExp("^" + subscribe + " · "),
  });

  it.each(["plus_month", "plus_year"])(locale + " %s requires a fresh click after session expiry", async plan => {
    const first = await page(locale);
    m.signedIn = false;
    fireEvent.click(button(plan));
    const alert = await screen.findByRole("alert");
    expect(m.request).toHaveBeenCalledOnce();
    expect(await m.request.mock.results[0].value).toMatchObject({status: 401});
    expect(await m.request.mock.calls[0][0].json()).toEqual({plan, locale});
    expect(m.getStripe).not.toHaveBeenCalled();
    expect(m.count).toHaveBeenCalledTimes(2);
    expect(alert.textContent).toContain(locale === "en" ? "Your session has expired" : "A tua sessão terminou");
    expect(screen.queryByRole("button", {name: new RegExp(subscribe)})).toBeNull();
    expect(screen.getByRole("button", {name: buyReport})).toBeDefined();

    const login = screen.getByRole<HTMLAnchorElement>("link", {name: messages.nav.signIn});
    expect(login.getAttribute("href")).toBe(prefix + "/login?next=%2Fprecos");
    login.addEventListener("click", event => event.preventDefault());
    fireEvent.click(login);
    first.unmount();
    const entry = parseEntry(Object.fromEntries(new URL(login.href).searchParams));
    expect(getPathname({ locale, href: afterAuthPath(entry) })).toBe(prefix + "/precos");
    m.signedIn = true;
    await page(locale);
    expect(fetch).toHaveBeenCalledTimes(4);
    await waitFor(() => expect(m.count).toHaveBeenCalledTimes(3));
    expect(m.getStripe).not.toHaveBeenCalled();

    const chosen = plan === "plus_month" ? "plus_year" : "plus_month";
    fireEvent.click(button(chosen));
    await waitFor(() => expect(window.location.hash).toBe("#checkout"));
    expect(fetch).toHaveBeenCalledTimes(6);
    expect(m.request).toHaveBeenCalledTimes(2);
    expect(m.request.mock.calls[1][0].method).toBe("POST");
    expect(await m.request.mock.calls[1][0].json()).toEqual({plan: chosen, locale});
    expect(m.count).toHaveBeenCalledTimes(4);
    expect(m.checkout).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      metadata: {userId: "u1", plan: chosen},
    }), expect.anything());
  });

  it(locale + " rechecks the returning account and excludes founders", async () => {
    const first = await page(locale);
    m.signedIn = false;
    fireEvent.click(button("plus_year"));
    await screen.findByRole("link", {name: messages.nav.signIn});
    first.unmount();
    vi.clearAllMocks();
    m.signedIn = true;
    m.user = { ...m.user, id: "friend", planSource: "founder" };
    await page(locale);
    expect(screen.getByText(messages.pricing.founderTitle)).toBeDefined();
    expect(screen.queryByText(messages.pricing.plus.price)).toBeNull();
    expect(screen.queryByText(buyReport)).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(m.count).not.toHaveBeenCalled();
    expect(m.request).not.toHaveBeenCalled();
    expect(m.getStripe).not.toHaveBeenCalled();
  });

  it(locale + " keeps registration for first-time visitors", async () => {
    m.signedIn = false;
    await page(locale);
    const register = screen.getByRole("link", {name: subscribe});
    expect(register.getAttribute("href")).toBe(prefix + "/register?next=%2Fprecos");
    register.addEventListener("click", event => event.preventDefault());
    fireEvent.click(register);
    await waitFor(() => expect(m.count).toHaveBeenCalledTimes(2));
    expect(m.request).not.toHaveBeenCalled();
  });

  it.each([401, 503])(locale + " keeps the generic retry for a report or server error (%i)", async status => {
    await page(locale);
    if (status === 401) m.signedIn = false;
    else m.configured = false;
    fireEvent.click(screen.getByRole("button", {name: status === 401 ? buyReport : subscribe}));
    const alert = await screen.findByRole("alert");
    expect(await m.request.mock.results[0].value).toMatchObject({status});
    expect(alert.textContent).toBe(locale === "en" ? "Please try again." : "Tenta de novo.");
    expect(screen.getByRole("button", {name: buyReport})).toBeDefined();
    expect(button("plus_month")).toBeDefined();
    expect(button("plus_year")).toBeDefined();
    expect(m.getStripe).not.toHaveBeenCalled();
  });
}

it("a subscription activated during sign-in replaces both Plus choices on return", async () => {
  const first = await page();
  m.signedIn = false;
  fireEvent.click(subscribe());
  await screen.findByRole("link", {name: pt.nav.signIn});
  first.unmount();
  m.signedIn = true;
  Object.assign(m.user, {stripeSubscriptionId: "sub_new", stripeSubscriptionStatus: "active"});
  await page();
  expect(screen.getByRole("button", {name: "Gerir a subscrição existente"})).toBeDefined();
  expect(screen.queryByRole("button", {name: /Assinar/})).toBeNull();
  expect(m.count).toHaveBeenCalledTimes(2);
  expect(m.request).toHaveBeenCalledOnce();
  expect(m.getStripe).not.toHaveBeenCalled();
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
