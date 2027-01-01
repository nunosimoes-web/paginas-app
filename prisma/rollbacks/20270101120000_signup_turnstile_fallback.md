# Rollback: 20270101120000_signup_turnstile_fallback

Additive migration (three nullable columns on "User"). No existing row changes.

1. Application first: redeploy the imagem anterior (the previous container image). It does not read the columns.
2. The columns can stay (harmless, nullable). To remove them only if nobody needs the data:
   `ALTER TABLE "User" DROP COLUMN "signupTurnstileOk";`
   Do NOT drop `emailVerificationExpiresAt`/`emailVerifiedAt` if PR #190 is (or will be) deployed: it uses the same columns.
3. Caution: the previous image has no pending-account check, so on it a pending fallback account could sign in with just its password (it proved no mailbox). Before rolling back the application, count them (aggregate only): `emailVerificationExpiresAt IS NOT NULL AND planSource IS NULL`. Never read or touch rows with `planSource = 'founder'`.
