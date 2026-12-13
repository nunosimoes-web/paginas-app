// @vitest-environment jsdom
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import pt from "@/messages/pt-PT.json";
import en from "@/messages/en.json";
import Pricing from "@/app/[locale]/precos/page";

const m = vi.hoisted(() => ({
  locale: "pt-PT",
  user: {} as Record<string, unknown>,
  currentUser: vi.fn(), update: vi.fn(), purchase: vi.fn(),
  session: vi.fn(), subscription: vi.fn(), create: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => createTranslator({
    locale: m.locale, messages: m.locale === "en" ? en : pt, namespace: "pricing",
  }),
}));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) =>
    <a href={(m.locale === "en" ? "/en" : "") + href}>{children}</a>,
}));
vi.mock("@/lib/session", () => ({ getCurrentUser: m.currentUser }));
vi.mock("@/lib/prisma", () => {
  const tx = { user: { findUnique: async () => ({ ...m.user }), update: m.update }, $executeRaw: vi.fn() };
  return { prisma: {
    ...tx, purchase: { upsert: m.purchase },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  }};
});
vi.mock("@/lib/stripe", () => ({
  stripeConfigured: () => true,
  getStripe: () => ({
    checkout: { sessions: { retrieve: m.session, create: m.create } },
    subscriptions: { retrieve: m.subscription },
  }),
}));

const query = { status: "ok", session_id: "cs_test_return" };
const paid = {
  id: query.session_id, mode: "subscription", status: "complete", payment_status: "paid",
  subscription: "sub_return", customer: "cus_return", created: 100,
  metadata: { userId: "u1", plan: "plus_month" },
};

async function page(searchParams: Record<string, string> = query) {
  const view = await Pricing({ params: Promise.resolve({ locale: m.locale }), searchParams: Promise.resolve(searchParams) });
  const html = renderToStaticMarkup(view);
  return new DOMParser().parseFromString(html, "text/html");
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", vi.fn());
  m.user = { id: "u1", plan: "FREE", planSource: null };
  // Each read returns a snapshot, so a write cannot mutate the first read.
  m.currentUser.mockImplementation(async () => ({ ...m.user }));
  m.update.mockImplementation(async ({ data }) => Object.assign(m.user, data));
  m.session.mockResolvedValue(paid);
  m.subscription.mockResolvedValue({
    id: paid.subscription, customer: paid.customer, metadata: paid.metadata, status: "active", created: 101,
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

describe.each(["pt-PT", "en"])("checkout return in %s", locale => {
  const english = locale === "en";
  const prefix = english ? "/en" : "";
  const open = english ? "Open Mindwink" : "Abrir o Mindwink";
  const manage = english ? "Manage your existing subscription" : "Gerir a subscrição existente";
  const confirmed = english ? "Payment confirmed" : "Pagamento confirmado";
  const subscribe = english ? "Subscribe" : "Assinar";
  const retry = english ? "Check again" : "Verificar novamente";
  const report = english ? "Buy report" : "Comprar relatório";
  const buttons = (doc: Document) => Array.from(doc.querySelectorAll("button"), b => b.textContent);
  const subscriptions = (doc: Document) => buttons(doc).filter(label => label?.startsWith(subscribe));

  beforeEach(() => { m.locale = locale; });
  afterEach(() => {
    expect(m.create).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  function retryQuery(doc: Document) {
    const link = Array.from(doc.links).find(a => a.textContent === retry);
    const base = `http://localhost${prefix}/precos`;
    expect(link).toBeDefined();
    const url = new URL(link!.getAttribute("href")!, base);
    expect(url.href).toBe(base + "?" + new URLSearchParams(query));
    return Object.fromEntries(url.searchParams);
  }

  it.each(["plus_month", "plus_year"])("%s shows saved access when subscription lookup fails", async plan => {
    const metadata = { userId: "u1", plan };
    m.session.mockResolvedValue({ ...paid, metadata });
    m.subscription.mockRejectedValueOnce(new Error("Stripe unavailable")).mockResolvedValue({
      id: paid.subscription, customer: paid.customer, metadata, status: "active", created: 101,
    });
    const doc = await page();
    expect(m.user).toMatchObject({ plan: "PLUS", stripeSubscriptionId: paid.subscription, stripeSubscriptionStatus: "active" });
    expect(m.subscription).toHaveBeenCalledWith(paid.subscription);
    expect(subscriptions(doc)).toEqual([]);
    expect(buttons(doc)).toContain(manage);
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(doc.querySelector(`a[href="${prefix}/today"]`)?.textContent).toBe(open);
    expect(doc.body.textContent).toContain(english ? "You have Plus access" : "Já tens acesso ao Plus");

    const params = retryQuery(doc);
    for (let i = 0; i < 2; i++) {
      const result = await page(params);
      expect(result.body.textContent).toContain(confirmed);
      expect(result.body.textContent).not.toContain(retry);
      expect(subscriptions(result)).toEqual([]);
      expect(buttons(result)).toContain(manage);
      expect(result.querySelector(`a[href="${prefix}/today"]`)?.textContent).toBe(open);
      expect(m.user).toMatchObject({ plan: "PLUS", stripeSubscriptionId: paid.subscription, stripeSubscriptionStatus: "active" });
    }
    expect(m.session.mock.calls).toEqual(Array(3).fill([query.session_id]));
    expect(m.subscription.mock.calls).toEqual(Array(3).fill([paid.subscription]));
    expect(m.purchase).not.toHaveBeenCalled();
  });

  it("only retries verification if Stripe fails before writing", async () => {
    m.session.mockRejectedValueOnce(new Error("timeout"));
    const doc = await page();
    expect(m.update).not.toHaveBeenCalled();
    expect(doc.body.textContent).not.toContain(open);
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(buttons(doc)).toEqual([]);
    const result = await page(retryQuery(doc));
    expect(result.body.textContent).toContain(confirmed);
    expect(buttons(result)).toContain(manage);
    expect(subscriptions(result)).toEqual([]);
  });

  it("does not claim success or sell again if the fresh account cannot be read", async () => {
    m.currentUser.mockResolvedValueOnce({ ...m.user }).mockRejectedValueOnce(new Error("unavailable"));
    const doc = await page();
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(doc.body.textContent).not.toContain(open);
    expect(doc.body.textContent).not.toContain(subscribe);
    expect(retryQuery(doc)).toEqual(query);
  });

  it.each([{ metadata: { ...paid.metadata, userId: "other" } }, { payment_status: "unpaid" }, { status: "open" }])(
    "does not accept an invalid return %j", async fields => {
      m.session.mockResolvedValue({ ...paid, ...fields });
      const doc = await page();
      expect(doc.body.textContent).not.toContain(confirmed);
      expect(doc.body.textContent).not.toContain(open);
      expect(buttons(doc)).not.toContain(manage);
      expect(m.subscription).not.toHaveBeenCalled();
      expect(m.update).not.toHaveBeenCalled();
      expect(m.purchase).not.toHaveBeenCalled();
    },
  );

  it("does not confirm a subscription without a completed sync", async () => {
    m.session.mockResolvedValue({ ...paid, subscription: null });
    const doc = await page();
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(subscriptions(doc)).toEqual([]);
    expect(retryQuery(doc)).toEqual(query);
  });

  it("does not confirm when the subscription update is ignored", async () => {
    m.subscription.mockResolvedValueOnce({ id: paid.subscription, customer: paid.customer, status: "active", metadata: {} });
    const doc = await page();
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(buttons(doc)).toContain(manage);
    expect(subscriptions(doc)).toEqual([]);
    expect(retryQuery(doc)).toEqual(query);
  });

  it("does not infer payment from a success URL alone", async () => {
    const doc = await page({ status: "ok" });
    expect(m.session).not.toHaveBeenCalled();
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(doc.body.textContent).not.toContain(open);
    expect(subscriptions(doc)).toHaveLength(2);
  });

  it("keeps payment recovery when verification fails", async () => {
    Object.assign(m.user, { stripeSubscriptionId: paid.subscription, stripeSubscriptionStatus: "past_due" });
    m.subscription.mockRejectedValueOnce(new Error("timeout"));
    const doc = await page();
    expect(buttons(doc)).toContain(english ? "Resolve payment" : "Regularizar pagamento");
    expect(subscriptions(doc)).toEqual([]);
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(doc.body.textContent).not.toContain(open);
  });

  it("confirms a one-off report without turning it into Plus", async () => {
    m.session.mockResolvedValue({ ...paid, mode: "payment", subscription: null, metadata: { userId: "u1", plan: "body_report" } });
    const doc = await page();
    expect(m.purchase).toHaveBeenCalledWith(expect.objectContaining({ where: { stripeSessionId: paid.id } }));
    expect(m.subscription).not.toHaveBeenCalled();
    expect(doc.body.textContent).toContain(confirmed);
    expect(buttons(doc)).toContain(report);
    expect(subscriptions(doc)).toHaveLength(2);
    expect(buttons(doc)).not.toContain(manage);
    expect(m.user.plan).toBe("FREE");
  });

  it("leaves founders unchanged and never starts verification", async () => {
    m.user.planSource = "founder";
    const original = { ...m.user };
    const doc = await page();
    expect(doc.body.textContent).not.toMatch(/€|Assinar|Subscribe|Plus/);
    expect(doc.body.textContent).not.toContain(confirmed);
    expect(doc.body.textContent).not.toContain(retry);
    expect(buttons(doc)).toEqual([]);
    expect(m.session).not.toHaveBeenCalled();
    expect(m.subscription).not.toHaveBeenCalled();
    expect(m.update).not.toHaveBeenCalled();
    expect(m.purchase).not.toHaveBeenCalled();
    expect(m.user).toEqual(original);
  });
});
