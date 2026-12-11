// =============================================================================
//  GET /api/track/mood — humor com um toque a partir do email diário.
// -----------------------------------------------------------------------------
//  Só existe nos emails das contas novas. Valida o HMAC (entrega + valor 1–5),
//  conta o clique, regista UM check-in por email (o primeiro toque desde o
//  envio) e reencaminha para /today. Pré-visualizadores de email e robôs não
//  registam humor: só reencaminham. Erros nunca bloqueiam a chegada à app.
// =============================================================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMood } from "@/lib/tracking";
import { isFounderAccount } from "@/lib/audience";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|preview|scanner|proofpoint|mimecast|barracuda|googleimageproxy|curl|wget|python|headless/i;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("d") || "";
  const mood = Number(url.searchParams.get("v"));
  const token = url.searchParams.get("t") || "";
  const base = (process.env.NEXTAUTH_URL || url.origin).replace(/\/$/, "");
  let path = "/today";

  if (id && verifyMood(id, mood, token)) {
    try {
      const delivery = await prisma.promptDelivery.findUnique({
        where: { id },
        include: { user: true },
      });
      if (delivery) {
        if (delivery.user.locale === "en") path = "/en/today";
        const human = !BOT.test(request.headers.get("user-agent") || "");
        // Contas founder nunca recebem este link; se aparecer, só reencaminha.
        if (human && !isFounderAccount(delivery.user)) {
          await prisma.promptDelivery.update({
            where: { id },
            data: { emailClickCount: { increment: 1 } },
          });
          await prisma.promptDelivery.updateMany({
            where: { id, emailClickedAt: null },
            data: { emailClickedAt: new Date() },
          });
          const since = delivery.emailSentAt ?? delivery.date;
          const already = await prisma.moodCheckIn.findFirst({
            where: { userId: delivery.userId, createdAt: { gte: since } },
            select: { id: true },
          });
          if (!already) {
            await prisma.moodCheckIn.create({
              data: { userId: delivery.userId, mood },
            });
          }
        }
      }
    } catch {
      // um erro a contar não pode impedir a pessoa de chegar à app
    }
  }
  return NextResponse.redirect(new URL(path, base), 302);
}
