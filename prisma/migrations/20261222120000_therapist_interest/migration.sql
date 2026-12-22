-- Pedidos de acesso antecipado de terapeutas (formulário em /terapeutas).
-- Migração aditiva: cria uma tabela e uma vista novas; não altera nem apaga dados.
-- Rollback: prisma/rollbacks/20261222120000_therapist_interest.down.sql
--   (DROP VIEW "TherapistInterestDaily"; DROP TABLE "TherapistInterest";)
CREATE TABLE "TherapistInterest" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "profession" TEXT NOT NULL,
    "orderNumber" TEXT,
    "practice" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'pt-PT',
    "source" TEXT,
    "consentText" TEXT NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ackSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TherapistInterest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TherapistInterest_email_key" ON "TherapistInterest"("email");
CREATE INDEX "TherapistInterest_createdAt_idx" ON "TherapistInterest"("createdAt");

-- Vista de métricas: pedidos por dia (hora de Lisboa). Sem dados pessoais.
CREATE VIEW "TherapistInterestDaily" AS
SELECT (("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Lisbon')::date AS "day",
       count(*)::int AS "requests",
       count("ackSentAt")::int AS "acknowledged"
FROM "TherapistInterest"
GROUP BY 1;
