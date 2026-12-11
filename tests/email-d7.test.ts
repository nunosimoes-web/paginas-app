// Email diário das contas NOVAS: assunto com o tema, humor com um toque e clique
// como dia ativo no D7. Os founders recebem o email de sempre (golden do main).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isolatedPostgres } from "./helpers/isolated-postgres";

const state = vi.hoisted(() => ({ prisma: null as unknown }));
vi.mock("@/lib/prisma", () => ({ get prisma() { return state.prisma; } }));
const piece = vi.hoisted(() => ({ id: "", themeSlug: "calma" }));
vi.mock("@/lib/engine", () => ({
  selectDailyPiece: async () => ({ id: piece.id, type: "METAPHOR", themeSlug: piece.themeSlug, bodyI18n: { "pt-PT": "Texto da peça.", en: "Piece text." } }),
}));

process.env.NEXTAUTH_SECRET = "s";
process.env.NEXTAUTH_URL = "https://m.example";
process.env.RESEND_API_KEY = "k";
process.env.CRON_SECRET = "c";
const { sendDailyEmail } = await import("../src/lib/email");
const send = await import("../src/app/api/cron/send-emails/route");
const mood = await import("../src/app/api/track/mood/route");
const metrics = await import("../src/app/api/metrics/route");
const { moodLinkUrl } = await import("../src/lib/tracking");

let database: Awaited<ReturnType<typeof isolatedPostgres>>;
const sent: Array<{ to: string; subject: string; html: string; text: string }> = [];
const today = () => new Date().toISOString().slice(0, 10) + "T08:00:00Z";
const hourNow = () => 8;

async function user(id: string, o: { src?: string | null; at: string; locale?: string }) {
  await database.db.query(
    `INSERT INTO "User" (id,email,"passwordHash",locale,"planSource","createdAt","onboardedAt","promptHour","emailDaily") VALUES ($1,$2,'x',$3,$4,$5,$5,$6,true)`,
    [id, `${id}@example.invalid`, o.locale ?? "pt-PT", o.src ?? null, o.at, hourNow()],
  );
  await database.db.query(
    `INSERT INTO "PromptDelivery" (id,"userId","pieceId",date) VALUES ($1,$2,$3,$4)`,
    [`del-${id}`, id, piece.id, today()],
  );
}

beforeAll(async () => {
  database = await isolatedPostgres();
  state.prisma = database.prisma;
});
afterAll(async () => { await database?.close(); });
beforeEach(async () => {
  sent.length = 0;
  vi.stubGlobal("fetch", async (_u: string, i: { body: string }) => {
    sent.push(JSON.parse(i.body));
    return new Response("{}", { status: 200 });
  });
  await database.prisma.$executeRawUnsafe('TRUNCATE "User", "Theme", "ContentPiece" CASCADE');
  await database.db.query(`INSERT INTO "Theme" (id,slug,"nameI18n") VALUES ('t1','calma','{"pt-PT":"Calma","en":"Calm"}')`);
  piece.id = "p1";
  await database.db.query(`INSERT INTO "ContentPiece" (id,"externalId",day,type,principle,"bodyI18n","moodFit","themeId") VALUES ('p1','e1',1,'METAPHOR','x','{}','{}','t1')`);
});

const run = () =>
  send.POST(new Request(`https://m.example/api/cron/send-emails?hour=${hourNow()}`, { method: "POST", headers: { "x-cron-secret": "c" } }));

describe("email diário: founders iguais, contas novas com tema e humor", () => {
  it("founder (planSource) e conta antiga: email idêntico ao golden do main", async () => {
    const golden = JSON.parse(readFileSync("tests/fixtures/founder-email-golden.json", "utf8"));
    for (const locale of ["pt-PT", "en"]) {
      sent.length = 0;
      await sendDailyEmail({ to: "a@example.invalid", locale, displayName: "Ana", pieceType: "METAPHOR", themeName: "Calma", body: "Texto <da> peça & mais.", appUrl: "https://m.example", unsubscribeUrl: "https://m.example/u?x=1", deliveryId: "d1", idempotencyKey: "k" });
      expect({ subject: sent[0].subject, html: sent[0].html, text: sent[0].text }).toEqual(golden[locale]);
    }
  });

  it("só contas não founder recebem assunto com tema e links de humor", async () => {
    await user("f1", { src: "founder", at: "2026-12-05T10:00:00Z" }); // founder explícito
    await user("old", { at: "2026-05-01T10:00:00Z" }); // criada antes do corte
    await user("n1", { at: "2026-12-05T10:00:00Z" }); // nova
    await user("n2", { at: "2026-12-05T10:00:00Z", locale: "en" });
    const res = await (await run()).json();
    expect(res).toMatchObject({ sent: 4, failed: 0 });
    const by = (id: string) => sent.find((e) => e.to === `${id}@example.invalid`)!;
    for (const id of ["f1", "old"]) {
      expect(by(id).subject).toBe("A tua peça de hoje · Mindwink");
      expect(by(id).html).not.toContain("/api/track/mood");
      expect(by(id).text).not.toContain("/api/track/mood");
    }
    expect(by("n1").subject).toBe("Calma · a tua peça de hoje");
    expect((by("n1").html.match(/\/api\/track\/mood/g) ?? []).length).toBe(5);
    expect(by("n1").html).toContain(moodLinkUrl("https://m.example", "del-n1", 4));
    expect(by("n2").subject).toBe("Calm · your piece for today");
    expect(by("n2").text).toContain("Very good: https://m.example/api/track/mood");
  });

  it("um toque regista UM humor, conta o clique e é dia ativo no D7 (só conta nova)", async () => {
    await user("n1", { at: "2026-12-05T10:00:00Z" });
    await user("f1", { src: "founder", at: "2026-12-05T10:00:00Z" });
    await run();
    const link = (id: string, v: number, ua = "Mozilla/5.0") =>
      mood.GET(new Request(moodLinkUrl("https://m.example", `del-${id}`, v), { headers: { "user-agent": ua } }));
    // robô: só reencaminha
    expect((await link("n1", 4, "Mozilla/5.0 (compatible; GoogleImageProxy)")).status).toBe(302);
    expect(await database.prisma.moodCheckIn.count()).toBe(0);
    // humano: regista; segundo toque no mesmo email não duplica
    const r = await link("n1", 4);
    expect(r.headers.get("location")).toBe("https://m.example/today");
    await link("n1", 2);
    const rows = await database.prisma.moodCheckIn.findMany();
    expect(rows.map((x) => x.mood)).toEqual([4]);
    const d = await database.prisma.promptDelivery.findUnique({ where: { id: "del-n1" } });
    expect(d?.emailClickedAt).not.toBeNull();
    // token inválido e conta founder: nada é registado
    const bad = await mood.GET(new Request("https://m.example/api/track/mood?d=del-n1&v=5&t=x"));
    expect(bad.status).toBe(302);
    await link("f1", 3);
    expect(await database.prisma.moodCheckIn.count()).toBe(1);
    // métricas: o dia do clique conta como ativo só para a conta nova
    const m = await (await metrics.GET(new Request("https://m.example/api/metrics", { headers: { "x-cron-secret": "c" } }))).json();
    const todayKey = new Date().toISOString().slice(0, 10);
    expect(m.days.find((x: { day: string }) => x.day === todayKey).active).toBe(1);
  });
});
