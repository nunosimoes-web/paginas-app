-- Additive only. Apply before enabling the handlers. Rollback: restore the old handlers and keep this table.
-- No automated mail, enrolment or reporting reads these unverified requests.
CREATE TABLE IF NOT EXISTS siteverify_pending (
  form TEXT NOT NULL CHECK (form IN ('A','B','alerta')),
  email TEXT NOT NULL,
  fields TEXT NOT NULL,
  consent_at TEXT NOT NULL,
  unverified INTEGER NOT NULL CHECK (unverified = 1),
  PRIMARY KEY (form, email)
);
