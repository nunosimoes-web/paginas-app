import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";

const root = path.resolve(__dirname, "../datalimite");

function build(root: string, dist: string, date: string) {
  execFileSync(process.execPath, [path.join(root, "build.mjs")], {
    env: { ...process.env, BASE_URL: "https://www.datalimite.pt", BUILD_DATE: date, DIST_DIR: dist },
  });
  const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
  return Object.fromEntries([...sitemap.matchAll(
    /<url><loc>https:\/\/www\.datalimite\.pt([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g,
  )].map(([, url, date]) => [url, date]));
}

it("mantém o lastmod num rebuild e usa a alteração na fonte só no URL afetado", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "dl-lastmod-"));
  try {
    const source = path.join(temp, "source");
    fs.cpSync(root, source, { recursive: true, filter: (entry) => entry !== path.join(root, "dist") });
    const dist = path.join(temp, "dist");
    const before = build(source, dist, "2026-12-27");
    const rebuilt = build(source, dist, "2026-12-28");
    expect(rebuilt).toEqual(before);
    expect(new Set(Object.values(before)).size).toBeGreaterThan(1);
    const editorial = JSON.parse(fs.readFileSync(path.join(source, "lastmod.json"), "utf8"));
    expect(before["/"]).toBe(editorial["/"]);

    const fiscalPath = path.join(source, "data", "fiscal.json");
    const fiscal = JSON.parse(fs.readFileSync(fiscalPath, "utf8"));
    const prazo = fiscal[0];
    const url = `/${prazo.id}/`;
    expect(before[url]).toMatch(/^2026-12-\d\d$/);
    prazo.atualizado = "2026-12-28";
    prazo.resumo += " Informação nova.";
    fs.writeFileSync(fiscalPath, JSON.stringify(fiscal));
    expect(build(source, dist, "2026-12-28")).toEqual({ ...before, [url]: "2026-12-28" });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
