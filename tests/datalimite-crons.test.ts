import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";

const mailer = (file: string) => readFileSync(resolve(__dirname, "../datalimite/mailer", file), "utf8");

it("uses named weekdays for the weekly alert and preserves both daily hours", () => {
  const triggers = mailer("wrangler.toml").split("[triggers]")[1];
  const crons: string[] = JSON.parse(triggers.match(/^crons\s*=\s*(\[[^\]]+\])/m)![1]);
  for (const cron of crons) {
    expect(cron.trim().split(/\s+/)[4]).not.toMatch(/\d/);
  }
  expect(crons.sort()).toEqual(["0 6,7 * * *", "15 7 * * MON"]);
  expect(mailer("worker.js")).toContain('_event.cron !== "15 7 * * MON"');
});
