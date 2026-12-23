import type Stripe from "stripe";
import type { Prisma, User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe, type PlanKey } from "@/lib/stripe";

// Sincronização Stripe → plano. Usada pelo webhook e pelo regresso do
// checkout (/precos?status=ok&session_id=…), para que o preview funcione
// mesmo sem endpoint de webhook registado. Regra fixa: founder nunca é mexido.

const PLAN_TO_PLAN: Record<Exclude<PlanKey, "body_report">, { plan: "PLUS" | "THERAPIST_PRO" }> = {
  plus_month: { plan: "PLUS" },
  plus_year: { plan: "PLUS" },
  pro_month: { plan: "THERAPIST_PRO" },
  body_month: { plan: "PLUS" },
  body_year: { plan: "PLUS" },
};

export function checkoutPaid(s: Stripe.Checkout.Session): boolean {
  return s.payment_status === "paid" || (s.payment_status === "no_payment_required" && s.amount_total === 0);
}

// Ordem dos eventos (PR #39). A Stripe não garante ordem nem entrega única:
// um cancelamento de uma subscrição antiga pode chegar depois de uma nova
// estar ativa, e um "active" antigo pode chegar depois de um "deleted".
// Guarda-se no User a subscrição que decide o plano (id, estado, created da
// subscrição e created do último evento aplicado) e cada evento passa por
// subscriptionEventApplies(). Tudo corre numa transação com lock por cliente,
// para que eventos concorrentes e falhas a meio não deixem estado partido.
const ACTIVE = new Set(["active", "trialing"]);
const TERMINAL = new Set(["canceled", "incomplete_expired"]);

type Tx = Prisma.TransactionClient;
type Tracked = {
  stripeSubscriptionId: string | null;
  stripeSubscriptionStatus: string | null;
  stripeSubscriptionCreatedAt: Date | null;
  stripeSubscriptionEventAt: Date | null;
};
export type IncomingSubscription = {
  id: string;
  status: string;
  createdAt: Date;
  // null quando não vem de um evento de subscrição (ex.: checkout concluído).
  eventAt: Date | null;
  // true quando o objeto foi lido diretamente na Stripe (estado atual), não
  // recebido num evento que pode estar atrasado.
  authoritative?: boolean;
};

export function subscriptionEventApplies(current: Tracked, incoming: IncomingSubscription): boolean {
  const currentId = current.stripeSubscriptionId;
  const currentStatus = current.stripeSubscriptionStatus ?? "";
  if (!currentId) return true;
  if (incoming.id === currentId) {
    // Uma subscrição cancelada na Stripe não volta a ativa: evento atrasado.
    if (TERMINAL.has(currentStatus) && !TERMINAL.has(incoming.status)) return false;
    const last = current.stripeSubscriptionEventAt;
    if (last && incoming.eventAt && incoming.eventAt.getTime() < last.getTime()) return false;
    return true;
  }
  // Outra subscrição. Nunca deixa uma que não está ativa tirar o acesso dado
  // por uma ativa (ex.: cancelamento antigo ou pagamento falhado de outra).
  if (ACTIVE.has(currentStatus) && !ACTIVE.has(incoming.status)) return false;
  const a = incoming.createdAt.getTime();
  const b = current.stripeSubscriptionCreatedAt?.getTime() ?? 0;
  if (a > b || (a === b && incoming.id > currentId)) return true;
  // Mais antiga: só se foi lida agora na Stripe, está ativa e a atual terminou.
  return Boolean(incoming.authoritative) && ACTIVE.has(incoming.status) && TERMINAL.has(currentStatus);
}

function lockKey(key: string) {
  return (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"stripe-sync:" + key}, 0))`;
}

function planFor(sub: Stripe.Subscription) {
  const plan = (sub.metadata?.plan ?? "") as PlanKey | "";
  return plan && plan in PLAN_TO_PLAN ? PLAN_TO_PLAN[plan as keyof typeof PLAN_TO_PLAN].plan : null;
}

function renewsAtOf(sub: Stripe.Subscription): Date | null {
  // O cliente moderno do Stripe expõe current_period_end dentro de items.data[0]
  // (não na raiz). Em casos legacy o campo pode ainda aparecer na raiz, pelo
  // que tratamos ambos.
  const subAny = sub as unknown as { current_period_end?: number };
  const itemEnd = sub.items?.data?.[0]?.current_period_end;
  const epoch = typeof itemEnd === "number" ? itemEnd
    : typeof subAny.current_period_end === "number" ? subAny.current_period_end : null;
  return epoch !== null ? new Date(epoch * 1000) : null;
}

const seconds = (value: number) => new Date(value * 1000);

export async function handleCheckoutCompleted(s: Stripe.Checkout.Session) {
  const userId = (s.metadata?.userId ?? s.client_reference_id ?? "") as string;
  const plan = (s.metadata?.plan ?? "") as PlanKey;
  if (!userId || !checkoutPaid(s)) return;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.planSource === "founder") return;
  const customer = typeof s.customer === "string" ? s.customer : null;

  // Compras one-shot (body_report): cria Purchase idempotente por sessão.
  if (s.mode === "payment" && plan === "body_report" && s.id) {
    if (customer && !user.stripeCustomerId) {
      await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customer } });
    }
    await prisma.purchase.upsert({
      where: { stripeSessionId: s.id },
      update: {},
      create: {
        userId,
        sku: "body_report_30d",
        stripeSessionId: s.id,
        stripePaymentIntent:
          typeof s.payment_intent === "string" ? s.payment_intent : null,
        amountCents: s.amount_total ?? 0,
        currency: (s.currency ?? "eur").toLowerCase(),
      },
    });
    return;
  }

  // Modo subscription: os eventos customer.subscription.* são a fonte do
  // estado. Aqui dá-se o plano já (para quem não tem webhook, ou se o evento
  // de subscrição chegar depois), sem passar por cima de uma subscrição mais
  // recente nem reativar uma já cancelada. Uma só escrita: tudo ou nada.
  if (s.mode === "subscription" && plan in PLAN_TO_PLAN) {
    const target = PLAN_TO_PLAN[plan as keyof typeof PLAN_TO_PLAN].plan;
    const subId = typeof s.subscription === "string" ? s.subscription : s.subscription?.id ?? null;
    await prisma.$transaction(async (tx) => {
      await lockKey(customer ?? userId)(tx);
      const fresh = await tx.user.findUnique({ where: { id: userId } });
      // Regra fixa: founder nunca é mexido.
      if (!fresh || fresh.planSource === "founder") return;
      const data: Prisma.UserUpdateInput = {};
      if (customer && !fresh.stripeCustomerId) data.stripeCustomerId = customer;
      let grant: boolean;
      if (!subId) {
        grant = !fresh.stripeSubscriptionId || ACTIVE.has(fresh.stripeSubscriptionStatus ?? "");
      } else if (subId === fresh.stripeSubscriptionId) {
        grant = ACTIVE.has(fresh.stripeSubscriptionStatus ?? "");
      } else {
        // Defesa em profundidade (PR #39): o checkout só cria uma sessão de
        // subscrição sem outra subscrição viva, por isso isto não deve
        // acontecer. Se acontecer, fica registado para a direção tratar à mão
        // (sem cancelamentos nem reembolsos automáticos: regra do dinheiro).
        if (fresh.stripeSubscriptionId && ACTIVE.has(fresh.stripeSubscriptionStatus ?? "")) {
          console.error(`[stripe] duplicate_subscription_detected user=${userId} kept=${fresh.stripeSubscriptionId} new=${subId} session=${s.id}`);
        }
        grant = subscriptionEventApplies(fresh, {
          id: subId, status: "active", eventAt: null,
          createdAt: seconds(typeof s.created === "number" ? s.created : 0),
        });
        if (grant) {
          Object.assign(data, {
            stripeSubscriptionId: subId,
            stripeSubscriptionStatus: "active",
            stripeSubscriptionCreatedAt: seconds(typeof s.created === "number" ? s.created : 0),
            stripeSubscriptionEventAt: null,
          });
        }
      }
      if (grant) Object.assign(data, { plan: target, planSource: "stripe" });
      if (Object.keys(data).length) await tx.user.update({ where: { id: userId }, data });
    });
  }
}

type ApplyOptions = { eventCreated?: number; authoritative?: boolean };

async function applySubscription(sub: Stripe.Subscription, status: string, opts: ApplyOptions): Promise<boolean> {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id ?? null;
  if (!customerId || !sub.id) return false;
  // Fixar a data da leitura antes de esperar pelo lock de outro evento.
  const eventAt = seconds(opts.eventCreated ?? Math.floor(Date.now() / 1000));
  const createdAt = seconds(typeof sub.created === "number" ? sub.created : opts.eventCreated ?? 0);
  return prisma.$transaction(async (tx) => {
    await lockKey(customerId)(tx);
    let user = await tx.user.findUnique({ where: { stripeCustomerId: customerId } });
    // subscription.created pode chegar antes de checkout.session.completed:
    // liga pelo userId da metadata, só se essa conta ainda não tem cliente.
    const metaUser = sub.metadata?.userId;
    if (!user && metaUser) {
      const candidate = await tx.user.findUnique({ where: { id: metaUser } });
      if (candidate && !candidate.stripeCustomerId) user = candidate;
    }
    if (!user) return false;
    return writeSubscription(tx, user, customerId, sub, { id: sub.id, status, eventAt, createdAt, authoritative: opts.authoritative });
  });
}

// O chamador já tem o lock stripe-sync do cliente na mesma transação.
async function writeSubscription(
  tx: Tx, user: User, customerId: string, sub: Stripe.Subscription, incoming: IncomingSubscription,
): Promise<boolean> {
  if (user.planSource === "founder" || !subscriptionEventApplies(user, incoming)) return false;
  const { status, createdAt, eventAt } = incoming;
  const active = ACTIVE.has(status);
  const target = planFor(sub);
  if (active && !target) return false;
  const data: Prisma.UserUpdateInput = {
    stripeSubscriptionId: sub.id,
    stripeSubscriptionStatus: status,
    stripeSubscriptionCreatedAt: createdAt,
    stripeSubscriptionEventAt: eventAt,
    ...(user.stripeCustomerId ? {} : { stripeCustomerId: customerId }),
    ...(active
      ? { plan: target!, planSource: "stripe", planRenewsAt: renewsAtOf(sub) }
      : { plan: "FREE" as const, planRenewsAt: null }),
  };
  await tx.user.update({ where: { id: user.id }, data });
  return true;
}

function matchesPlus(sub: Stripe.Subscription, userId: string, customerId: string) {
  const customer = typeof sub.customer === "string" ? sub.customer
    : sub.customer?.deleted ? null : sub.customer?.id;
  return sub.status === "active" && customer === customerId &&
    typeof sub.id === "string" && sub.id.trim() !== "" &&
    Number.isSafeInteger(sub.created) && sub.created > 0 &&
    sub.metadata?.userId === userId &&
    (sub.metadata.plan === "plus_month" || sub.metadata.plan === "plus_year");
}

// Só para o conflito no checkout. Nunca associar um cliente pela metadata
// nem inferir o plano a partir do botão. Revalidar após obter o lock do webhook.
export async function recoverActivePlus(
  tx: Tx, userId: string, customerId: string, listed: Stripe.Subscription,
): Promise<boolean> {
  if (!matchesPlus(listed, userId, customerId)) return false;
  await lockKey(customerId)(tx);
  const user = await tx.user.findUnique({ where: { id: userId } });
  if (!user || user.id !== userId || user.stripeCustomerId !== customerId ||
      user.planSource === "founder" || user.plan !== "FREE") return false;

  let sub: Stripe.Subscription;
  try {
    sub = await getStripe().subscriptions.retrieve(listed.id);
  } catch {
    return false;
  }
  if (!sub || !matchesPlus(sub, userId, customerId) || sub.id !== listed.id ||
      sub.created !== listed.created || sub.metadata.plan !== listed.metadata.plan) return false;

  const applied = await writeSubscription(tx, user, customerId, sub, {
    id: sub.id, status: sub.status, createdAt: seconds(sub.created),
    eventAt: seconds(Math.floor(Date.now() / 1000)), authoritative: true,
  });
  if (!applied) return false;
  const fresh = await tx.user.findUnique({ where: { id: userId } });
  if (!fresh || fresh.id !== userId || fresh.stripeCustomerId !== customerId ||
      fresh.stripeSubscriptionId !== sub.id || fresh.stripeSubscriptionStatus !== "active" ||
      fresh.plan !== "PLUS" || fresh.planSource !== "stripe") {
    throw new Error("plus_sync_not_confirmed"); // rollback da transação de checkout
  }
  return true;
}

export async function handleSubscriptionChanged(sub: Stripe.Subscription, opts: ApplyOptions = {}) {
  await applySubscription(sub, sub.status, opts);
}

export async function handleSubscriptionDeleted(sub: Stripe.Subscription, opts: ApplyOptions = {}) {
  const status = TERMINAL.has(sub.status) ? sub.status : "canceled";
  if (!(await applySubscription(sub, status, opts))) return;
  // A subscrição que dava o plano acabou. Se a Stripe ainda tiver outra ativa
  // para este cliente (ex.: criada fora do endpoint local), adota-a. Um erro
  // aqui devolve 500 e a Stripe repete o evento, que é idempotente.
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  if (!customerId) return;
  let best: Stripe.Subscription | null = null;
  for await (const other of getStripe().subscriptions.list({ customer: customerId, status: "all", limit: 100 })) {
    if (other.id === sub.id || !ACTIVE.has(other.status) || !planFor(other)) continue;
    if (!best || other.created > best.created) best = other;
  }
  if (best) await applySubscription(best, best.status, { authoritative: true });
}


// Regresso do Checkout: confirma a sessão no Stripe e aplica o mesmo efeito
// que o webhook. Só aceita sessões criadas para o próprio utilizador.
export async function syncCheckoutSession(sessionId: string, userId: string): Promise<boolean> {
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return false;
  const stripe = getStripe();
  const s = await stripe.checkout.sessions.retrieve(sessionId);
  const owner = (s.metadata?.userId ?? s.client_reference_id ?? "") as string;
  if (owner !== userId || s.status !== "complete" || !checkoutPaid(s)) return false;
  await handleCheckoutCompleted(s);
  if (s.mode === "subscription" && typeof s.subscription === "string") {
    const sub = await stripe.subscriptions.retrieve(s.subscription);
    await handleSubscriptionChanged(sub, { authoritative: true });
  }
  return true;
}
