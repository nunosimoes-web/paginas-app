import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
  subscriptions: [] as Array<{id:string;status:string;metadata:{userId?:string}}>,
  cancel: vi.fn(), list: vi.fn(), transaction: vi.fn(), getStripe: vi.fn(),
  createCheckout: vi.fn(), findUser: vi.fn(), updateUser: vi.fn(), purchase: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next-auth/next", () => ({ getServerSession: async () => ({user:{id:"u1"}}) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => m.user }));
vi.mock("@/lib/stripe", () => ({
  getStripe: m.getStripe, stripeConfigured: () => true,
  isSubscriptionPlan: (p:string) => p !== "body_report",
  PLAN_LOOKUP_KEYS: {plus_month:"mindwink_plus_month"}, priceIdFor: () => "price_test",
}));
vi.mock("@/lib/prisma", () => ({prisma:{
  $transaction:m.transaction,
  user:{findUnique:m.findUser,update:m.updateUser,delete:vi.fn()},
  purchase:{upsert:m.purchase},
  ...Object.fromEntries(["moodCheckIn","journalEntry","userTheme","promptDelivery","clientLink","passwordResetToken"].map(k=>[k,{deleteMany:vi.fn()}])),
}}));
const {deleteAccount} = await import("../src/app/[locale]/(app)/settings/actions");
const {POST: checkout} = await import("../src/app/api/stripe/checkout/route");
const {handleCheckoutCompleted, syncCheckoutSession} = await import("../src/lib/stripe-sync");
const retrieve = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  m.user={id:"u1",planSource:"stripe",stripeCustomerId:"cus_1",plan:"PLUS"};
  m.subscriptions=[{id:"sub_1",status:"active",metadata:{userId:"u1"}}];
  m.list.mockImplementation(() => ({async *[Symbol.asyncIterator]() {yield* m.subscriptions;}}));
  m.cancel.mockResolvedValue({status:"canceled"});
  m.findUser.mockImplementation(async () => m.user);
  m.getStripe.mockReturnValue({subscriptions:{list:m.list,cancel:m.cancel},checkout:{sessions:{create:m.createCheckout,retrieve}}});
});
describe("closing paid accounts", () => {
  it("confirms cancellation before deleting any account data", async () => {
    expect(await deleteAccount()).toEqual({ok:true});
    expect(m.cancel).toHaveBeenCalledWith("sub_1",{invoice_now:false,prorate:false});
    expect(m.cancel.mock.invocationCallOrder[0]).toBeLessThan(m.transaction.mock.invocationCallOrder[0]);
  });
  it("preserves account when Stripe fails", async () => {
    m.cancel.mockRejectedValueOnce(new Error("unavailable"));
    expect(await deleteAccount()).toEqual({error:"billing_cancel_failed"});
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("does not cancel a subscription whose owner is unverified", async () => {
    m.subscriptions[0].metadata={userId:"other"};
    expect(await deleteAccount()).toEqual({error:"billing_cancel_failed"});
    expect(m.cancel).not.toHaveBeenCalled();expect(m.transaction).not.toHaveBeenCalled();
  });
  it("never calls Stripe for founders", async () => {
    m.user!.planSource="founder";
    expect(await deleteAccount()).toEqual({ok:true});expect(m.getStripe).not.toHaveBeenCalled();
  });
  it("handles all subscriptions across pages before deleting", async () => {
    m.subscriptions.push({id:"sub_2",status:"trialing",metadata:{userId:"u1"}});
    expect(await deleteAccount()).toEqual({ok:true});expect(m.cancel).toHaveBeenCalledTimes(2);
  });
});
describe("unavailable products", () => {
  it.each(["pro_month","body_month","body_year"])("rejects %s without calling Stripe", async plan => {
    const r=await checkout(new Request("http://localhost/api/stripe/checkout",{method:"POST",body:JSON.stringify({plan})}));
    expect(r.status).toBe(400);expect(m.getStripe).not.toHaveBeenCalled();
  });
});
describe("confirmed delivery", () => {
  it.each(["unpaid",undefined])("does not grant access for %s",async payment_status=>{
    await handleCheckoutCompleted({id:"cs_test_abc",metadata:{userId:"u1",plan:"plus_month"},mode:"subscription",payment_status} as never);
    expect(m.updateUser).not.toHaveBeenCalled();expect(m.purchase).not.toHaveBeenCalled();
  });
  it.each([["paid",499],["no_payment_required",0]])("grants confirmed %s checkout",async(payment_status,amount_total)=>{
    await handleCheckoutCompleted({id:"cs_test_abc",metadata:{userId:"u1",plan:"plus_month"},mode:"subscription",payment_status,amount_total} as never);
    expect(m.updateUser).toHaveBeenCalled();
  });
  it("never changes a founder on a paid checkout event",async()=>{
    m.user!.planSource="founder";
    await handleCheckoutCompleted({id:"cs_test_abc",customer:"cus_other",metadata:{userId:"u1",plan:"body_report"},mode:"payment",payment_status:"paid",amount_total:900} as never);
    expect(m.updateUser).not.toHaveBeenCalled();expect(m.purchase).not.toHaveBeenCalled();
  });
  it("return URL cannot activate an unpaid complete session",async()=>{
    retrieve.mockResolvedValue({status:"complete",payment_status:"unpaid",metadata:{userId:"u1"}});
    expect(await syncCheckoutSession("cs_test_abc","u1")).toBe(false);expect(m.updateUser).not.toHaveBeenCalled();
  });
});
