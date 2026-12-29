-- Additive only. Isolated from subscribers, pedidos and all mail.
-- Expire pending contacts after 30 days from first receipt, never extend on retry.
CREATE TABLE IF NOT EXISTS form_nt_quota(ip TEXT PRIMARY KEY, slot INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS form_nt_receipts(
  form TEXT NOT NULL CHECK(form IN ('A','B','alerta')),
  email TEXT NOT NULL,
  locale TEXT NOT NULL CHECK(locale='pt-PT'),
  notice TEXT NOT NULL CHECK(notice='[SEM TURNSTILE]'),
  received_at TEXT NOT NULL,
  PRIMARY KEY(form,email)
);
CREATE INDEX IF NOT EXISTS form_nt_received ON form_nt_receipts(received_at);
