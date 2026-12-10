// Explicit approved-price fixtures, NOT values read from a Stripe account.
// Public /precos + /en/precos baseline 09/12/2026, docs/CHECKOUT-RECOVERY.md.
// IDs are synthetic. The handler must reference them, never create/update prices.
export const checkoutPrices = Object.freeze({
  plus_month: Object.freeze({ id: "price_fixture_plus_month", currency: "eur", unit_amount: 499, interval: "month", mode: "subscription" }),
  plus_year: Object.freeze({ id: "price_fixture_plus_year", currency: "eur", unit_amount: 3900, interval: "year", mode: "subscription" }),
  body_report: Object.freeze({ id: "price_fixture_body_report", currency: "eur", unit_amount: 900, interval: null, mode: "payment" }),
});
// stripe-mock accepts a restricted-test-shaped token with three components.
// This short literal is deliberately fake, has no Stripe account or permissions.
export const mockCredential = "rk_test_FAKEcheckout";
