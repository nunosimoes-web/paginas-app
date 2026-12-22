// =============================================================================
//  GET /api/cron/pioneers-expire — devolve a FREE as contas cujo mês de Plus
//  «terapeutas pioneiros» já acabou. Idempotente; não fala com a Stripe.
//  Rede de segurança: o acesso já acaba na data (hasPlusAccess) e a conta é
//  devolvida a FREE no primeiro pedido autenticado (getCurrentUser).
//  Autenticação como os outros crons: x-cron-secret == CRON_SECRET.
//  Não está agendado: agendar só quando a oferta for ligada.
// =============================================================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { expireDuePioneers } from "@/lib/pioneers";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = request.headers.get("x-cron-secret");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const expired = await expireDuePioneers(prisma);
  return NextResponse.json({ expired });
}
