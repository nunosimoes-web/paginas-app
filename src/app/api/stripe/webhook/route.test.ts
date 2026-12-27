import { describe, it, expect, vi, beforeEach } from "vitest";

// Mocks dos módulos antes do import da route.

const prismaMock = {
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  purchase: {
    upsert: vi.fn(),
  },
  // Subscrições: stripe-sync corre numa transação com lock por cliente.
  $executeRaw: vi.fn(),
  $transaction: vi.fn(async (run: (tx: unknown) => unknown) => run(prismaMock)),
};

const stripeMock = {
  webhooks: {
    constructEvent: vi.fn(),
  },
  subscriptions: {
    list: vi.fn(() => ({ async *[Symbol.asyncIterator]() { /* sem outras subscrições */ } })),
  },
};

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/stripe", () => ({
  stripeConfigured: () => true,
  getStripe: () => stripeMock,
}));

const { POST } = await import("./route");

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/stripe/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
});

describe("POST /api/stripe/webhook", () => {
  it("acknowledges an expired recoverable session without database effects", async () => {
    stripeMock.webhooks.constructEvent.mockReturnValue({
      type: "checkout.session.expired",
      data: { object: {
        id: "cs_synthetic_expired", mode: "subscription",
        customer_details: { email: "checkout@example.invalid" },
        after_expiration: { recovery: { enabled: true, url: "https://checkout.stripe.com/synthetic-recovery" } },
      } },
    });
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("External requests forbidden"));
    try {
      const res = await POST(makeRequest("payload", { "stripe-signature": "synthetic-signature" }));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ received: true });
      expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
      expect(prismaMock.user.update).not.toHaveBeenCalled();
      expect(prismaMock.purchase.upsert).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    } finally { fetch.mockRestore(); }
  });

  it("devolve 400 sem assinatura", async () => {
    const res = await POST(makeRequest({ type: "x" }));
    expect(res.status).toBe(400);
  });

  it("devolve 400 com assinatura inválida", async () => {
    stripeMock.webhooks.constructEvent.mockImplementation(() => {
      throw new Error("bad");
    });
    const res = await POST(
      makeRequest({ type: "x" }, { "stripe-signature": "bad" }),
    );
    expect(res.status).toBe(400);
  });

  it("checkout.session.completed cria Purchase para body_report (idempotente)", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u1",
      stripeCustomerId: "cus_123",
      planSource: null,
      plan: "FREE",
    });
    stripeMock.webhooks.constructEvent.mockReturnValue({
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_123",
          mode: "payment",
          payment_status: "paid",
          metadata: { userId: "u1", plan: "body_report" },
          client_reference_id: "u1",
          customer: "cus_123",
          payment_intent: "pi_1",
          amount_total: 900,
          currency: "eur",
        },
      },
    });

    const res = await POST(
      makeRequest("payload", { "stripe-signature": "ok" }),
    );
    expect(res.status).toBe(200);
    expect(prismaMock.purchase.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { stripeSessionId: "cs_123" },
      }),
    );
  });

  it("founder nunca é alterado por customer.subscription.updated", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u1",
      stripeCustomerId: "cus_123",
      planSource: "founder",
      plan: "FREE",
    });
    stripeMock.webhooks.constructEvent.mockReturnValue({
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_123",
          created: 1234000000,
          customer: "cus_123",
          status: "active",
          metadata: { plan: "plus_month" },
          current_period_end: 1234567890,
        },
      },
    });

    const res = await POST(
      makeRequest("payload", { "stripe-signature": "ok" }),
    );
    expect(res.status).toBe(200);
    // Nada alterado: a regra fixa diz founder não é mexido.
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("customer.subscription.updated activa plano PLUS para stripe", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u1",
      stripeCustomerId: "cus_123",
      planSource: null,
      plan: "FREE",
    });
    stripeMock.webhooks.constructEvent.mockReturnValue({
      type: "customer.subscription.updated",
      data: {
        object: {
          id: "sub_123",
          created: 1234000000,
          customer: "cus_123",
          status: "active",
          metadata: { plan: "plus_year" },
          current_period_end: 1234567890,
        },
      },
    });

    const res = await POST(
      makeRequest("payload", { "stripe-signature": "ok" }),
    );
    expect(res.status).toBe(200);
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          plan: "PLUS",
          planSource: "stripe",
        }),
      }),
    );
  });

  it("customer.subscription.deleted volta a FREE excepto founder", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "u1",
      stripeCustomerId: "cus_123",
      planSource: "stripe",
      plan: "PLUS",
    });
    stripeMock.webhooks.constructEvent.mockReturnValue({
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_123", created: 1234000000, customer: "cus_123", status: "canceled" } },
    });

    const res = await POST(
      makeRequest("payload", { "stripe-signature": "ok" }),
    );
    expect(res.status).toBe(200);
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ plan: "FREE", planRenewsAt: null }) }),
    );
  });

  // ---- 1631: pagamento nosso sem utilizador/plano falha alto; o resto fica como estava ----
  describe("1631 · falha alto em vez de 200 calado", () => {
    const paid = (over: Record<string, unknown> = {}, meta: Record<string, string> = { userId: "u1", plan: "body_report" }, event: Record<string, unknown> = {}) => {
      stripeMock.webhooks.constructEvent.mockReturnValue({
        id: "evt_1631", type: "checkout.session.completed", livemode: true,
        data: { object: { id: "cs_1631", mode: "payment", payment_status: "paid", metadata: meta,
          customer: "cus_1", payment_intent: "pi_1", amount_total: 900, currency: "eur", ...over } },
        ...event,
      });
      return POST(makeRequest("payload", { "stripe-signature": "ok" }));
    };
    type Alert = { alert?: string; reason?: string; source?: string; event_id?: string; session_id?: string };
    const alerts = (spy: { mock: { calls: unknown[][] } }): Alert[] => spy.mock.calls
      .map((c): Alert | null => { try { return JSON.parse(String(c[0])) as Alert; } catch { return null; } })
      .filter((x): x is Alert => x?.alert === "stripe_delivery_failed");

    it("compra nossa paga sem userId: 500 + alerta com o id do evento, nada gravado", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      const res = await paid({}, { plan: "body_report" });
      expect(res.status).toBe(500);
      expect(await res.json()).toMatchObject({ error: "delivery_failed", reason: "paid_without_user", retry: true });
      expect(alerts(err)).toEqual([expect.objectContaining({ source: "mindwink", reason: "paid_without_user", event_id: "evt_1631", session_id: "cs_1631" })]);
      expect(JSON.stringify(alerts(err))).not.toMatch(/@/);
      expect(prismaMock.purchase.upsert).not.toHaveBeenCalled();
      err.mockRestore();
    });

    it("userId que já não existe: 500 + alerta", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      prismaMock.user.findUnique.mockResolvedValue(null);
      const res = await paid();
      expect(res.status).toBe(500);
      expect(alerts(err)[0]).toMatchObject({ reason: "user_not_found" });
      expect(prismaMock.purchase.upsert).not.toHaveBeenCalled();
      err.mockRestore();
    });

    it("plano incoerente com o modo ou desconhecido: 500 + alerta", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      prismaMock.user.findUnique.mockResolvedValue({ id: "u1", planSource: null, plan: "FREE", stripeCustomerId: "cus_1" });
      expect((await paid({ mode: "payment" }, { userId: "u1", plan: "plus_month" })).status).toBe(500);
      expect((await paid({ mode: "payment" }, { userId: "u1", plan: "plano_novo" })).status).toBe(500);
      expect(alerts(err).map((a) => a.reason)).toEqual(["plan_mode_mismatch", "unknown_plan"]);
      err.mockRestore();
    });

    it("founder continua intocado e em 200, sem alerta (regra fixa)", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      prismaMock.user.findUnique.mockResolvedValue({ id: "u1", planSource: "founder", plan: "PLUS" });
      const res = await paid();
      expect(res.status).toBe(200);
      expect(prismaMock.purchase.upsert).not.toHaveBeenCalled();
      expect(prismaMock.user.update).not.toHaveBeenCalled();
      expect(alerts(err)).toHaveLength(0);
      err.mockRestore();
    });

    it("sessão de outro produto da conta partilhada (sem plan nem userId) e sessão por pagar: 200 sem alerta", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      expect((await paid({}, {})).status).toBe(200);
      expect((await paid({ payment_status: "unpaid" })).status).toBe(200);
      expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
      expect(alerts(err)).toHaveLength(0);
      err.mockRestore();
    });

    it("evento de modo de teste (livemode=false) mantém o comportamento antigo: 200, sem alerta", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const res = await paid({}, { plan: "body_report" }, { livemode: false });
      expect(res.status).toBe(200);
      expect(alerts(err)).toHaveLength(0);
      err.mockRestore(); warn.mockRestore();
    });

    it("compra válida entrega uma vez e a repetição é idempotente (upsert por sessão)", async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: "u1", planSource: null, plan: "FREE", stripeCustomerId: "cus_1" });
      expect((await paid()).status).toBe(200);
      expect((await paid()).status).toBe(200);
      expect(prismaMock.purchase.upsert).toHaveBeenCalledTimes(2);
      for (const call of prismaMock.purchase.upsert.mock.calls) {
        expect(call[0]).toMatchObject({ where: { stripeSessionId: "cs_1631" }, update: {} });
      }
    });

    it("subscrição nossa sem utilizador ou sem plano: 500 + alerta; sem userId na metadata continua 200", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      const sub = (metadata: Record<string, string>) => {
        stripeMock.webhooks.constructEvent.mockReturnValue({
          id: "evt_sub", type: "customer.subscription.created", livemode: true, created: 1_800_000_000,
          data: { object: { id: "sub_1", status: "active", customer: "cus_x", created: 1_800_000_000, metadata, items: { data: [] } } },
        });
        return POST(makeRequest("payload", { "stripe-signature": "ok" }));
      };
      prismaMock.user.findUnique.mockResolvedValue(null);
      expect((await sub({ userId: "u9", plan: "plus_month" })).status).toBe(500);
      expect((await sub({})).status).toBe(200);
      prismaMock.user.findUnique.mockResolvedValue({ id: "u1", planSource: null, plan: "FREE", stripeCustomerId: "cus_x", stripeSubscriptionId: null });
      expect((await sub({ userId: "u1" })).status).toBe(500);
      expect(alerts(err).map((a) => a.reason)).toEqual(["subscription_without_user", "subscription_without_plan"]);
      err.mockRestore();
    });
  });
});
