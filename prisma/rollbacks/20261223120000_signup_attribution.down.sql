-- Rollback de 20261223120000_signup_attribution: retira as duas colunas de origem do registo.
-- Perde apenas a atribuição das contas criadas desde a migração; nada mais.
ALTER TABLE "User" DROP COLUMN "signupSource";
ALTER TABLE "User" DROP COLUMN "signupCampaign";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261223120000_signup_attribution';
