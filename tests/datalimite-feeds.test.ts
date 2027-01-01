// datalimite.pt: os feeds RSS/JSON não podem envelhecer entre builds (data de build do dia, sem prazos passados, sem «Faltam N dias»).
import { describe, it, expect, beforeAll } from "vitest";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const HOJE = "2026-12-26";
let dist = "";
beforeAll(() => {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), "dl-feeds-"));
  execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, BUILD_DATE: HOJE, DIST_DIR: dist }, stdio: "pipe" });
}, 120000);

describe("datalimite: feeds frescos", () => {
  it("RSS: lastBuildDate é a data da build, itens só de hoje em diante, sem contagem estática de dias", () => {
    const xml = fs.readFileSync(path.join(dist, "feed.xml"), "utf8");
    expect(xml).toContain("<lastBuildDate>Sat, 26 Dec 2026 00:00:00 GMT</lastBuildDate>");
    expect(xml).not.toMatch(/Faltam \d+ dias/);
    const datas = [...xml.matchAll(/<title>[^<]* — (\d{4}-\d{2}-\d{2})<\/title>/g)].map((m) => m[1]);
    expect(datas.length).toBeGreaterThan(0);
    for (const d of datas) expect(d >= HOJE, d).toBe(true);
    expect(xml).toMatch(/Data-limite: \d{1,2} de [a-zç]+ de \d{4}\./);
  });
  it("JSON Feed: nenhum item com prazo passado e sem contagem estática", () => {
    const j = JSON.parse(fs.readFileSync(path.join(dist, "feed.json"), "utf8"));
    expect(j.items.length).toBeGreaterThan(0);
    for (const it of j.items) {
      expect(it.id.slice(-10) >= HOJE, it.id).toBe(true);
      expect(it.content_text).not.toMatch(/Faltam \d+ dias/);
    }
  });
});
