import type Stripe from "stripe";
import { recoverActivePlus } from "@/lib/stripe-sync";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getStripe,
  isSubscriptionPlan,
  PLAN_LOOKUP_KEYS,
  priceIdFor,
  stripeConfigured,
  type PlanKey,
} from "@/lib/stripe";
import { isFounder, subscriptionAction } from "@/lib/plan";

const VALID_PLANS = new Set<PlanKey>([
  "plus_month",
  "plus_year",
  "body_report",
]);

function appUrl(): string {
  return (
    process.env.NEXTAUTH_URL ?? process.env.APP_URL ?? "http://localhost:3000"
  );
}

export async function POST(request: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json({ error: "stripe_not_configured" }, { status: 503 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { plan?: string; locale?: string } = {};
  try {
    body = (await request.json()) as { plan?: string; locale?: string };
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const plan = body.plan as PlanKey | undefined;
  if (!plan || !VALID_PLANS.has(plan)) {
    return NextResponse.json({ error: "bad_plan" }, { status: 400 });
  }

  // One checkout operation per account, including across server processes.
  // Re-read the customer under the lock so concurrent first checkouts cannot
  // create different customers or subscriptions.
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${session.user.id}, 0))`;
  const user = await tx.user.findUnique({ where: { id: session.user.id } });
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  // Founder nunca é cobrado. Se tentar iniciar checkout (não deveria aparecer
  // na UI) devolvemos 409 para marcar que não é necessário.
  if (isFounder(user)) {
    return NextResponse.json({ error: "founder_no_checkout" }, { status: 409 });
  }

  const priceId = priceIdFor(plan);
  if (!priceId) {
    return NextResponse.json({ error: "price_not_configured" }, { status: 503 });
  }

  const stripe = getStripe();
  const locale = body.locale === "en" ? "en" : "pt-PT";
  const base = appUrl();
  const localePrefix = locale === "en" ? "/en" : "";

  let customer: string;
  if (user.stripeCustomerId) {
    customer = user.stripeCustomerId;
  } else {
    const created = await stripe.customers.create({
      email: user.email,
      metadata: { userId: user.id, lookupKey: PLAN_LOOKUP_KEYS[plan] },
    }, { idempotencyKey: `mw-customer-${user.id}` });
    customer = created.id;
    await tx.user.update({
      where: { id: user.id },
      data: { stripeCustomerId: customer },
    });
  }

  const mode = isSubscriptionPlan(plan) ? "subscription" : "payment";

  if (mode === "subscription") {
    let existing: Stripe.Subscription | undefined;
    let ambiguous = false;
    try {
      for await (const subscription of stripe.subscriptions.list({
        customer, status: "all", limit: 100,
      })) {
        if (!subscription) return NextResponse.json({ error: "subscriptions_unavailable" }, { status: 503 });
        if (subscriptionAction(subscription) === "subscribe") continue;
        // A segunda subscrição não terminada torna a recuperação ambígua.
        if (existing) {
          ambiguous = true;
          break;
        }
        existing = subscription;
        if (subscription.status !== "active" || user.plan !== "FREE" || !user.stripeCustomerId) break;
      }
    } catch {
      return NextResponse.json({ error: "subscriptions_unavailable" }, { status: 503 });
    }
    if (existing) {
      const recovered = !ambiguous && user.plan === "FREE" && user.stripeCustomerId === customer &&
        await recoverActivePlus(tx, user.id, customer, existing);
      return NextResponse.json({
        error: "manage_existing_subscription", action: subscriptionAction(existing),
        ...(recovered ? { plusRecovered: true } : {}),
      }, { status: 409 });
    }
  }

  // Reuse an open session (even after a minute or a page reload). Refuse a
  // second plan while another subscription checkout can still be completed.
  for await (const pending of stripe.checkout.sessions.list({ customer, status: "open", limit: 100 })) {
    if (pending.mode === mode && (mode === "subscription" || pending.metadata?.plan === plan)) {
      if (pending.metadata?.plan === plan && pending.url) {
        return NextResponse.json({ url: pending.url });
      }
      return NextResponse.json({ error: "checkout_pending", url: pending.url }, { status: 409 });
    }
  }
  const recent = await stripe.checkout.sessions.list({ customer, limit: 1 });
  const generation = recent.data[0]?.id ?? "first";
  const checkout = await stripe.checkout.sessions.create(
    {
      mode,
      customer,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${base}${localePrefix}/precos?status=ok&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}${localePrefix}/precos?status=cancel`,
      allow_promotion_codes: true,
      // Stripe page language = app language.
      locale: locale === "en" ? "en" : "pt",
      // Deliberately NO after_expiration.recovery (PR #39 design, 10/12/2026):
      // a Stripe recovery URL clones the expired session inside Stripe, outside
      // this lock and the subscription checks above, so it could create a second
      // subscription. Recovery of an expired checkout always comes back through
      // this handler (/precos → button), which re-checks everything under lock.
      client_reference_id: user.id,
      metadata: { userId: user.id, plan },
      ...(mode === "subscription"
        ? { payment_method_collection: "if_required", subscription_data: { metadata: { userId: user.id, plan } } }
        : { payment_intent_data: { metadata: { userId: user.id, plan } } }),
    },
    {
      idempotencyKey: `mw-checkout-${user.id}-${plan}-${generation}`,
    },
  );

  return NextResponse.json({ url: checkout.url });
  }, { maxWait: 10000, timeout: 60000 });
}
