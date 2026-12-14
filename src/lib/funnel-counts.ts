// =============================================================================
//  src/lib/funnel-counts.ts — contagens agregadas do funil, sem dados pessoais.
// -----------------------------------------------------------------------------
//  REGRA DOS AMIGOS: contas founder (planSource="founder" ou criadas antes de
//  EXISTING_ACCOUNTS_BEFORE) ficam fora de todas as contagens. Um convite só
//  conta se o terapeuta (e, quando existe, o cliente) forem contas novas.
// =============================================================================

import type { PrismaClient } from "@prisma/client";
import { EXISTING_ACCOUNTS_BEFORE, isFounderAccount } from "./audience";

export const THERAPIST_VIEW_KEY = "therapist_page_view";
export const SUBSCRIBE_CLICK_KEY = "subscribe_click";

export type FunnelCounts = {
  onboardingsCompleted: number;
  therapistAccounts: number;
  invitesGenerated: number;
  invitesAccepted: number;
  clientsWithSeededThemes: number;
  subscribeClicks: number;
  therapistPageVisits: number;
};

type Db = Pick<PrismaClient, "user" | "clientLink" | "metricCounter">;

export async function funnelCounts(db: Db): Promise<FunnelCounts> {
  const users = await db.user.findMany({
    where: { createdAt: { gte: EXISTING_ACCOUNTS_BEFORE } },
    select: { id: true, createdAt: true, planSource: true, role: true, onboardedAt: true },
  });
  const fresh = users.filter((u) => !isFounderAccount(u));
  const freshIds = new Set(fresh.map((u) => u.id));

  const links = await db.clientLink.findMany({
    where: { therapistId: { in: [...freshIds] } },
    select: { clientId: true, status: true, seededThemes: true },
  });
  const accepted = links.filter(
    (l) => l.status === "active" && l.clientId !== null && freshIds.has(l.clientId),
  );
  const seeded = accepted.filter(
    (l) => l.seededThemes && typeof l.seededThemes === "object" && Object.keys(l.seededThemes).length > 0,
  );
  const visits = await db.metricCounter.aggregate({
    where: { key: THERAPIST_VIEW_KEY },
    _sum: { count: true },
  });
  const clicks = await db.metricCounter.aggregate({
    where: { key: { in: [SUBSCRIBE_CLICK_KEY, "plus_free_click", "plus_anon_click"] } },
    _sum: { count: true },
  });

  return {
    onboardingsCompleted: fresh.filter((u) => u.onboardedAt !== null).length,
    therapistAccounts: fresh.filter((u) => u.role === "THERAPIST").length,
    invitesGenerated: links.length,
    invitesAccepted: accepted.length,
    clientsWithSeededThemes: new Set(seeded.map((l) => l.clientId)).size,
    therapistPageVisits: visits._sum.count ?? 0,
    subscribeClicks: clicks._sum.count ?? 0,
  };
}
