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
    const editorial = JSON.parse(fs.readFileSync(path.join(source, "lastmod.json"), "utf8")) as Record<string, string>;
    const latest = Object.values(editorial).sort().at(-1)!;
    const next = new Date(Date.parse(latest) + 86400000).toISOString().slice(0, 10);
    const before = build(source, dist, latest);
    // Na viragem do mês, a página do mês que terminou sai do sitemap (comportamento esperado do build).
    if (latest.slice(0, 7) !== next.slice(0, 7)) delete before[`/${latest.slice(0, 7).replace("-", "/")}/`];
    const rebuilt = build(source, dist, next);
    expect(rebuilt).toEqual(before);
    expect(new Set(Object.values(before)).size).toBeGreaterThan(1);
    expect(before["/"]).toBe(editorial["/"]);

    const fiscalPath = path.join(source, "data", "fiscal.json");
    const fiscal = JSON.parse(fs.readFileSync(fiscalPath, "utf8"));
    const prazo = fiscal[0];
    const url = `/${prazo.id}/`;
    expect(before[url]).toMatch(/^\d{4}-\d{2}-\d\d$/);
    prazo.verificado = next;
    fs.writeFileSync(fiscalPath, JSON.stringify(fiscal));
    expect(build(source, dist, next)).toEqual(before);
    prazo.atualizado = next;
    prazo.resumo += " Informação nova.";
    fs.writeFileSync(fiscalPath, JSON.stringify(fiscal));
    expect(build(source, dist, next)).toEqual({ ...before, [url]: next });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
