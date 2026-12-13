import { isFounderAccount, type AudienceUser } from "./audience";
import type { User } from "@prisma/client";

type Reader = AudienceUser & Pick<User, "plan" | "stripeSubscriptionId">;

export function eligibleReader(user: Reader) {
  return !isFounderAccount(user) && user.plan === "FREE" && !user.stripeSubscriptionId;
}
