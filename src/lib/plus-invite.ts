import type { User } from "@prisma/client";
import { isFounderAccount } from "./audience";
import { dayRangeUTC } from "./day";
import { prisma } from "./prisma";

type Account = Pick<User, "id" | "plan" | "planSource" | "createdAt" | "stripeSubscriptionId">;

// The engine stores one delivery at UTC midnight per day. Four rows suffice
// to distinguish the third completed day from all subsequent days.
export async function thirdReading(user: Account) {
  if (isFounderAccount(user) || user.plan !== "FREE" || user.stripeSubscriptionId) return false;
  const reads = await prisma.promptDelivery.findMany({
    where: { userId: user.id, opened: true },
    orderBy: { date: "desc" },
    select: { date: true },
    take: 4,
  });
  return reads.length === 3 && reads[0].date.getTime() === dayRangeUTC().start.getTime();
}
