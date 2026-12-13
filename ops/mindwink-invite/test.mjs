import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const db = new DatabaseSync(":memory:");
db.exec("CREATE TABLE daily_counts(day,project,event,total INTEGER,PRIMARY KEY(day,project,event))");
const env = { DB: {
  prepare: sql => ({ bind: (...args) => () => db.prepare(sql).run(...args) }),
  batch: statements => statements.forEach(s => s()),
} };
const rows = ["view", "click"].map((kind, i) => ({ day: "2026-12-13", event: "plus_third_"+kind, total: 3-i }));
globalThis.fetch = async () => Response.json(rows);
const sync = () => worker.scheduled({}, env);
await sync();
await sync();
rows[0].total = 1;
rows[1].total = 3;
await sync();
assert.deepEqual(db.prepare("SELECT total FROM daily_counts WHERE project='mindwink'").all().map(r => r.total), [3,3]);
rows[0].event = "entry_click";
await assert.rejects(sync);
console.log("PASS SQLite: isolated events, retries, stale snapshot, invalid event");
