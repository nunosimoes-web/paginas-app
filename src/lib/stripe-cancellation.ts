import { getStripe } from "@/lib/stripe";

/** Fail closed: never erase the account while a recurring charge may remain. */
export async function cancelBeforeAccountDeletion(user: {
  id: string;
  planSource: string | null;
  stripeCustomerId: string | null;
}) {
  if (user.planSource === "founder") return;
  if (!user.stripeCustomerId) {
    if (user.planSource === "stripe") throw new Error("missing_billing_customer");
    return;
  }
  const stripe = getStripe();
  for await (const subscription of stripe.subscriptions.list({
    customer: user.stripeCustomerId,
    status: "all",
    limit: 100,
  })) {
    if (["canceled", "incomplete_expired"].includes(subscription.status)) continue;
    if (subscription.metadata.userId !== user.id) {
      throw new Error("subscription_owner_unverified");
    }
    const canceled = await stripe.subscriptions.cancel(subscription.id, {
      invoice_now: false,
      prorate: false,
    });
    if (canceled.status !== "canceled") throw new Error("cancellation_unconfirmed");
  }
}
