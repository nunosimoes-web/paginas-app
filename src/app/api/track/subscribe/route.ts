// =============================================================================
//  POST /api/track/subscribe — conta um clique em «Assinar».
// -----------------------------------------------------------------------------
//  Só incrementa um contador diário agregado. Não define cookies, não guarda
//  utilizador, IP nem plano. Se houver sessão de uma conta amiga (founder), não
//  conta. Um erro a contar nunca bloqueia a pessoa: responde sempre 204.
// =============================================================================

import { thirdReading } from "@/lib/plus-invite";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFounderAccount } from "@/lib/audience";
import { SUBSCRIBE_CLICK_KEY } from "@/lib/funnel-counts";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const event = request.headers.get("X-Plus-Event");
    if (event != null && event !== "view" && event !== "click") return new Response(null, { status: 204 });
    const session = await getServerSession(authOptions);
    const source = request.headers.get("X-Plus-Source");
    const freeStart = source === "free-start";
    if (freeStart && (!event || session)) return new Response(null, { status: 204 });
    const invite = source === "third";
    if (invite && (!event || !session?.user?.id)) return new Response(null, { status: 204 });
    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, email: true, plan: true, stripeSubscriptionId: true, createdAt: true, planSource: true },
      });
      if (!user || isFounderAccount(user)) return new Response(null, { status: 204 });
      if (event && (user.plan !== "FREE" || user.stripeSubscriptionId ||
        /(^|[+._-])(test(e|ing)?|qa|internal|interno|smoke|mwg3|mwteste|g3)\d*([+._@-]|$)|@example\.(org|com|net|invalid)$/i.test(user.email))) {
        return new Response(null, { status: 204 });
      }
      if (invite && !(await thirdReading(user))) return new Response(null, { status: 204 });
    }
    // Keep anonymous traffic and historical mixed clicks out of the account funnel.
    const audience = invite ? "third" : session?.user?.id ? "free" : "anon";
    // A fixed QA namespace keeps marked smoke events out of real totals.
    const registration = request.headers.get("X-Mindwink-QA") === "1" ? "qa_register_free" : "register_free";
    const key = freeStart ? `${registration}_${event}` : event ? `plus_${audience}_${event}` : SUBSCRIBE_CLICK_KEY;
    const day = new Date(new Date().toISOString().slice(0, 10));
    await prisma.metricCounter.upsert({
      where: { key_day: { key, day } },
      create: { key, day, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch {
    // contar nunca pode estragar o clique
  }
  return new Response(null, { status: 204 });
}
