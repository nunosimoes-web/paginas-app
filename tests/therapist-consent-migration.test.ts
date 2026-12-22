import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";

it("additive C2 upgrade preserves existing users, links and health data without fabricating proof", async () => {
  const db = await PGlite.create();
  try {
    const migrations = (await readdir("prisma/migrations")).filter((n) => /^\d/.test(n)).sort();
    const consentMigration = "20261209180000_therapist_link_consent";
    for (const migration of migrations.filter((m) => m < consentMigration)) {
      await db.exec(await readFile(`prisma/migrations/${migration}/migration.sql`, "utf8"));
    }
    await db.exec(`
      INSERT INTO "User" (id, email, "passwordHash", "planSource") VALUES
        ('founder', 'founder@example.invalid', 'synthetic', 'founder'),
        ('ther', 'ther@example.invalid', 'synthetic', NULL);
      INSERT INTO "ClientLink" (id, "therapistId", "clientId", "inviteCode", status)
        VALUES ('legacy', 'ther', 'founder', 'ABCD-EFGH', 'active');
      INSERT INTO "JournalEntry" (id, "userId", body) VALUES ('j1','founder','Synthetic note');
      INSERT INTO "MoodCheckIn" (id, "userId", mood) VALUES ('m1','founder',3);
    `);
    const tables = ['User', 'ClientLink', 'JournalEntry', 'MoodCheckIn'];
    const snapshot = () => Promise.all(tables.map((t) => db.query(`SELECT * FROM "${t}" ORDER BY id`)));
    const before = await snapshot();
    await db.exec(await readFile(`prisma/migrations/${consentMigration}/migration.sql`, "utf8"));
    expect(await snapshot()).toEqual(before);
    expect((await db.query('SELECT * FROM "TherapistConsent"')).rows).toEqual([]);
    const columns = await db.query<{ column_name: string }>(`SELECT column_name FROM information_schema.columns WHERE table_name = 'TherapistConsent' ORDER BY ordinal_position`);
    expect(columns.rows.map((r) => r.column_name)).toEqual([
      'id','userId','linkId','therapistId','purpose','givenAt','locale','textVersion','withdrawnAt',
    ]);
    // Legacy application SQL still works with the additive schema. Rollback
    // must keep this table: disconnect proof must survive ClientLink deletion.
    await db.exec(`INSERT INTO "TherapistConsent" (id,"userId","linkId","therapistId",purpose,locale,"textVersion")
      VALUES ('c1','founder','legacy','ther','therapist_link','en','synthetic-test-version')`);
    await expect(db.exec(`INSERT INTO "TherapistConsent" (id,"userId","linkId","therapistId",purpose,locale,"textVersion")
      VALUES ('c2','founder','legacy','ther','therapist_link','en','synthetic-test-version')`)).rejects.toThrow();
    await db.exec(`BEGIN; DELETE FROM "ClientLink" WHERE id='legacy'; UPDATE "TherapistConsent" SET "withdrawnAt"=CURRENT_TIMESTAMP WHERE id='c1'; COMMIT;`);
    expect((await db.query<{ withdrawnAt: Date }>('SELECT "withdrawnAt" FROM "TherapistConsent"')).rows[0].withdrawnAt).toBeInstanceOf(Date);
    expect((await db.query('SELECT * FROM "JournalEntry"')).rows).toHaveLength(1);
    expect((await db.query('SELECT * FROM "MoodCheckIn"')).rows).toHaveLength(1);
  } finally { await db.close(); }
}, 30_000); // PGlite boots a fresh database under full-suite load.
