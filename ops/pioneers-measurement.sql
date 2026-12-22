-- «Terapeutas pioneiros»: medição. Só leitura, só agregados (sem emails nem ids).
-- Fonte: base da app (Postgres). Founders fora: planSource='founder' ou conta
-- criada antes de 2026-11-27 14:00 UTC (EXISTING_ACCOUNTS_BEFORE).
-- Substituir __LAUNCH__ pela data/hora em que a bandeira MW_PIONEERS_ENABLED
-- foi ligada (ex.: '2027-01-05 09:00+00'). Cada bloco é independente.

-- Q1. Clientes ligados por terapeuta (distribuição: quantos terapeutas têm 0, 1, 2, 3+ clientes).
-- name: clients_per_therapist
WITH fresh AS (
  SELECT id FROM "User"
  WHERE "planSource" IS DISTINCT FROM 'founder' AND "createdAt" >= TIMESTAMPTZ '2026-11-27 14:00+00'
), per AS (
  SELECT t.id AS therapist_id,
         count(l.id) FILTER (WHERE l.status = 'active' AND l."clientId" IN (SELECT id FROM fresh)) AS clients
  FROM "User" t
  LEFT JOIN "ClientLink" l ON l."therapistId" = t.id
  WHERE t.role = 'THERAPIST' AND t.id IN (SELECT id FROM fresh)
  GROUP BY t.id
)
SELECT CASE WHEN clients >= 3 THEN '3+' ELSE clients::text END AS clients_linked,
       count(*)::int AS therapists
FROM per GROUP BY 1 ORDER BY 1;

-- Q2. Contas novas por convite desde o lançamento (consentimento = momento da ligação).
-- name: accounts_by_invite
SELECT count(DISTINCT c."userId")::int AS accounts_by_invite,
       count(DISTINCT c."userId") FILTER (WHERE u."planSource" IN ('pioneer', 'pioneer_ended'))::int AS got_free_month,
       count(DISTINCT c."therapistId")::int AS therapists_with_new_clients
FROM "TherapistConsent" c
JOIN "User" u ON u.id = c."userId"
JOIN "User" t ON t.id = c."therapistId"
WHERE c."givenAt" >= TIMESTAMPTZ '__LAUNCH__'
  AND u."planSource" IS DISTINCT FROM 'founder' AND u."createdAt" >= TIMESTAMPTZ '2026-11-27 14:00+00'
  AND t."planSource" IS DISTINCT FROM 'founder' AND t."createdAt" >= TIMESTAMPTZ '2026-11-27 14:00+00';

-- Q3. Plus pago depois do mês grátis. Coorte = ligados por convite desde o lançamento.
-- O mês grátis NÃO conta como venda: só conta subscrição Stripe (stripeSubscriptionCreatedAt).
-- Quem paga passa a planSource='stripe' e perde a marca 'pioneer', por isso a coorte
-- define-se pelo consentimento e não pelo plano.
-- name: plus_after_month
WITH cohort AS (
  SELECT DISTINCT ON (c."userId") c."userId", c."givenAt", u."stripeSubscriptionCreatedAt" AS paid_at
  FROM "TherapistConsent" c
  JOIN "User" u ON u.id = c."userId"
  JOIN "User" t ON t.id = c."therapistId"
  WHERE c."givenAt" >= TIMESTAMPTZ '__LAUNCH__'
    AND u."planSource" IS DISTINCT FROM 'founder' AND u."createdAt" >= TIMESTAMPTZ '2026-11-27 14:00+00'
    AND t."planSource" IS DISTINCT FROM 'founder' AND t."createdAt" >= TIMESTAMPTZ '2026-11-27 14:00+00'
  ORDER BY c."userId", c."givenAt"
)
SELECT count(*)::int AS cohort,
       count(*) FILTER (WHERE "givenAt" + interval '30 days' <= now())::int AS month_ended,
       count(*) FILTER (WHERE paid_at IS NOT NULL AND paid_at < "givenAt" + interval '30 days')::int AS paid_during_month,
       count(*) FILTER (WHERE paid_at IS NOT NULL AND paid_at >= "givenAt" + interval '30 days')::int AS paid_after_month
FROM cohort;
