import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

const name = "20261222120000_therapist_interest";

it("migração TherapistInterest é aditiva, tem vista por dia e o rollback repõe o estado anterior", async () => {
  const db = await PGlite.create();
  try {
    const all = (await readdir("prisma/migrations")).filter((n) => /^\d/.test(n)).sort();
    expect(all).toContain(name); // migrações posteriores não a invalidam: só se aplicam as anteriores
    for (const m of all.filter((m) => m < name)) await db.exec(await readFile(`prisma/migrations/${m}/migration.sql`, "utf8"));
    await db.exec(`INSERT INTO "User" (id,email,"passwordHash","planSource") VALUES ('f','f@example.invalid','x','founder')`);
    const objects = async () => (await db.query<{ t: string }>(`SELECT table_name t FROM information_schema.tables WHERE table_schema='public' ORDER BY 1`)).rows.map((r) => r.t);
    const before = { users: (await db.query(`SELECT * FROM "User"`)).rows, objects: await objects() };

    await db.exec(await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"));
    expect((await db.query(`SELECT * FROM "User"`)).rows).toEqual(before.users);
    expect(await objects()).toEqual([...before.objects, "TherapistInterest", "TherapistInterestDaily"].sort());

    // Email único; a vista conta por dia de Lisboa.
    const row = (id: string, email: string, at: string) => db.query(
      `INSERT INTO "TherapistInterest" (id,email,name,profession,practice,"consentText","createdAt","ackSentAt") VALUES ($1,$2,'N','psicologo','ambos','c',$3::timestamp, CASE WHEN $1<>'c' THEN $3::timestamp END)`, [id, email, at]);
    await row("a", "a@example.invalid", "2026-12-22 10:00:00");
    await row("b", "b@example.invalid", "2026-12-22 23:30:00"); // 23:30 UTC = 23:30 Lisboa (inverno)
    await row("c", "c@example.invalid", "2026-12-23 00:30:00");
    await expect(row("d", "a@example.invalid", "2026-12-23 09:00:00")).rejects.toThrow();
    const daily = (await db.query<{ day: Date | string; requests: number; acknowledged: number }>(`SELECT * FROM "TherapistInterestDaily" ORDER BY day`)).rows;
    expect(daily.map((r) => [String(r.day instanceof Date ? r.day.toISOString().slice(0, 10) : r.day).slice(0, 10), r.requests, r.acknowledged]))
      .toEqual([["2026-12-22", 2, 2], ["2026-12-23", 1, 0]]);

    // Rollback escrito. O histórico do Prisma não existe no PGlite: cria-se só para o DELETE final.
    await db.exec(`CREATE TABLE "_prisma_migrations" (migration_name text); INSERT INTO "_prisma_migrations" VALUES ('${name}')`);
    await db.exec(await readFile(`prisma/rollbacks/${name}.down.sql`, "utf8"));
    expect((await db.query(`SELECT * FROM "_prisma_migrations"`)).rows).toEqual([]);
    await db.exec(`DROP TABLE "_prisma_migrations"`);
    expect(await objects()).toEqual(before.objects);
    expect((await db.query(`SELECT * FROM "User"`)).rows).toEqual(before.users);
  } finally { await db.close(); }
});
