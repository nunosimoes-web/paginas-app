-- Ordem dos eventos Stripe (PR #39). Migração aditiva: só acrescenta colunas
-- opcionais; não altera nem apaga dados. Founders não são tocados.
-- Rollback: ALTER TABLE "User" DROP COLUMN "stripeSubscriptionId",
--   DROP COLUMN "stripeSubscriptionStatus", DROP COLUMN "stripeSubscriptionCreatedAt",
--   DROP COLUMN "stripeSubscriptionEventAt";
ALTER TABLE "User"
  ADD COLUMN "stripeSubscriptionId" TEXT,
  ADD COLUMN "stripeSubscriptionStatus" TEXT,
  ADD COLUMN "stripeSubscriptionCreatedAt" TIMESTAMP(3),
  ADD COLUMN "stripeSubscriptionEventAt" TIMESTAMP(3);
