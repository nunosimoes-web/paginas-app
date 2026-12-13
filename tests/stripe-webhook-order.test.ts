import { beforeEach, describe, expect, it, vi } from "vitest";

// Ordem e repetição de eventos Stripe no webhook real (route.ts + stripe-sync).
// DB em memória com o mesmo contrato Prisma usado pelo código; envelope Stripe
// sintético. A prova com o servidor oficial stripe-mock e PostgreSQL (PGlite)
// está em tests/stripe-webhook.stripe-mock.integration.ts.

type Row = Record<string, unknown> & { id: string };
const m = vi.hoisted(() => ({
  rows: new Map<string, Record<string, unknown> & { id: string }>(),
  writes: 0,
  failOnWrite: 0,
  activeList: [] as unknown[],
}));

function find(where: Record<string, unknown>) {
  for (const row of m.rows.values()) {
    if (Object.entries(where).every(([k, v]) => row[k] === v)) return { ...row };
  }
  return null;
}
const user = {
  findUnique: async ({ where }: { where: Record<string, unknown> }) => find(where),
  update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    m.writes++;
    if (m.writes === m.failOnWrite) throw new Error("injected failure");
    const row = m.rows.get(where.id);
    if (!row) throw new Error("not found");
    Object.assign(row, data);
    return { ...row };
  },
};
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user,
    purchase: { upsert: async () => { throw new Error("unexpected purchase"); } },
    $transaction: async (run: (tx: unknown) => unknown) => {
      // Tudo ou nada, como no PostgreSQL: uma falha a meio desfaz as escritas.
      const snapshot = new Map([...m.rows].map(([k, v]) => [k, { ...v }]));
      try {
        return await run({ $executeRaw: async () => 0, user });
      } catch (error) {
        m.rows.clear();
        for (const [k, v] of snapshot) m.rows.set(k, v);
        throw error;
      }
    },
  },
}));
vi.mock("@/lib/stripe", () => ({
  stripeConfigured: () => true,
  getStripe: () => ({
    webhooks: { constructEvent: (payload: string) => JSON.parse(payload) },
    subscriptions: {
      list: () => ({ async *[Symbol.asyncIterator]() { yield* m.activeList; } }),
    },
  }),
}));

const { POST } = await import("@/app/api/stripe/webhook/route");

const CUSTOMER = "cus_fixture";
function seed(extra: Partial<Row> = {}) {
  m.rows.clear();
  m.rows.set("u1", {
    id: "u1", plan: "FREE", planSource: null, stripeCustomerId: null, planRenewsAt: null,
    ...extra,
  });
}
const state = () => ({ ...m.rows.get("u1")! });

let seq = 0;
async function send(type: string, created: number, object: Record<string, unknown>) {
  const response = await POST(new Request("http://127.0.0.1/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": "synthetic" },
    body: JSON.stringify({ id: `evt_${++seq}`, object: "event", type, created, data: { object } }),
  }));
  return response.status;
}
const checkout = (subscription: string, created: number) => ({
  id: `cs_test_${subscription}`, object: "checkout.session", mode: "subscription", created,
  payment_status: "paid", amount_total: 499, customer: CUSTOMER, subscription,
  metadata: { userId: "u1", plan: "plus_month" },
});
const sub = (id: string, created: number, status: string, plan = "plus_month") => ({
  id, object: "subscription", customer: CUSTOMER, created, status,
  metadata: { userId: "u1", plan },
  items: { data: [{ current_period_end: created + 30 * 86400 }] },
});

beforeEach(() => {
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_synthetic");
  m.writes = 0; m.failOnWrite = 0; m.activeList = [];
  seed();
});

describe("webhook: cancelamento antigo vs. subscrição nova", () => {
  it("um cancelamento antigo entregue depois não remove a subscrição nova ativa", async () => {
    // sub_old criada em 1000 e cancelada; sub_new criada em 5000 e ativa.
    expect(await send("checkout.session.completed", 5001, checkout("sub_new", 4990))).toBe(200);
    expect(await send("customer.subscription.created", 5002, sub("sub_new", 5000, "active"))).toBe(200);
    expect(state().plan).toBe("PLUS");
    // O evento de cancelamento da subscrição antiga chega atrasado.
    expect(await send("customer.subscription.deleted", 4000, sub("sub_old", 1000, "canceled"))).toBe(200);
    expect(state().plan).toBe("PLUS");
    expect(state().stripeSubscriptionId).toBe("sub_new");
  });

  it("o mesmo evento entregue 2x deixa o estado igual", async () => {
    seed({ stripeCustomerId: CUSTOMER });
    await send("customer.subscription.created", 5002, sub("sub_new", 5000, "active"));
    const once = JSON.stringify(state());
    await send("customer.subscription.created", 5002, sub("sub_new", 5000, "active"));
    expect(JSON.stringify(state())).toBe(once);
    await send("customer.subscription.deleted", 6000, sub("sub_new", 5000, "canceled"));
    const deleted = JSON.stringify(state());
    await send("customer.subscription.deleted", 6000, sub("sub_new", 5000, "canceled"));
    expect(JSON.stringify(state())).toBe(deleted);
    expect(state().plan).toBe("FREE");
  });

  it("eventos fora de ordem da mesma subscrição: um 'active' antigo não ressuscita a cancelada", async () => {
    seed({ stripeCustomerId: CUSTOMER });
    await send("customer.subscription.deleted", 7000, sub("sub_a", 5000, "canceled"));
    expect(state().plan).toBe("FREE");
    await send("customer.subscription.updated", 6000, sub("sub_a", 5000, "active"));
    await send("customer.subscription.created", 5001, sub("sub_a", 5000, "active"));
    await send("checkout.session.completed", 5002, checkout("sub_a", 4990));
    expect(state().plan).toBe("FREE");
  });

  it("um update antigo da mesma subscrição não sobrepõe um mais recente", async () => {
    seed({ stripeCustomerId: CUSTOMER });
    await send("customer.subscription.updated", 6000, sub("sub_a", 5000, "past_due"));
    await send("customer.subscription.updated", 5500, sub("sub_a", 5000, "active"));
    expect(state().plan).toBe("FREE");
    await send("customer.subscription.updated", 6500, sub("sub_a", 5000, "active"));
    expect(state().plan).toBe("PLUS");
  });

  it("falha a meio: 500, nada fica meio escrito, e o retry recupera", async () => {
    m.failOnWrite = 1;
    expect(await send("checkout.session.completed", 5001, checkout("sub_new", 4990))).toBe(500);
    expect(state().plan).toBe("FREE");
    expect(state().stripeCustomerId).toBeNull();
    expect(await send("checkout.session.completed", 5001, checkout("sub_new", 4990))).toBe(200);
    expect(state()).toMatchObject({ plan: "PLUS", planSource: "stripe", stripeCustomerId: CUSTOMER });
    // E o cancelamento antigo continua sem efeito depois do retry.
    await send("customer.subscription.deleted", 4000, sub("sub_old", 1000, "canceled"));
    expect(state().plan).toBe("PLUS");
  });

  it("uma subscrição nova depois de uma cancelada volta a dar acesso", async () => {
    seed({ stripeCustomerId: CUSTOMER });
    await send("customer.subscription.created", 1001, sub("sub_old", 1000, "active"));
    await send("customer.subscription.deleted", 4000, sub("sub_old", 1000, "canceled"));
    expect(state().plan).toBe("FREE");
    await send("checkout.session.completed", 5001, checkout("sub_new", 4990));
    expect(state().plan).toBe("PLUS");
    await send("customer.subscription.created", 5002, sub("sub_new", 5000, "active"));
    expect(state()).toMatchObject({ plan: "PLUS", stripeSubscriptionId: "sub_new" });
  });

  it("subscription.created antes do checkout: liga o customer pelo userId da metadata", async () => {
    await send("customer.subscription.created", 5002, sub("sub_new", 5000, "active"));
    expect(state()).toMatchObject({ plan: "PLUS", stripeCustomerId: CUSTOMER, stripeSubscriptionId: "sub_new" });
  });

  it("ao cancelar a subscrição atual, adota outra ainda ativa listada pela Stripe", async () => {
    seed({ stripeCustomerId: CUSTOMER });
    await send("customer.subscription.created", 1001, sub("sub_a", 1000, "active"));
    await send("customer.subscription.created", 5002, sub("sub_b", 5000, "active"));
    m.activeList = [sub("sub_a", 1000, "active")];
    await send("customer.subscription.deleted", 6000, sub("sub_b", 5000, "canceled"));
    expect(state()).toMatchObject({ plan: "PLUS", stripeSubscriptionId: "sub_a" });
  });

  it("founder: nenhum evento lhe toca", async () => {
    seed({ plan: "PLUS", planSource: "founder", stripeCustomerId: CUSTOMER });
    const before = JSON.stringify(state());
    await send("checkout.session.completed", 5001, checkout("sub_new", 4990));
    await send("customer.subscription.created", 5002, sub("sub_new", 5000, "active"));
    await send("customer.subscription.deleted", 6000, sub("sub_new", 5000, "canceled"));
    await send("customer.subscription.updated", 7000, sub("sub_x", 6500, "past_due"));
    expect(JSON.stringify(state())).toBe(before);
    expect(m.writes).toBe(0);
  });
});

describe("webhook: 2.ª subscrição (defesa em profundidade, PR #39)", () => {
  it("regista a duplicação, mantém o plano e não toca em dinheiro", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      seed({ stripeCustomerId: CUSTOMER });
      await send("customer.subscription.created", 5002, sub("sub_first", 5000, "active"));
      expect(await send("checkout.session.completed", 6001, checkout("sub_second", 6000))).toBe(200);
      expect(state()).toMatchObject({ plan: "PLUS", planSource: "stripe" });
      const logged = errors.mock.calls.map(c => String(c[0])).filter(l => l.includes("duplicate_subscription_detected"));
      expect(logged).toEqual(["[stripe] duplicate_subscription_detected user=u1 kept=sub_first new=sub_second"]);
      expect(errors.mock.calls.flat().map(String).join()).not.toContain("cs_test_sub_second");
      // O mock da Stripe só tem webhooks e subscriptions.list: qualquer chamada a
      // cancel/refund/update rebentaria com TypeError e o webhook devolveria 500.
    } finally { errors.mockRestore(); }
  });

  it("uma subscrição nova depois de outra cancelada não é tratada como duplicada", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      seed({ stripeCustomerId: CUSTOMER });
      await send("customer.subscription.created", 1001, sub("sub_old", 1000, "active"));
      await send("customer.subscription.deleted", 4000, sub("sub_old", 1000, "canceled"));
      await send("checkout.session.completed", 5001, checkout("sub_new", 4990));
      expect(state().plan).toBe("PLUS");
      expect(errors.mock.calls.some(c => String(c[0]).includes("duplicate_subscription_detected"))).toBe(false);
    } finally { errors.mockRestore(); }
  });
});
