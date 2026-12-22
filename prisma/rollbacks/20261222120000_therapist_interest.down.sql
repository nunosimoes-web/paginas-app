-- Rollback da migração 20261222120000_therapist_interest.
-- Apaga só o que essa migração criou. Os pedidos guardados perdem-se: se for preciso
-- conservá-los, exportar antes:  \copy "TherapistInterest" TO 'therapist-interest.csv' CSV HEADER
-- Depois, retirar a linha da migração do histórico do Prisma:
--   DELETE FROM "_prisma_migrations" WHERE migration_name = '20261222120000_therapist_interest';
BEGIN;
DROP VIEW IF EXISTS "TherapistInterestDaily";
DROP TABLE IF EXISTS "TherapistInterest";
DELETE FROM "_prisma_migrations" WHERE migration_name = '20261222120000_therapist_interest';
COMMIT;
