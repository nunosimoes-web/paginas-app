-- confirmed_at, token and unsubscribed_at remain exclusively for weekly alerts.
ALTER TABLE subscribers ADD COLUMN personal_pending TEXT;
ALTER TABLE subscribers ADD COLUMN personal_requested_at TEXT;
ALTER TABLE subscribers ADD COLUMN personal_confirmed_at TEXT;
ALTER TABLE subscribers ADD COLUMN personal_stopped_at TEXT;
ALTER TABLE subscribers ADD COLUMN personal_key TEXT;
ALTER TABLE subscribers ADD COLUMN calendar_key TEXT;
ALTER TABLE subscribers ADD COLUMN personal_unsub TEXT;
ALTER TABLE subscribers ADD COLUMN pioneer INTEGER NOT NULL DEFAULT 0;
ALTER TABLE subscribers ADD COLUMN pioneer_no INTEGER;
CREATE UNIQUE INDEX personal_pending_idx ON subscribers(personal_pending);
CREATE UNIQUE INDEX personal_key_idx ON subscribers(personal_key);
CREATE UNIQUE INDEX calendar_key_idx ON subscribers(calendar_key);
CREATE UNIQUE INDEX personal_unsub_idx ON subscribers(personal_unsub);
CREATE UNIQUE INDEX pioneer_number ON subscribers(pioneer_no);

-- A non-identifying high-water mark prevents reuse after hard deletion.
CREATE TABLE pioneer_count (id INTEGER PRIMARY KEY CHECK(id=1), n INTEGER NOT NULL CHECK(n BETWEEN 0 AND 1000));
INSERT INTO pioneer_count VALUES (1,0);
CREATE TRIGGER allocate_pioneer AFTER UPDATE OF personal_confirmed_at ON subscribers
WHEN OLD.personal_confirmed_at IS NULL AND NEW.personal_confirmed_at IS NOT NULL
 AND (SELECT n FROM pioneer_count WHERE id=1) < 1000
BEGIN
 UPDATE pioneer_count SET n=n+1 WHERE id=1;
 UPDATE subscribers SET pioneer=1, pioneer_no=(SELECT n FROM pioneer_count WHERE id=1) WHERE id=NEW.id;
END;

CREATE TABLE personal_dates (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
 title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 80),
 date TEXT NOT NULL, rule TEXT NOT NULL, offsets TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at TEXT
);
CREATE INDEX dates_by_owner ON personal_dates(subscriber_id,date);
CREATE TABLE reminders_sent (
 date_id INTEGER NOT NULL REFERENCES personal_dates(id) ON DELETE CASCADE,
 occurrence TEXT NOT NULL, offset INTEGER NOT NULL, sent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(date_id,occurrence,offset)
);
CREATE TABLE personal_dispatch (
 subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
 day TEXT NOT NULL, status TEXT NOT NULL, PRIMARY KEY(subscriber_id,day)
);
