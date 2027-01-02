import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const name = "20261229050000_registration_origin";

it("apenas adiciona campos de texto opcionais, sem default ou escrita sobre contas", () => {
  const sql = readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8")
    .replace(/^--.*$/gm, "").replace(/\s+/g, " ").trim();
  expect(sql).toBe('ALTER TABLE "User" ADD COLUMN "utmSource" TEXT, ADD COLUMN "utmMedium" TEXT, ADD COLUMN "utmCampaign" TEXT, ADD COLUMN "landingReferrer" TEXT;');
  expect(readFileSync(`prisma/rollbacks/${name}.md`, "utf8")).toContain("imagem anterior");
});
