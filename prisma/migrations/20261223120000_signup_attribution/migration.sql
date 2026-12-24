-- Origem do registo para campanhas de aquisição (hoje só «diaspora»).
-- Migração aditiva: duas colunas opcionais, sem valor por omissão; não altera
-- nem apaga dados, e as contas existentes (amigos incluídos) ficam a NULL.
-- Rollback: ALTER TABLE "User" DROP COLUMN "signupSource", DROP COLUMN "signupCampaign";
ALTER TABLE "User" ADD COLUMN "signupSource" TEXT;
ALTER TABLE "User" ADD COLUMN "signupCampaign" TEXT;
