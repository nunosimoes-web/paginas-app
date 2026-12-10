"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { connectSchema } from "@/lib/validation";
import { normalizeInviteCode } from "@/lib/invite";
import { isFounderAccount } from "@/lib/audience";
import {
  THERAPIST_CONSENT_PURPOSE,
  THERAPIST_CONSENT_VERSION,
  type TherapistConsentPreview,
} from "@/legal/consents/therapist-link-v1";

const previewSchema = connectSchema.extend({ locale: z.enum(["pt-PT", "en"]) }).strict();
const acceptanceSchema = connectSchema.extend({
  consent: z.object({
    accepted: z.literal(true),
    linkId: z.string().min(1).max(64),
    therapistId: z.string().min(1).max(64),
    locale: z.enum(["pt-PT", "en"]),
    textVersion: z.literal(THERAPIST_CONSENT_VERSION),
  }).strict(),
}).strict();

type Result = { ok: true } | { error: string };

// Authenticated, read-only step. Never expose a full User record or claim an invite.
export async function previewTherapistInvite(
  input: unknown,
): Promise<{ preview: TherapistConsentPreview } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };
  const parsed = previewSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const code = normalizeInviteCode(parsed.data.code);
  const link = await prisma.clientLink.findUnique({
    where: { inviteCode: code },
    include: { therapist: { select: { displayName: true, email: true } } },
  });
  if (!link || link.status !== "pending" || link.clientId) return { error: "invalid" };
  if (link.therapistId === user.id) return { error: "self" };
  const already = await prisma.clientLink.findFirst({
    where: { therapistId: link.therapistId, clientId: user.id },
  });
  if (already) return { error: "already_linked" };
  return { preview: {
    code, linkId: link.id, therapistId: link.therapistId,
    therapistName: link.therapist.displayName || link.therapist.email,
    locale: parsed.data.locale, textVersion: THERAPIST_CONSENT_VERSION,
  } };
}

export async function connectWithCode(input: unknown): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };

  // Audience is always resolved from the authenticated account, never the client.
  const founder = isFounderAccount(user);
  const parsed = connectSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const acceptance = founder ? null : acceptanceSchema.safeParse(input);
  if (acceptance && !acceptance.success) return { error: "consent_required" };
  const consent = acceptance?.success ? acceptance.data.consent : null;
  const code = normalizeInviteCode(parsed.data.code);

  try {
    return await prisma.$transaction(async (tx): Promise<Result> => {
      // Serialize claims of the same invite. The row lock also orders disconnect
      // against repeat submissions; a deleted invite can never be reactivated.
      await tx.$queryRaw`SELECT "id" FROM "ClientLink" WHERE "inviteCode" = ${code} FOR UPDATE`;
      const link = await tx.clientLink.findUnique({ where: { inviteCode: code } });
      if (!link) return { error: "invalid" };
      if (link.therapistId === user.id) return { error: "self" };
      if (consent && (consent.linkId !== link.id || consent.therapistId !== link.therapistId)) {
        return { error: "invalid" };
      }
      if (link.status !== "pending" || link.clientId) {
        // Retry only succeeds with the original active proof. Never invent proof
        // for a legacy active link, or reuse withdrawn consent.
        if (!founder && link.status === "active" && link.clientId === user.id) {
          const proof = await tx.therapistConsent.findUnique({ where: { linkId: link.id } });
          if (proof?.userId === user.id && proof.therapistId === link.therapistId && proof.purpose === THERAPIST_CONSENT_PURPOSE && !proof.withdrawnAt) {
            return { ok: true };
          }
        }
        return { error: "invalid" };
      }
      const already = await tx.clientLink.findFirst({
        where: { therapistId: link.therapistId, clientId: user.id },
      });
      if (already) return { error: "already_linked" };
      await tx.clientLink.update({
        where: { id: link.id },
        data: { clientId: user.id, status: "active" },
      });
      if (consent) {
        await tx.therapistConsent.create({ data: {
          userId: user.id, linkId: link.id, therapistId: link.therapistId,
          purpose: THERAPIST_CONSENT_PURPOSE,
          locale: consent.locale, textVersion: THERAPIST_CONSENT_VERSION,
        } });
      }
      return { ok: true };
    });
  } catch (error) {
    // Two different invites to the same therapist can race on the existing
    // unique (therapistId, clientId) constraint. Both transactions stay atomic.
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return { error: "already_linked" };
    }
    throw error;
  }
}
