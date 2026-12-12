import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  user: null as Record<string, unknown> | null,
  subscriptions: [] as Array<{id:string;status:string;metadata:{userId?:string}}>,
  cancel: vi.fn(), list: vi.fn(), transaction: vi.fn(), getStripe: vi.fn(),
  listCheckout: vi.fn(), lock: vi.fn(), createCustomer: vi.fn(), portal: vi.fn(), createCheckout: vi.fn(), findUser: vi.fn(), updateUser: vi.fn(), purchase: vi.fn(),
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
const {POST: portal} = await import("../src/app/api/stripe/portal/route");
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
  m.listCheckout.mockImplementation(() => Object.assign(Promise.resolve({data:[]}), {async *[Symbol.asyncIterator]() {}}));
  m.createCheckout.mockResolvedValue({url:"https://checkout.stripe.com/new"});
  m.createCustomer.mockResolvedValue({id:"cus_new"});
  m.transaction.mockImplementation(async (arg) => typeof arg === "function" ? arg({$executeRaw:m.lock,user:{findUnique:m.findUser,update:m.updateUser}}) : undefined);
  m.portal.mockResolvedValue({url:"https://billing.stripe.com/p/session_test"});
  m.getStripe.mockReturnValue({billingPortal:{sessions:{create:m.portal}},customers:{create:m.createCustomer},subscriptions:{list:m.list,cancel:m.cancel},checkout:{sessions:{create:m.createCheckout,retrieve,list:m.listCheckout}}});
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

describe("one subscription per account", () => {
  const request = (plan="plus_month") => new Request("http://localhost/api/stripe/checkout",{method:"POST",body:JSON.stringify({plan})});
  it.each(["active","trialing","past_due","unpaid","incomplete","paused"])("blocks an existing %s subscription", async status => {
    m.subscriptions[0].status=status;
    const r=await checkout(request());
    expect(r.status).toBe(409);
    const action = ["unpaid", "incomplete", "past_due"].includes(status) ? "resolve_payment" : "manage";
    expect(await r.json()).toEqual({error:"manage_existing_subscription", action});
    expect(m.createCheckout).not.toHaveBeenCalled();
  });
  it("reuses an open checkout rather than creating another", async () => {
    m.subscriptions=[];
    m.listCheckout.mockReturnValue({async *[Symbol.asyncIterator]() {yield {mode:"subscription",metadata:{plan:"plus_month"},url:"https://checkout.stripe.com/open"};}});
    const r=await checkout(request());
    expect(await r.json()).toEqual({url:"https://checkout.stripe.com/open"});
    expect(m.createCheckout).not.toHaveBeenCalled();
  });
  it("refuses a second plan while the first checkout is open", async () => {
    m.subscriptions=[];
    m.listCheckout.mockReturnValue({async *[Symbol.asyncIterator]() {yield {mode:"subscription",metadata:{plan:"plus_month"},url:"https://checkout.stripe.com/open"};}});
    const r=await checkout(request("plus_year"));
    expect(r.status).toBe(409);expect((await r.json()).error).toBe("checkout_pending");
    expect(m.createCheckout).not.toHaveBeenCalled();
  });
  it("permits a new checkout after canceled subscriptions and takes the DB lock first",async()=>{
    m.subscriptions[0].status="canceled";
    expect((await checkout(request())).status).toBe(200);
    expect(m.lock).toHaveBeenCalledTimes(1);
    expect(m.lock.mock.invocationCallOrder[0]).toBeLessThan(m.findUser.mock.invocationCallOrder[0]);
    expect(m.createCheckout.mock.calls[0][1].idempotencyKey).toBe("mw-checkout-u1-plus_month-first");
  });
  it("uses stable idempotency when making the first customer",async()=>{
    m.user!.stripeCustomerId=null;m.subscriptions=[];
    expect((await checkout(request())).status).toBe(200);
    expect(m.createCustomer.mock.calls[0][1]).toEqual({idempotencyKey:"mw-customer-u1"});
  });
});

describe("subscription self-service",()=>{
 it("uses the dedicated Mindwink portal",async()=>{
  process.env.STRIPE_PORTAL_CONFIGURATION="bpc_mindwink";
  try {
   const r=await portal(new Request("http://localhost/api/stripe/portal",{method:"POST",body:JSON.stringify({locale:"en"})}));
   expect(r.status).toBe(200);
   expect(m.portal).toHaveBeenCalledWith({customer:"cus_1",configuration:"bpc_mindwink",return_url:expect.stringContaining("/en/settings")});
  } finally {delete process.env.STRIPE_PORTAL_CONFIGURATION;}
 });
 it("never creates a portal for a founder",async()=>{
  m.user!.planSource="founder";
  const r=await portal(new Request("http://localhost/api/stripe/portal",{method:"POST"}));
  expect(r.status).toBe(409);expect(m.portal).not.toHaveBeenCalled();
 });
});
