// 1752: a fonte commitada do Worker mindwink-invite-sync (worker.mjs + trigger.mjs) tem de ter o sha256 do live registado em META.json.
// Falha se alguém editar a fonte sem fazer deploy (e sem reler o live) ou fizer deploy sem commitar.
import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = join(process.cwd(), "ops", "mindwink-invite");
const meta = JSON.parse(readFileSync(join(dir, "META.json"), "utf8"));

describe("ops/mindwink-invite == live registado (job 1752)", () => {
  it("é o Worker mindwink-invite-sync", () => expect(meta.worker).toBe("mindwink-invite-sync"));
  for (const [fn, v] of Object.entries<{ sha256_live: string }>(meta.ficheiros)) {
    it(`${fn}: sha256 commitado == sha256 do live registado`, () => {
      expect(v.sha256_live).toMatch(/^[0-9a-f]{64}$/);
      expect(createHash("sha256").update(readFileSync(join(dir, fn))).digest("hex")).toBe(v.sha256_live);
    });
  }
  it("não há módulos sem registo (exceto test.mjs/META.json)", () => {
    const extra = readdirSync(dir).filter((f) => f !== "META.json" && f !== "test.mjs" && !(f in meta.ficheiros));
    expect(extra).toEqual([]);
  });
});
