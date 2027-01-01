-- Additive only: three nullable columns, no default, no rewrite, no change to existing rows.
-- IF NOT EXISTS keeps this compatible with the draft email-verification migration (PR #190),
-- which adds the first two columns under the same names.
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "emailVerificationExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "signupTurnstileOk" BOOLEAN;
