// =============================================================================
//  POST /api/track/subscribe — separa a ligação após leitura de «Assinar».
// -----------------------------------------------------------------------------
//  Só incrementa um contador diário agregado. Não define cookies, não guarda
//  utilizador, IP nem plano. Se houver sessão de uma conta amiga (founder), não
//  conta. Um erro a contar nunca bloqueia a pessoa: responde sempre 204.
// =============================================================================

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFounderAccount } from "@/lib/audience";
import { eligibleReader } from "@/lib/read-plus";
import { SUBSCRIBE_CLICK_KEY } from "@/lib/funnel-counts";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const fromRead = new URL(request.url).searchParams.get("source") === "read_plus";
    const session = await getServerSession(authOptions);
    if (fromRead && !session?.user?.id) return new Response(null, { status: 204 });
    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { createdAt: true, planSource: true, plan: true, stripeSubscriptionId: true },
      });
      if (!user || (fromRead ? !eligibleReader(user) : isFounderAccount(user))) return new Response(null, { status: 204 });
    }
    const key = fromRead ? "read_plus_click" : SUBSCRIBE_CLICK_KEY;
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
