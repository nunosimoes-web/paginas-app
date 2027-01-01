import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const name = "20270101120000_signup_turnstile_fallback";
it("only adds three nullable columns: no default, no update, no delete, no constraint", () => {
  const sql = readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8").replace(/^--.*$/gm, "").replace(/\s+/g, " ").trim();
  expect(sql).toBe('ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerificationExpiresAt" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3), ADD COLUMN IF NOT EXISTS "signupTurnstileOk" BOOLEAN;');
  expect(readFileSync(`prisma/rollbacks/${name}.md`, "utf8")).toContain("founder");
});
