// O plano de medição corre contra a base real (PGlite) e exclui os founders.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isolatedPostgres } from "./helpers/isolated-postgres";

let database: Awaited<ReturnType<typeof isolatedPostgres>>;
beforeAll(async () => { database = await isolatedPostgres(); });
afterAll(async () => { await database?.close(); });

const queries = Object.fromEntries(
  readFileSync("ops/pioneers-measurement.sql", "utf8").split(/^-- name: /m).slice(1)
    .map((b) => [b.split("\n")[0].trim(), b.split("\n").slice(1).join("\n").split(/^-- Q\d/m)[0]]),
);
const run = async (name: string) =>
  (await database.db.query(queries[name].replace(/__LAUNCH__/g, "2026-12-20 00:00+00"))).rows as Record<string, number>[];

describe("plano de medição «pioneiros»", () => {
  it("conta ligações, contas por convite e Plus pago depois do mês, sem founders", async () => {
    const d = (s: string) => new Date(`${s}Z`);
    const mk = (id: string, createdAt: Date, extra: Record<string, unknown> = {}) =>
      database.prisma.user.create({ data: { id, email: `${id}@example.invalid`, passwordHash: "x", createdAt, role: id.startsWith("t") ? "THERAPIST" : "INDIVIDUAL", ...extra } });
    const NEW = d("2026-12-10T10:00:00");
    await mk("t1", NEW); await mk("t2", NEW); await mk("tf", NEW, { planSource: "founder" });
    await mk("c1", NEW, { plan: "PLUS", planSource: "pioneer" });          // mês a decorrer
    await mk("c2", NEW, { plan: "PLUS", planSource: "stripe", stripeSubscriptionCreatedAt: d("2026-12-25T10:00:00") }); // pagou durante
    await mk("c3", NEW, { plan: "PLUS", planSource: "stripe", stripeSubscriptionCreatedAt: d("2027-01-30T10:00:00") }); // pagou depois
    await mk("c4", NEW, { planSource: "pioneer_ended" });                  // acabou, não pagou
    await mk("cf", NEW, { planSource: "founder" });                         // amigo: fora
    await mk("cold", d("2026-11-01T10:00:00"));                             // conta antiga: fora
    const link = (id: string, th: string, cl: string, at: string) => database.prisma.clientLink.create({ data: { id, therapistId: th, clientId: cl, inviteCode: id.toUpperCase().padEnd(8, "X"), status: "active" } })
      .then(() => database.prisma.therapistConsent.create({ data: { userId: cl, linkId: id, therapistId: th, purpose: "p", locale: "pt-PT", textVersion: "v", givenAt: d(at) } }));
    await link("l1", "t1", "c1", "2026-12-22T10:00:00");
    await link("l2", "t1", "c2", "2026-12-22T11:00:00");
    await link("l3", "t2", "c3", "2026-12-22T12:00:00");
    await link("l4", "t2", "c4", "2026-12-22T13:00:00");
    await mk("c5", NEW);
    await link("l6", "tf", "c5", "2026-12-22T14:00:00");   // terapeuta amigo: fora
    await link("l7", "t1", "cf", "2026-12-22T15:00:00");   // cliente amigo: fora
    await link("l8", "t1", "cold", "2026-12-22T16:00:00"); // cliente antigo: fora

    expect(await run("clients_per_therapist")).toEqual([{ clients_linked: "2", therapists: 2 }]);
    expect(await run("accounts_by_invite")).toEqual([{ accounts_by_invite: 4, got_free_month: 2, therapists_with_new_clients: 2 }]);
    const [q3] = await run("plus_after_month");
    expect(q3).toMatchObject({ cohort: 4, paid_during_month: 1, paid_after_month: 1 });
    expect(typeof q3.month_ended).toBe("number");
  });
});
