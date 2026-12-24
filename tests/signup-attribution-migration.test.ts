import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

const name = "20261223120000_signup_attribution";

it("migração da origem do registo é aditiva: amigos e contas existentes ficam a NULL e o rollback repõe tudo", async () => {
  const db = await PGlite.create();
  try {
    const all = (await readdir("prisma/migrations")).filter((n) => /^\d/.test(n)).sort();
    expect(all).toContain(name);
    for (const m of all.filter((m) => m < name)) await db.exec(await readFile(`prisma/migrations/${m}/migration.sql`, "utf8"));
    await db.exec(`INSERT INTO "User" (id,email,"passwordHash","planSource") VALUES ('f','f@example.invalid','x','founder')`);
    await db.exec(`INSERT INTO "User" (id,email,"passwordHash") VALUES ('n','n@example.invalid','x')`);
    const cols = async () => (await db.query<{ c: string }>(`SELECT column_name c FROM information_schema.columns WHERE table_name='User' ORDER BY 1`)).rows.map((r) => r.c);
    const before = { users: (await db.query(`SELECT * FROM "User" ORDER BY id`)).rows, cols: await cols() };

    await db.exec(await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"));
    expect(await cols()).toEqual([...before.cols, "signupCampaign", "signupSource"].sort());
    const after = (await db.query<Record<string, unknown>>(`SELECT * FROM "User" ORDER BY id`)).rows;
    expect(after.every((u) => u.signupSource === null && u.signupCampaign === null)).toBe(true);
    // Os valores antigos não mudam; só aparecem as duas colunas novas, vazias.
    const strip = (u: Record<string, unknown>) => Object.fromEntries(Object.entries(u).filter(([k]) => k !== "signupSource" && k !== "signupCampaign"));
    expect(after.map(strip)).toEqual(before.users);

    await db.exec(`CREATE TABLE "_prisma_migrations" (migration_name text); INSERT INTO "_prisma_migrations" VALUES ('${name}')`);
    await db.exec(await readFile(`prisma/rollbacks/${name}.down.sql`, "utf8"));
    expect((await db.query(`SELECT * FROM "_prisma_migrations"`)).rows).toEqual([]);
    await db.exec(`DROP TABLE "_prisma_migrations"`);
    expect(await cols()).toEqual(before.cols);
    expect((await db.query(`SELECT * FROM "User" ORDER BY id`)).rows).toEqual(before.users);
  } finally { await db.close(); }
}, 60000);
