import { toolEvents } from "@/lib/feeling-tool";
import { prisma } from "@/lib/prisma";

// Only the guarded page emits these anonymous, bodyless requests.
// Never resolve a session or issue a cookie for a counter.
export async function POST(request: Request) {
  const { headers } = request;
  const key = toolEvents.find(event => event === headers.get("X-Tool-Event"));
  const empty = new Response(null, { status: 204 });
  if (!key || headers.has("cookie") || headers.has("X-Mindwink-QA") ||
      headers.get("sec-fetch-site") === "cross-site" ||
      (headers.has("origin") && headers.get("origin") !== process.env.NEXTAUTH_URL?.replace(/\/$/, ""))) {
    return empty;
  }
  const day = new Date(new Date().toISOString().slice(0, 10));
  try {
    // Next can supply an empty stream even for a POST with zero bytes.
    if (request.body && !(await request.body.getReader().read()).done) return empty;
    await prisma.metricCounter.upsert({
      where: { key_day: { key, day } },
      create: { key, day, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch {
    // Metrics are best effort.
  }
  return empty;
}
