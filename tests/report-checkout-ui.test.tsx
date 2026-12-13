import type { ReactNode, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "next-intl";
import { beforeEach, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
const m = vi.hoisted(() => ({ user: {} as Record<string, unknown>, report: null as object | null, sync: vi.fn() }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "pt-PT", getTranslations: async (namespace: string) => createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }) }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => ({ ...m.user }), requireOnboardedUser: async () => m.user }));
vi.mock("@/lib/prisma", () => ({ prisma: { purchase: { findFirst: async () => m.report }, bodyEntry: { findMany: async () => [] } } }));
vi.mock("@/lib/stripe", () => ({ stripeConfigured: () => true }));
vi.mock("@/lib/stripe-sync", () => ({ syncCheckoutSession: m.sync }));
vi.mock("@/i18n/navigation", () => ({ Link: ({href, children}: {href: string; children: ReactNode}) => <a href={href}>{children}</a> }));
vi.mock("@/components/PublicHeader", () => ({ PublicHeader: () => null }));
vi.mock("@/components/BodyMap", () => ({ BodyMap: () => null }));
vi.mock("@/components/BodyEntryForm", () => ({ BodyEntryForm: () => <form data-testid="body-entry" /> }));
const {default: Pricing} = await import("../src/app/[locale]/precos/page");
const {default: Body} = await import("../src/app/[locale]/corpo/page");
const {default: Diary} = await import("../src/app/[locale]/(app)/corpo/diario/page");
const {default: Report} = await import("../src/app/[locale]/(app)/corpo/relatorio/page");
const props = { params: Promise.resolve({locale: "pt-PT"}), searchParams: Promise.resolve({status: "ok", session_id: "cs_live_synthetic"}) };
const html = async (page: (p: never) => Promise<ReactElement>) => renderToStaticMarkup(await page(props as never));
beforeEach(() => {
  m.user = {id: "u1", email: "test@example.invalid", plan: "FREE", planSource: null, stripeCustomerId: "cus_report", stripeSubscriptionId: null, stripeSubscriptionStatus: null};
  m.report = {id: "report1"}; m.sync.mockReset().mockResolvedValue(true);
});
it("confirmed report purchase still offers Assinar", async () => {
  const output = await html(Pricing);
  expect(output).toContain("Assinar"); expect(output).not.toContain("Gerir a subscrição existente");
});
it.each(["active", "trialing", "paused", null])("re-reads %s subscription after checkout", async status => {
  m.sync.mockImplementation(async () => { m.user.stripeSubscriptionId = "sub_new"; m.user.stripeSubscriptionStatus = status; return true; });
  expect(await html(Pricing)).toContain("Gerir a subscrição existente");
});
it.each(["incomplete", "unpaid", "past_due"])("resolves %s after checkout", async status => {
  m.sync.mockImplementation(async () => { m.user.stripeSubscriptionId = "sub_new"; m.user.stripeSubscriptionStatus = status; return true; });
  const output = await html(Pricing);
  expect(output).toContain("Regularizar pagamento");
  expect(output).not.toContain("Assinar");
});
it.each(["canceled", "incomplete_expired"])("does not manage %s subscription", async status => {
  Object.assign(m.user, {stripeSubscriptionId: "sub_old", stripeSubscriptionStatus: status, planSource: "stripe", plan: "PLUS"});
  expect(await html(Pricing)).not.toContain("Gerir a subscrição existente");
});
it("report buyer can navigate to and open diary and 30-day report", async () => {
  const output = await html(Body);
  expect(output).toContain('href="/corpo/diario"'); expect(output).toContain('href="/corpo/relatorio"');
  expect(output).not.toContain(pt.body.plusBody);
  expect(await html(Diary)).toContain('data-testid="body-entry"');
  expect(await html(Report)).toContain(pt.body.reportEmpty);
});
it("non-buyer remains locked", async () => {
  m.report = null;
  expect(await html(Body)).toContain(pt.body.plusBody);
  expect(await html(Diary)).toContain(pt.body.diaryLocked);
  expect(await html(Report)).toContain(pt.body.diaryLocked);
});
it("founders keep their existing UI and never sync checkout", async () => {
  m.user.planSource = "founder"; m.report = null;
  const before = JSON.stringify(m.user);
  expect(await html(Pricing)).not.toContain("Assinar");
  expect(await html(Body)).not.toContain('href="/precos"');
  expect(await html(Diary)).toContain('data-testid="body-entry"');
  expect(await html(Report)).toContain(pt.body.reportEmpty);
  expect(m.sync).not.toHaveBeenCalled(); expect(JSON.stringify(m.user)).toBe(before);
});
