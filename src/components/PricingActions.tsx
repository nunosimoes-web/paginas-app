"use client";

import { useEffect, useRef, useState } from "react";
import { countPlus } from "@/lib/count-plus";
import { countPublic } from "./PublicCount";
import { Link } from "@/i18n/navigation";
import { PRICING_PATH } from "@/lib/entry";
import type { SubscriptionAction } from "@/lib/plan";
import { ManageSubscriptionButton } from "./ManageSubscriptionButton";
import { styles } from "./ui";

type Props = {
  plan:
    | "plus_month"
    | "plus_year"
    | "pro_month"
    | "body_month"
    | "body_year"
    | "body_report";
  action?: SubscriptionAction;
  planYear?: "plus_year" | "body_year";
  locale: string;
  subscribeLabel: string;
  requireLogin: boolean;
  countIntent?: boolean;
};

export function FreeStartLink({ locale }: { locale: string }) {
  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    countPlus("view", "free-start");
  }, []);

  return (
    <Link href="/register" className={styles.btnGhost} onClick={() => countPlus("click", "free-start")}>
      {locale === "en" ? "Start for free" : "Começar grátis"}
    </Link>
  );
}

export function PricingActions({
  plan,
  planYear,
  action = "subscribe",
  locale,
  subscribeLabel,
  requireLogin,
  countIntent = false,
}: Props) {
  const [checkoutAction, setCheckoutAction] = useState<SubscriptionAction | "sign_in" | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  const viewed = useRef(false);
  const offer = plan === "plus_month" && action === "subscribe";
  useEffect(() => {
    if (offer && !viewed.current) {
      viewed.current = true;
      countPlus("view");
    }
  }, [offer]);

  function countSubscribeClick(target?: Props["plan"]) {
    if (!offer) return;
    countPlus("click");
    if (!countIntent) return;
    if (!target) countPublic("subscribe_register_click");
    else if (target === "plus_month") countPublic("subscribe_month_click");
    else if (target === "plus_year") countPublic("subscribe_year_click");
  }

  async function go(target: Props["plan"]) {
    countSubscribeClick(target);
    setPending(target);
    setError(null);
    setPendingUrl(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: target, locale }),
      });
      if (res.status === 401 && (target === "plus_month" || target === "plus_year")) {
        setCheckoutAction("sign_in");
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; url?: string; action?: SubscriptionAction };
        if (body.error === "manage_existing_subscription") {
          setCheckoutAction(body.action === "resolve_payment" ? "resolve_payment" : "manage");
          return;
        }
        setError(body.error ?? "err");
        if (body.error === "checkout_pending" && body.url?.startsWith("https://checkout.stripe.com/")) setPendingUrl(body.url);
        setPending(null);
        return;
      }
      const { url } = (await res.json()) as { url?: string };
      if (url) window.location.href = url;
      else setError("err");
    } catch {
      setError("err");
    } finally {
      setPending(null);
    }
  }

  if (requireLogin) {
    return (
      <Link
        // Quem chega aqui sem sessão quase nunca tem conta: criar conta primeiro
        // (o ecrã tem «Já tens conta? Entrar») e voltar às camadas a seguir.
        href={{ pathname: "/register", query: { next: PRICING_PATH } }}
        className={styles.btnPrimary}
        onClick={() => countSubscribeClick()}
      >
        {subscribeLabel}
      </Link>
    );
  }

  const english = locale === "en";
  const current = checkoutAction ?? action;
  if (current === "sign_in") {
    // O login volta à página no servidor, sem guardar nem repetir a escolha.
    return (
      <div className="space-y-2">
        <p role="alert" className="text-sm text-ink">
          {english
            ? "Your session has expired. Sign in to choose your plan again."
            : "A tua sessão terminou. Entra para voltares a escolher o plano."}
        </p>
        <Link href={{ pathname: "/login", query: { next: PRICING_PATH } }} className={styles.btnPrimary}>
          {english ? "Sign in" : "Entrar"}
        </Link>
      </div>
    );
  }

  // Stripe can have newer information than the page rendered before the click.
  if (current !== "subscribe") {
    const label = current === "resolve_payment"
      ? (english ? "Resolve payment" : "Regularizar pagamento")
      : (english ? "Manage your existing subscription" : "Gerir a subscrição existente");
    return (
      <ManageSubscriptionButton
        locale={locale}
        label={label}
        errorLabel={english ? "Please try again." : "Tenta de novo."}
      />
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={styles.btnPrimary}
          disabled={pending !== null}
          onClick={() => go(plan)}
        >
          {pending === plan ? "…" : subscribeLabel}
        </button>
        {planYear ? (
          <button
            type="button"
            className={styles.btnGhost}
            disabled={pending !== null}
            onClick={() => go(planYear)}
          >
            {pending === planYear ? "…" : subscribeLabel + (locale === "en" ? " · yearly" : " · anual")}
          </button>
        ) : null}
      </div>
      {error === "checkout_pending" ? (
        <p role="status" className="text-sm">
          {locale === "en" ? "You already have a checkout open. Complete or let it expire before choosing another plan." : "Já tens um pagamento aberto. Conclui-o ou deixa-o expirar antes de escolher outro plano."}
          {pendingUrl ? <a href={pendingUrl} className="ml-2 underline">{locale === "en" ? "Resume checkout" : "Retomar pagamento"}</a> : null}
        </p>
      ) : error ? <p role="alert" className="text-xs text-clay">{locale === "en" ? "Please try again." : "Tenta de novo."}</p> : null}
    </div>
  );
}
