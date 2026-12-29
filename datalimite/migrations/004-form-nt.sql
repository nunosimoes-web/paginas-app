-- Additive. Rollback by reverting the handlers, retaining receipts.
CREATE TABLE IF NOT EXISTS form_nt_quota(ip TEXT PRIMARY KEY, slot INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS form_nt_receipts(kind TEXT NOT NULL, row_id INTEGER NOT NULL, notice TEXT NOT NULL,
  PRIMARY KEY(kind,row_id));
