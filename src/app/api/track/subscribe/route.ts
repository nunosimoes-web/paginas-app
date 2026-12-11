// =============================================================================
//  POST /api/track/subscribe — conta um clique em «Assinar».
// -----------------------------------------------------------------------------
//  Só incrementa um contador diário agregado. Não define cookies, não guarda
//  utilizador, IP nem plano. Se houver sessão de uma conta amiga (founder), não
//  conta. Um erro a contar nunca bloqueia a pessoa: responde sempre 204.
// =============================================================================

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isFounderAccount } from "@/lib/audience";
import { SUBSCRIBE_CLICK_KEY } from "@/lib/funnel-counts";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { createdAt: true, planSource: true },
      });
      if (!user || isFounderAccount(user)) return new Response(null, { status: 204 });
    }
    const day = new Date(new Date().toISOString().slice(0, 10));
    await prisma.metricCounter.upsert({
      where: { key_day: { key: SUBSCRIBE_CLICK_KEY, day } },
      create: { key: SUBSCRIBE_CLICK_KEY, day, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch {
    // contar nunca pode estragar o clique
  }
  return new Response(null, { status: 204 });
}
