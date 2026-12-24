import type { Plan, User } from "@prisma/client";
import { pioneerExpired } from "./pioneers";

// Helpers de plano. A regra fixa: utilizadores "founder" (os 7 amigos atuais)
// têm acesso a tudo e nunca veem paywall, upsell, banner ou preço.

export type PlanContext = {
  plan: Plan;
  planSource: string | null;
};

export function isFounder(u: Pick<User, "planSource">): boolean {
  return u.planSource === "founder";
}

export function hasPlusAccess(
  u: Pick<User, "plan" | "planSource"> & Partial<Pick<User, "planRenewsAt">>,
): boolean {
  // Founder vê tudo. Caso contrário precisa de plano PLUS ou THERAPIST_PRO
  // (pro inclui o lado pessoal da app).
  if (isFounder(u)) return true;
  // «Terapeutas pioneiros»: o mês grátis acaba na data, mesmo antes de o plano
  // ser devolvido a FREE na base de dados.
  if (pioneerExpired({ planSource: u.planSource, planRenewsAt: u.planRenewsAt ?? null })) return false;
  return u.plan === "PLUS" || u.plan === "THERAPIST_PRO";
}

export function hasTherapistPro(u: Pick<User, "plan" | "planSource" | "role">): boolean {
  if (isFounder(u)) return true;
  return u.plan === "THERAPIST_PRO";
}

export function showPaywall(u: Pick<User, "planSource" | "plan">): boolean {
  if (isFounder(u)) return false;
  return u.plan === "FREE";
}

export type SubscriptionAction = "subscribe" | "manage" | "resolve_payment";

/** A customer or one-off purchase alone is not a subscription.
 * Unknown states on an existing subscription must never allow a duplicate. */
export function subscriptionAction(subscription: { status: string | null } | null): SubscriptionAction {
  if (!subscription) return "subscribe";
  switch (subscription.status) {
    case "canceled":
    case "incomplete_expired":
      return "subscribe";
    case "unpaid":
    case "incomplete":
    case "past_due":
      return "resolve_payment";
    default:
      return "manage";
  }
}
