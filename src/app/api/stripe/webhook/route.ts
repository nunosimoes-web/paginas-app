import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe, stripeConfigured } from "@/lib/stripe";
import {
  StripeDeliveryError,
  handleCheckoutCompleted,
  handleSubscriptionChanged,
  handleSubscriptionDeleted,
} from "@/lib/stripe-sync";

// Webhook Stripe. O endpoint deve estar registado no
// dashboard e que a chave de assinatura (STRIPE_WEBHOOK_SECRET) está em env.
//
// Idempotência e ordem: Purchase.stripeSessionId impede compras duplicadas;
// para subscrições, stripe-sync guarda a subscrição que decide o plano e
// ignora eventos de subscrições mais antigas ou eventos atrasados da mesma
// (subscription id + created). Reprocessar um evento deixa o estado igual.

export async function POST(request: Request) {
  if (!stripeConfigured()) {
    return NextResponse.json({ error: "stripe_not_configured" }, { status: 503 });
  }

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "webhook_secret_missing" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "missing_signature" }, { status: 400 });
  }

  const payload = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "bad_signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutCompleted(s);
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const sub = event.data.object as Stripe.Subscription;
        await handleSubscriptionChanged(sub, { eventCreated: event.created });
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(sub, { eventCreated: event.created });
        break;
      }
      // Outros eventos são ignorados mas respondidos com 200 para evitar
      // retries do Stripe.
      default:
        break;
    }
  } catch (error) {
    if (error instanceof StripeDeliveryError) {
      // Eventos de modo de teste nunca repetem nem alertam (comportamento antigo).
      if (event.livemode === false) {
        console.warn("[stripe.webhook] test-mode event not delivered", event.id, error.reason);
        return NextResponse.json({ received: true, ignored: "test_mode" });
      }
      // Alerta: linha estruturada lida pelos monitores. Nunca email. Sem dados pessoais.
      console.error(JSON.stringify({
        alert: "stripe_delivery_failed", severity: "critical", source: "mindwink",
        reason: error.reason, event_id: event.id, event_type: event.type, ...error.detail,
      }));
      return NextResponse.json({ error: "delivery_failed", reason: error.reason, retry: true }, { status: 500 });
    }
    console.error("[stripe.webhook] handler error", event.type, error);
    return NextResponse.json({ error: "handler_failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
