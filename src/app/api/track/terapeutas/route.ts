import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { isFounderAccount } from "@/lib/audience";
import { dayRangeUTC } from "@/lib/day";
import { THERAPIST_VIEW_KEY } from "@/lib/funnel-counts";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const empty = () => new Response(null, { status: 204 });
  if (request.headers.get("X-Therapist-View") !== "1") return empty();
  try {
    const session = await getServerSession(authOptions);
    if (session) {
      if (!session.user?.id) return empty();
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { createdAt: true, planSource: true },
      });
      if (!user || isFounderAccount(user)) return empty();
    }
    const key = THERAPIST_VIEW_KEY;
    const day = dayRangeUTC().start;
    await prisma.metricCounter.upsert({
      where: { key_day: { key, day } },
      create: { key, day, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch {
    // A medição é opcional. Nunca repetir como visita anónima se a sessão falhar.
  }
  return empty();
}
