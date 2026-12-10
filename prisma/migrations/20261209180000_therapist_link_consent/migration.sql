-- Additive. Never backfill consent for existing links or founders.
-- linkId survives ClientLink deletion so withdrawal proof is retained.
CREATE TABLE "TherapistConsent" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "therapistId" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "givenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "locale" TEXT NOT NULL,
  "textVersion" TEXT NOT NULL,
  "withdrawnAt" TIMESTAMP(3),
  CONSTRAINT "TherapistConsent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TherapistConsent_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "TherapistConsent_linkId_key" ON "TherapistConsent"("linkId");
CREATE INDEX "TherapistConsent_userId_purpose_idx" ON "TherapistConsent"("userId", "purpose");
