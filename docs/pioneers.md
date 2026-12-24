# «Terapeutas pioneiros» — 1 month of Plus for clients who join through a therapist's invite

Status: built, **flag OFF**. Nothing is shown, granted or charged until `MW_PIONEERS_ENABLED=1`.

## What it does (flag on)
A non-founder FREE account that claims an existing therapist invite code (`connectWithCode`) gets 30 days of Plus:
`plan=PLUS, planSource="pioneer", planRenewsAt=<end of month>`. No card, no Stripe customer/subscription/checkout, no renewal, no charge.
At the end the account returns to `plan=FREE, planSource="pioneer_ended", planRenewsAt=null` (the marker means "month already used").

## Where it lives
- `src/lib/pioneers.ts` — flag, eligibility, grant, expiry. Imports no Stripe.
- `connect/actions.ts` — grant inside the existing link transaction, only when the flag is `"1"`. Result is exactly `{ ok: true }` when off.
- `src/lib/plan.ts` — `hasPlusAccess` is false for an expired pioneer month (access ends on the date even before the row is rewritten).
- `src/lib/session.ts` — `getCurrentUser` moves an expired pioneer to FREE on first request (in-memory check only for every other account).
- `src/app/api/cron/pioneers-expire` — safety-net sweep (`x-cron-secret`), **not scheduled**.
- Client confirmation text: `connect.pioneerDone` (PT/EN), shown only when the grant happened in that request.
- No schema migration.

## Rules enforced (tests in `tests/pioneers*.test.ts`)
- Founders never touched: client founder (`planSource=founder` or created before 2026-11-27 14:00 UTC) and invites from a founder therapist grant nothing, show nothing, and leave the row byte-identical.
- Once per account; only for FREE accounts with no plan source and no Stripe subscription.
- No Stripe call (module has no Stripe import; `getStripe` is a failing spy in the tests).
- Expiry works with the flag off, so turning the flag off never leaves free Plus behind.

## Turn on / off / rollback
- On: set `MW_PIONEERS_ENABLED=1` and redeploy; schedule `GET /api/cron/pioneers-expire` daily with `x-cron-secret`.
- Off: unset the flag. Existing months still end on their date.
- Revert everything: revert this PR. To end all running months at once: `UPDATE "User" SET plan='FREE', "planSource"='pioneer_ended', "planRenewsAt"=NULL WHERE "planSource"='pioneer';`

## Known limits (for the decision)
- A therapist could create throwaway accounts to farm months. Mitigated only by "once per account" and consent per link; consider a per-therapist cap before launch.
- Anyone who pays Stripe Plus becomes `planSource="stripe"`, so the pioneer marker is lost; measurement therefore uses the consent timestamp (`ops/pioneers-measurement.sql`).
- The free month is not a sale: counts of "Plus" must use `planSource='stripe'`, not `plan='PLUS'`.
- Open Plus checkout bugs (`mw-plus-*`, PRs #50–#59) are untouched and belong to the Codex cycle.
