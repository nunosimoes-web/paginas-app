// @vitest-environment jsdom
import type Stripe from "stripe";
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt-PT.json";
import en from "@/messages/en.json";
import { handleCheckoutCompleted, handleSubscriptionChanged } from "@/lib/stripe-sync";
import { hasPlusAccess, type PlanContext } from "@/lib/plan";
import Pricing from "@/app/[locale]/precos/page";

const m = vi.hoisted(() => ({
  locale: "pt-PT", currentUser: vi.fn(), signIn: vi.fn(), navigate: vi.fn(),
  session: vi.fn(), subscription: vi.fn(), create: vi.fn(), update: vi.fn(), purchase: vi.fn(),
  user: {} as PlanContext & Record<string, unknown>,
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => createTranslator({
    messages: m.locale === "en" ? en : pt, locale: m.locale, namespace: "pricing",
  }),
}));
vi.mock("next-auth/react", () => ({ signIn: m.signIn }));
vi.mock("@/lib/session", () => ({ getCurrentUser: m.currentUser }));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string | { pathname: string; query: Record<string, string> }; children: ReactNode }) => {
    const path = typeof href === "string" ? href : href.pathname + "?" + new URLSearchParams(href.query);
    return <a href={(m.locale === "en" ? "/en" : "") + path}>{children}</a>;
  },
}));
vi.mock("@/lib/stripe", () => ({
  stripeConfigured: () => true,
  getStripe: () => ({
    checkout: { sessions: { retrieve: m.session, create: m.create } },
    subscriptions: { retrieve: m.subscription },
  }),
}));
vi.mock("@/lib/prisma", () => {
  const tx = { user: { findUnique: async () => ({ ...m.user }), update: m.update }, $executeRaw: vi.fn() };
  return { prisma: {
    ...tx, purchase: { upsert: m.purchase },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  }};
});

const query = { status: "ok", session_id: "cs_test_return123" };
const paid = {
  id: query.session_id, mode: "subscription", status: "complete", payment_status: "paid",
  subscription: "sub_return", customer: "cus_return", created: 100,
  metadata: { userId: "buyer", plan: "plus_month" },
} satisfies Partial<Stripe.Checkout.Session>;
type Query = Record<string, string | string[]>;

describe.each(["pt-PT", "en"])("checkout login in %s", locale => {
  const messages = locale === "en" ? en : pt;
  const prefix = locale === "en" ? "/en" : "";
  const open = locale === "en" ? "Open Mindwink" : "Abrir o Mindwink";
  const confirmed = locale === "en" ? /Payment confirmed/ : /Pagamento confirmado/;
  const login = () => screen.getByRole("button", { name: messages.auth.submitSignIn });

  async function visit(params: Query) {
    cleanup();
    const page = await Pricing({ params: Promise.resolve({ locale }), searchParams: Promise.resolve(params) });
    render(<NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">{page}</NextIntlClientProvider>);
  }

  beforeEach(() => {
    vi.resetAllMocks();
    m.locale = locale;
    m.user = { id: "buyer", plan: "FREE", planSource: null };
    m.currentUser.mockResolvedValue(null);
    m.update.mockImplementation(async ({ data }) => Object.assign(m.user, data));
    m.session.mockResolvedValue(paid);
    m.signIn.mockResolvedValue({ ok: true, error: null });
    // jsdom cannot follow a full navigation. Capture the actual AuthForm destination.
    vi.stubGlobal("window", new Proxy(window, {
      get: (target, key) => key === "location" ? { assign: m.navigate } : Reflect.get(target, key),
    }));
    vi.stubGlobal("fetch", vi.fn(async () => new Response()));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    expect(m.create).not.toHaveBeenCalled();
  });

  function submit() {
    fireEvent.change(screen.getByLabelText(messages.auth.email), { target: { value: "buyer@example.invalid" } });
    fireEvent.change(screen.getByLabelText(messages.auth.password), { target: { value: crypto.randomUUID() } });
    fireEvent.click(login());
  }

  async function signInAndReturn(params = query) {
    await visit({ ...params, next: "//example.invalid", callbackUrl: "https://example.invalid", plan: "plus_year" });
    submit();
    await waitFor(() => expect(m.navigate).toHaveBeenCalledOnce());
    expect(m.signIn).toHaveBeenCalledWith("credentials", expect.objectContaining({ redirect: false, callbackUrl: "/" }));
    expect(m.session).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    const destination = m.navigate.mock.calls[0][0];
    expect(destination).toBe(prefix + "/precos?" + new URLSearchParams(params));
    m.currentUser.mockImplementation(async () => ({ ...m.user }));
    const returned = Object.fromEntries(new URL(destination, "http://localhost").searchParams);
    await visit(returned);
    return returned;
  }

  it("asks the buyer to sign in without another offer or Stripe lookup", async () => {
    await visit(query);
    expect(login()).toBeTruthy();
    expect(screen.getByText(messages.pricing.purchaseSignIn)).toBeTruthy();
    expect(screen.queryByText(confirmed)).toBeNull();
    expect(screen.queryByText(open)).toBeNull();
    expect(screen.queryByText(messages.pricing.subscribe)).toBeNull();
    expect(screen.queryByRole("link", { name: messages.pricing.buyReport })).toBeNull();
    expect(document.querySelector('a[href*="/register"]')).toBeNull();
    expect(m.session).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["plus_month", "plus_year"])("recovers %s before the webhook and tolerates replay", async plan => {
    const metadata = { ...paid.metadata, plan };
    const session: Partial<Stripe.Checkout.Session> = { ...paid, metadata };
    const sub: Partial<Stripe.Subscription> = { id: paid.subscription, customer: paid.customer, metadata, status: "active", created: 101 };
    m.session.mockResolvedValue(session);
    m.subscription.mockResolvedValue(sub);

    const returned = await signInAndReturn();
    expect(m.session).toHaveBeenCalledWith(paid.id);
    expect(m.subscription).toHaveBeenCalledWith(sub.id);
    expect(hasPlusAccess(m.user)).toBe(true);
    expect(screen.getByText(confirmed)).toBeTruthy();
    expect(screen.getByRole("link", { name: open }).getAttribute("href")).toBe(prefix + "/today");
    expect(screen.queryByText(messages.pricing.subscribe)).toBeNull();
    const saved = { ...m.user, stripeSubscriptionEventAt: expect.any(Date) };
    expect(saved).toMatchObject({ plan: "PLUS", planSource: "stripe", stripeSubscriptionId: sub.id, stripeSubscriptionStatus: "active" });

    await visit(returned);
    await handleCheckoutCompleted(session as Stripe.Checkout.Session);
    await handleSubscriptionChanged(sub as Stripe.Subscription, { eventCreated: 102 });
    expect(m.user).toMatchObject(saved);
    expect(m.purchase).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: locale === "en" ? "Manage your existing subscription" : "Gerir a subscrição existente" })).toBeTruthy();
  });

  it("keeps a failed sign-in on the form without verification", async () => {
    m.signIn.mockResolvedValue({ ok: false, error: "CredentialsSignin" });
    await visit(query);
    submit();
    expect((await screen.findByRole("alert")).textContent).toBe(messages.auth.errorInvalid);
    expect(m.navigate).not.toHaveBeenCalled();
    expect(m.session).not.toHaveBeenCalled();
    expect(m.update).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([{ metadata: { ...paid.metadata, userId: "another" } }, { status: "open" }, { payment_status: "unpaid" }])(
    "rejects %j after sign-in", async fields => {
      m.session.mockResolvedValue({ ...paid, ...fields });
      await signInAndReturn();
      expect(m.session).toHaveBeenCalledOnce();
      expect(m.subscription).not.toHaveBeenCalled();
      expect(m.update).not.toHaveBeenCalled();
      expect(m.purchase).not.toHaveBeenCalled();
      expect(screen.queryByText(confirmed)).toBeNull();
      expect(screen.queryByText(open)).toBeNull();
    },
  );

  it.each<Query>([
    {}, { status: "ok" }, { session_id: paid.id }, { ...query, status: "cancel" },
    { ...query, status: ["ok", "ok"] }, { ...query, session_id: [paid.id, paid.id] },
    { ...query, session_id: "cs_test_" }, { ...query, session_id: "cs_other_123" },
    { ...query, session_id: paid.id + "&next=//example.invalid" },
  ])("preserves normal registration for %j", async params => {
    await visit(params);
    expect(screen.queryByRole("button", { name: messages.auth.submitSignIn })).toBeNull();
    expect(screen.getByRole("link", { name: messages.pricing.subscribe }).getAttribute("href"))
      .toBe(prefix + "/register?next=%2Fprecos");
    expect(screen.queryByText(confirmed)).toBeNull();
    expect(m.session).not.toHaveBeenCalled();
  });

  it("does not show offers, count, sync or modify a founder", async () => {
    m.user.planSource = "founder";
    const original = { ...m.user };
    await signInAndReturn();
    expect(document.body.textContent).not.toMatch(/€|Assinar|Subscribe|Plus/);
    expect(screen.queryByText(confirmed)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(m.session).not.toHaveBeenCalled();
    expect(m.subscription).not.toHaveBeenCalled();
    expect(m.update).not.toHaveBeenCalled();
    expect(m.purchase).not.toHaveBeenCalled();
    expect(m.user).toEqual(original);
  });

  it("recovers a one-off report without adding a subscription", async () => {
    const id = "cs_live_report123";
    m.session.mockResolvedValue({ ...paid, id, mode: "payment", subscription: null, metadata: { userId: "buyer", plan: "body_report" } });
    await signInAndReturn({ ...query, session_id: id });
    expect(m.session).toHaveBeenCalledWith(id);
    expect(m.purchase).toHaveBeenCalledWith(expect.objectContaining({ where: { stripeSessionId: id } }));
    expect(m.subscription).not.toHaveBeenCalled();
    expect(m.user.plan).toBe("FREE");
    expect(screen.getByText(confirmed)).toBeTruthy();
    expect(screen.getByRole("button", { name: messages.pricing.subscribe })).toBeTruthy();
  });

  it("does not log the checkout reference on a Stripe failure", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.session.mockRejectedValue(new Error(paid.id));
    await signInAndReturn();
    expect(log.mock.calls.flat().map(String).join()).not.toContain(paid.id);
    expect(screen.queryByText(confirmed)).toBeNull();
  });
});
