// Manual UTC snapshot of cumulative totals, never sum across days.
// Pass the protected /api/metrics response via stdin to node entry.ts.
// Submit the resulting statement and bindings to cognixhub-public-metrics.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const fields = ["therapistAccounts", "invitesGenerated", "invitesAccepted", "onboardingsCompleted"];

export function snapshot(metrics: Record<string, unknown>, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const params = fields.flatMap((field) => {
    const n = metrics[field];
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0) throw new Error(field);
    return [day, "entry_snapshot_" + field, n];
  });
  const values = fields.map(() => "(?, 'mindwink', ?, ?)").join(", ");
  return {
    sql: "INSERT INTO daily_counts(day,project,event,total) VALUES " + values +
      " ON CONFLICT(day,project,event) DO UPDATE SET total=excluded.total",
    params,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(snapshot(JSON.parse(readFileSync(0, "utf8")))));
}
