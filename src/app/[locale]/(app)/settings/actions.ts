"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { cancelBeforeAccountDeletion } from "@/lib/stripe-cancellation";
import { THERAPIST_CONSENT_PURPOSE } from "@/legal/consents/therapist-link-v1";
import { prisma } from "@/lib/prisma";
import { settingsSchema, unlinkTherapistSchema } from "@/lib/validation";

export async function updateSettings(
  input: unknown,
): Promise<{ ok: true } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };

  const { displayName, locale, promptHour, emailDaily, role } = parsed.data;
  await prisma.user.update({
    where: { id: user.id },
    data: {
      displayName: displayName ? displayName : null,
      locale,
      promptHour,
      emailDaily,
      role,
    },
  });

  revalidatePath("/[locale]/(app)/settings", "page");
  return { ok: true };
}

/**
 * O cliente termina a ligação a um terapeuta (RGPD, art. 7.º, n.º 3: retirar
 * o consentimento tem de ser tão fácil como dá-lo). Apaga a linha ClientLink:
 * o terapeuta deixa de ver a pessoa e os temas semeados deixam de contar.
 * Diário, humor e entregas não mudam. Sem notificação ao terapeuta.
 *
 * Autorização: o filtro `clientId: user.id` faz parte do próprio DELETE, por
 * isso só o cliente da ligação a pode apagar (o terapeuta não, nem terceiros).
 */
export async function unlinkTherapist(
  input: unknown,
): Promise<{ ok: true } | { error: string }> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };

  const parsed = unlinkTherapistSchema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };

  const r = await prisma.$transaction(async (tx) => {
    const removed = await tx.clientLink.deleteMany({
      where: { id: parsed.data.linkId, clientId: user.id, status: "active" },
    });
    if (removed.count === 1) {
      await tx.therapistConsent.updateMany({
        where: {
          linkId: parsed.data.linkId, userId: user.id,
          purpose: THERAPIST_CONSENT_PURPOSE, withdrawnAt: null,
        },
        data: { withdrawnAt: new Date() },
      });
    }
    return removed;
  });
  // Sem revalidatePath: as páginas de definições e do terapeuta são dinâmicas
  // (sessão), e assim a confirmação fica visível até a pessoa sair da página.
  return r.count === 1 ? { ok: true } : { error: "invalid" };
}

/**
 * Apaga a conta do utilizador e todos os seus dados (RGPD — direito ao
 * apagamento). Remove primeiro os registos dependentes e depois a conta.
 */
export async function deleteAccount(): Promise<
  { ok: true } | { error: string }
> {
  const user = await getCurrentUser();
  if (!user) return { error: "unauthorized" };

  try {
    await cancelBeforeAccountDeletion(user);
  } catch {
    return { error: "billing_cancel_failed" };
  }

  await prisma.$transaction([
    prisma.moodCheckIn.deleteMany({ where: { userId: user.id } }),
    prisma.journalEntry.deleteMany({ where: { userId: user.id } }),
    prisma.userTheme.deleteMany({ where: { userId: user.id } }),
    prisma.promptDelivery.deleteMany({ where: { userId: user.id } }),
    prisma.clientLink.deleteMany({
      where: { OR: [{ therapistId: user.id }, { clientId: user.id }] },
    }),
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);

  return { ok: true };
}
