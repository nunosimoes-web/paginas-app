import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { dayRangeUTC } from "@/lib/day";

export const dynamic = "force-dynamic";

// A scoped read key lets the D1 job fetch just these two aggregate series.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const key = Buffer.from(request.headers.get("x-invite-key") ?? "");
  if (!secret || key.length !== 64 || !timingSafeEqual(key, Buffer.from(
    createHmac("sha256", secret).update("mindwink-invite-sync-v1").digest("hex")
  ))) return new Response(null, { status: 404 });

  const today = dayRangeUTC().start.getTime();
  const keys = ["plus_third_view", "plus_third_click"];
  const rows = await prisma.metricCounter.findMany({
    where: { key: { in: keys }, day: { gte: new Date(today - 86400000 * 6) } },
  });
  const result = [];
  for (let i = 0; i < 7; i++) {
    const time = today - i * 86400000;
    const day = new Date(time).toISOString().slice(0, 10);
    if (i > 0 && day < "2026-12-13") break;
    for (const event of keys) {
      const row = rows.find(r => r.key === event && r.day.getTime() === time);
      result.push({ day, event, total: row?.count ?? 0 });
    }
  }
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
