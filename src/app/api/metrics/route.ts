// =============================================================================
//  GET /api/metrics — utilização diária agregada, para o painel de tração.
// -----------------------------------------------------------------------------
//  Devolve, por dia (UTC, últimos 60 dias): utilizadores ativos (abriram a peça
//  do dia na app, fizeram check-in ou escreveram no diário; receber o email não conta), registos novos e peças
//  enviadas por email. Só números agregados — sem emails nem conteúdo.
//
//  Autenticação: `?k=` ou header `x-cron-secret` == env `CRON_SECRET`
//  (o mesmo gate de /api/cron/subscribers).
// =============================================================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activation } from "@/lib/activation";
import { isFounderAccount } from "@/lib/audience";
import { funnelCounts } from "@/lib/funnel-counts";

export const dynamic = "force-dynamic";

const DAYS = 60;
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = request.headers.get("x-cron-secret") || url.searchParams.get("k");
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const from = new Date(Date.now() - DAYS * 864e5);
  from.setUTCHours(0, 0, 0, 0);

  const [deliveries, checkIns, journals, users] = await Promise.all([
    prisma.promptDelivery.findMany({
      where: { date: { gte: from } },
      select: { userId: true, date: true, opened: true, emailSentAt: true, emailClickedAt: true },
    }),
    prisma.moodCheckIn.findMany({
      where: { createdAt: { gte: from } },
      select: { userId: true, createdAt: true },
    }),
    prisma.journalEntry.findMany({
      where: { createdAt: { gte: from } },
      select: { userId: true, createdAt: true },
    }),
    prisma.user.findMany({
      where: { createdAt: { gte: from } },
      select: { id: true, createdAt: true, planSource: true, signupCampaign: true, signupSource: true },
    }),
  ]);

  const active = new Map<string, Set<string>>();
  const touch = (d: Date, userId: string) => {
    const k = day(d);
    let s = active.get(k);
    if (!s) active.set(k, (s = new Set()));
    s.add(userId);
  };
  const emailed = new Map<string, number>();
  // O clique no email (botão ou humor) conta como dia ativo, mas só nas contas
  // novas: o envio e a medição dos founders ficam como estavam.
  const freshIds = new Set(users.filter((u) => !isFounderAccount(u)).map((u) => u.id));
  for (const d of deliveries) {
    if (d.emailClickedAt && freshIds.has(d.userId)) touch(d.emailClickedAt, d.userId);
    // A entrega é criada pelo cron do email; só conta como atividade se a peça foi aberta.
    if (d.opened) touch(d.date, d.userId);
    if (d.emailSentAt) {
      const k = day(d.emailSentAt);
      emailed.set(k, (emailed.get(k) ?? 0) + 1);
    }
  }
  for (const c of checkIns) touch(c.createdAt, c.userId);
  for (const j of journals) touch(j.createdAt, j.userId);
  const signups = new Map<string, number>();
  for (const u of users) {
    const k = day(u.createdAt);
    signups.set(k, (signups.get(k) ?? 0) + 1);
  }

  const days = [];
  for (let i = DAYS; i >= 0; i--) {
    const k = day(new Date(Date.now() - i * 864e5));
    days.push({
      day: k,
      active: active.get(k)?.size ?? 0,
      signups: signups.get(k) ?? 0,
      emailed: emailed.get(k) ?? 0,
    });
  }
  const totalUsers = await prisma.user.count();
  // Ativação D1/D7 das contas novas (as dos amigos ficam fora).
  const newAccounts = activation(users, [
    ...deliveries
      .filter((d) => d.opened)
      .map((d) => ({ userId: d.userId, at: d.date })),
    ...deliveries
      .filter((d) => d.emailClickedAt && freshIds.has(d.userId))
      .map((d) => ({ userId: d.userId, at: d.emailClickedAt as Date })),
    ...checkIns.map((c) => ({ userId: c.userId, at: c.createdAt })),
    ...journals.map((j) => ({ userId: j.userId, at: j.createdAt })),
  ]);
  const funnel = await funnelCounts(prisma);
  // Contas novas (60 dias, sem amigos) por campanha de aquisição e fonte: serve a regra
  // de arquivo da campanha «diaspora». Só contagens; sem emails.
  const byCampaign: Record<string, number> = {};
  for (const u of users) {
    if (isFounderAccount(u) || !u.signupCampaign) continue;
    const k = `${u.signupCampaign}:${u.signupSource ?? ""}`;
    byCampaign[k] = (byCampaign[k] ?? 0) + 1;
  }
  return NextResponse.json({ totalUsers, days, activation: newAccounts, signupsByCampaign: byCampaign, ...funnel });
}
