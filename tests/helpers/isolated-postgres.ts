import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// A fresh in-memory PostgreSQL engine: never reads DATABASE_URL or real data.
// One connection, as required by PGlite. Native PostgreSQL concurrency/lock
// scheduling is an additional deployment check, not simulated by this harness.
export async function isolatedPostgres() {
  const db = await PGlite.create();
  const migrations = (await readdir("prisma/migrations")).filter((n) => /^\d/.test(n)).sort();
  for (const migration of migrations) {
    await db.exec(await readFile(`prisma/migrations/${migration}/migration.sql`, "utf8"));
  }
  const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port: 0 });
  await server.start();
  const prisma = new PrismaClient({ adapter: new PrismaPg({
    connectionString: `postgresql://postgres@${server.getServerConn()}/postgres`, max: 1,
  }) });
  return { db, prisma, migrations, async close() {
    await prisma.$disconnect();
    await server.stop();
    await db.close();
  } };
}
