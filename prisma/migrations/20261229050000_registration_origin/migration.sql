-- Rollback operacional: voltar à imagem anterior e manter as colunas opcionais.
ALTER TABLE "User"
  ADD COLUMN "utmSource" TEXT,
  ADD COLUMN "utmMedium" TEXT,
  ADD COLUMN "utmCampaign" TEXT,
  ADD COLUMN "landingReferrer" TEXT;
