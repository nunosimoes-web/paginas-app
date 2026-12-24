// =============================================================================
//  src/lib/pioneers.ts — «terapeutas pioneiros»: 1 mês de Plus, sem cartão.
// -----------------------------------------------------------------------------
//  Quem se liga a um terapeuta com o código de convite que o terapeuta já tem
//  recebe 30 dias de Plus. Sem cartão, sem renovação, sem cobrança, sem Stripe:
//  este módulo NÃO importa a Stripe e nunca fala com ela. No fim dos 30 dias a
//  conta volta a FREE.
//
//  BANDEIRA: MW_PIONEERS_ENABLED=1 liga a concessão. Desligada (por omissão),
//  ninguém recebe nada e o comportamento é o de hoje. A EXPIRAÇÃO funciona
//  sempre (mesmo com a bandeira desligada): uma conta que já recebeu o mês nunca
//  fica com Plus para sempre por se ter desligado a bandeira.
//
//  Estado na conta (sem migração):
//    planSource = "pioneer"        durante o mês (plan = PLUS)
//    planRenewsAt = fim do mês     (aqui é «data de fim», não renovação)
//    planSource = "pioneer_ended"  depois do mês (plan = FREE); marca «já usado»
//
//  REGRA DOS AMIGOS: contas founder (planSource="founder" ou criadas antes de
//  EXISTING_ACCOUNTS_BEFORE) nunca recebem o mês, nem o veem, nem contam. O
//  mesmo vale para o terapeuta: convite de um terapeuta founder não dá o mês.
// =============================================================================

import type { Prisma, User } from "@prisma/client";
import { isFounderAccount } from "./audience";

export const PIONEERS_FLAG = "MW_PIONEERS_ENABLED";
export const PIONEER_SOURCE = "pioneer";
export const PIONEER_ENDED = "pioneer_ended";
export const PIONEER_DAYS = 30;

/** Só o valor exato "1" liga a oferta. Qualquer outra coisa = desligada. */
export function pioneersEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env[PIONEERS_FLAG] === "1";
}

type Account = Pick<User, "plan" | "planSource" | "createdAt" | "stripeSubscriptionId">;
type TherapistAccount = Pick<User, "planSource" | "createdAt">;

/** Uma conta só recebe o mês uma vez: tem de ser FREE comum, sem rasto de plano. */
export function pioneerEligible(client: Account, therapist: TherapistAccount): boolean {
  if (isFounderAccount(client) || isFounderAccount(therapist)) return false;
  return client.plan === "FREE" && client.planSource === null && !client.stripeSubscriptionId;
}

export function pioneerEndsAt(now: Date): Date {
  return new Date(now.getTime() + PIONEER_DAYS * 24 * 60 * 60 * 1000);
}

/** Está dentro do mês? (falha fechado: sem data de fim = já acabou) */
export function pioneerActive(
  u: Pick<User, "planSource" | "planRenewsAt">,
  now: Date = new Date(),
): boolean {
  if (u.planSource !== PIONEER_SOURCE) return false;
  return !!u.planRenewsAt && u.planRenewsAt.getTime() > now.getTime();
}

/** Mês de pioneiro que já devia ter acabado. */
export function pioneerExpired(
  u: Pick<User, "planSource" | "planRenewsAt">,
  now: Date = new Date(),
): boolean {
  return u.planSource === PIONEER_SOURCE && !pioneerActive(u, now);
}

type Db = Pick<Prisma.TransactionClient, "user">;

/**
 * Concede o mês de forma atómica e idempotente: só atualiza se a conta ainda for
 * FREE sem origem de plano. Devolve a data de fim, ou null se nada foi concedido.
 * Nunca toca na Stripe nem em clientes/subscrições.
 */
export async function grantPioneerMonth(db: Db, userId: string, now: Date = new Date()): Promise<Date | null> {
  const endsAt = pioneerEndsAt(now);
  const { count } = await db.user.updateMany({
    where: { id: userId, plan: "FREE", planSource: null, stripeSubscriptionId: null },
    data: { plan: "PLUS", planSource: PIONEER_SOURCE, planRenewsAt: endsAt },
  });
  return count === 1 ? endsAt : null;
}

/** Devolve a conta a FREE se o mês acabou. Idempotente; não toca em mais nada. */
export async function expirePioneer<T extends Pick<User, "id" | "plan" | "planSource" | "planRenewsAt">>(
  db: Db,
  user: T,
  now: Date = new Date(),
): Promise<T> {
  if (!pioneerExpired(user, now)) return user;
  await db.user.updateMany({
    where: { id: user.id, planSource: PIONEER_SOURCE, plan: "PLUS", OR: [{ planRenewsAt: null }, { planRenewsAt: { lte: now } }] },
    data: { plan: "FREE", planSource: PIONEER_ENDED, planRenewsAt: null },
  });
  return { ...user, plan: "FREE", planSource: PIONEER_ENDED, planRenewsAt: null };
}

/** Varrimento para um cron: expira todos os meses que já acabaram. */
export async function expireDuePioneers(db: Db, now: Date = new Date()): Promise<number> {
  const { count } = await db.user.updateMany({
    where: { planSource: PIONEER_SOURCE, plan: "PLUS", OR: [{ planRenewsAt: null }, { planRenewsAt: { lte: now } }] },
    data: { plan: "FREE", planSource: PIONEER_ENDED, planRenewsAt: null },
  });
  return count;
}
