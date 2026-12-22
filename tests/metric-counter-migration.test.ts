import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("migração MetricCounter é aditiva: dados existentes intactos, só uma tabela nova", async () => {
  const db = await PGlite.create();
  try {
    const name = "20261211120000_metric_counter";
    const all = (await readdir("prisma/migrations")).filter((n) => /^\d/.test(n)).sort();
    for (const m of all.filter((m) => m < name)) await db.exec(await readFile(`prisma/migrations/${m}/migration.sql`, "utf8"));
    await db.exec(`INSERT INTO "User" (id,email,"passwordHash","planSource") VALUES ('f','f@example.invalid','x','founder')`);
    const tables = async () => (await db.query<{ t: string }>(`SELECT table_name t FROM information_schema.tables WHERE table_schema='public' ORDER BY 1`)).rows.map((r) => r.t);
    const before = { users: (await db.query(`SELECT * FROM "User"`)).rows, tables: await tables() };
    await db.exec(await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"));
    expect((await db.query(`SELECT * FROM "User"`)).rows).toEqual(before.users);
    expect(await tables()).toEqual([...before.tables, "MetricCounter"].sort());
    await db.exec(`DROP TABLE "MetricCounter"`); // rollback escrito na migração
    expect(await tables()).toEqual(before.tables);
  } finally { await db.close(); }
}, 30_000); // PGlite boots a fresh database under full-suite load.
