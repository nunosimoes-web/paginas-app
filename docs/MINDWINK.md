# Mindwink — deployment and continuity

Canonical URL: https://mindwink.cognixhub.com

Renamed from Páginas on 2026-10-29. The existing Coolify application
`z9y1h5x6kgz7xy7v2znzcr8c` and PostgreSQL database `paginas-db` are retained.
No user-data migration, new database, preference reset or content reseed is required
for the rename. Existing startup performs its usual idempotent content seed.

## Links and email

- NEXTAUTH_URL is the canonical URL above.
- Old public page URLs redirect temporarily (307), preserving paths and query parameters.
- Old API URLs remain served for scheduled tasks and tracking links.
- NEXTAUTH_SECRET and the existing `paginas-daily-<user>-<day>` idempotency key
  must remain unchanged. Changing them can invalidate old links or duplicate mail.
- Resend remains the sender. Display name: Mindwink. The authenticated sender
  address is hello@mindwink.cognixhub.com; replies and SUPPORT_EMAIL go to that
  monitored Hostinger mailbox. SPF, DKIM and DMARC verified.
- Do not run the daily-send or daily-report endpoints as deployment smoke tests:
  they send real messages. Test rendering and signed-link verification without sending.
- The approved one-time service announcement was delivered to all 8 existing
  accounts on 2026-10-29, using their saved locale (all pt-PT). Do not resend.
  Existing daily-mail choices were left unchanged (7 enabled, 1 disabled).
  A private per-recipient ledger and stable Resend idempotency keys prevent duplicates.

## Rollback

Keep both old hosts configured in Coolify and retain the existing database and secrets.
Restore the previous source revision and NEXTAUTH_URL/EMAIL_FROM values if needed.
Database restoration is unnecessary for a presentation/domain rollback. Never restore
an older backup over newer user activity without a separately reviewed recovery plan.

## Future public signup

The existing emailDaily preferences are preserved. New accounts are created with
emailDaily=false and make an explicit, unselected-by-default choice in onboarding.
The choice is stored only in the existing `emailDaily` column. This release has no
Prisma schema change and no migration. What changes in processing: registration
stores the chosen locale in the existing `locale` column; the landing sampler keeps
one theme in sessionStorage (never sent); `/today` reads activity dates (never
content or mood values) for suggestions; `/api/metrics` adds aggregate D1/D7; the
quick check-in on `/today` is a second entry point to the existing mood record.
Keep any future promotional email permission separate.

## Crisis contacts

`src/components/CrisisContacts.tsx` shows official numbers only, checked at the source
on 2026-11-27: SNS 24 psychological counselling, 808 24 24 24 option 4, 24 h/7 days,
and 112 for emergencies (https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/).
It appears next to writing and check-ins, including the quick check-in on `/today`
(new accounts only; friends keep the old screens), on `/terapeutas`, on the
invite page and on the landing FAQ. Re-check the source before changing a number.

## Health-data consent, therapist unlink, DPIA

Not in production. Proposals for the owner's decision live outside the repo
(agentes/trabalho/claude-quota-2511/mindwink-terapeutas/produto/). Until then the
client ends a therapist link through support, or by deleting the account.

## Existing accounts (friends) see nothing new

`src/lib/audience.ts` is the single gate. An account is protected when
`planSource === "founder"` or when it was created before `EXISTING_ACCOUNTS_BEFORE`.
Any new in-app UI must go through it; `tests/founder-ui.test.tsx` renders the real
pages as a friend and fails on any price, upsell or new text. If a friend registers
between that date and the deploy, move the constant forward before deploying.

## Public entry points

- `/terapeutas` (and `/en/terapeutas`): free client linking. Only signed-out visitors see the planned Therapist Pro price (€12/month). No purchase action.
- `/convite/CODE`: invite link, noindex, no database lookup. The code survives
  register, login, language switch and onboarding (`src/lib/entry.ts`).
- The theme picked in the landing sampler stays in sessionStorage; it is never sent
  in a URL or to analytics.
- `/robots.txt` allows indexing only on the canonical URL; previews are disallowed.
- `/api/metrics` now includes `activation` (D1, D7), excluding existing accounts.

## Consent and marketing tags

`MARKETING_GTM_ID` is a server-side optional environment variable.
Current container: GTM-WBZS8WQJ, account CognixHub (6400945586), container
284226241, initial published version 2. Owner: nuno.simoes@paginasemetaforas.pt.
The consent manager is available on the landing and legal pages, including for
signed-in visitors who want to withdraw earlier permission. Only the anonymous
landing may load tags. Authenticated users,
account forms, support, signed links, journals, check-ins and therapist pages do
not load GTM. Consent is denied by default (basic mode: no Google requests before
a positive choice). Analytics and advertising permissions are separate; choices
expire after 180 days. Withdrawal reloads the document to stop loaded scripts,
including across tabs. Consent does not change daily-email preferences.

The GTM container must contain only reviewed, purpose-gated tags. Meta/TikTok
tags require explicit additional advertising consent checks in GTM. No all-pages
or history triggers, form/DOM scraping, automatic advanced matching, user IDs,
emails, journal content, mood values or health-related audience segments.
The only event emitted is `mw_public_page_view` with product, locale and clean
public path/URL. Landing URLs with queries or fragments are not tagged. When tags
are active, links away from the landing page force a new document so listeners
cannot survive a client-side transition into private pages.

GTM is a dispatcher, not an audience store. An empty container does not create
advertising audiences. Each network needs its own account and pixel/dataset ID.
Conversions API is network-specific, still requires consent and has no automatic
retroactive history. Use the same event_id for browser/server deduplication if
server delivery is added later; never include private product data.

When adding new advertising recipients, update privacy disclosures and increment
the consent schema/key to ask for fresh permission before activating those tags.
