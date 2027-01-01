// =============================================================================
//  src/lib/entry.ts — por onde a pessoa chegou (convite, perfil de terapeuta).
// -----------------------------------------------------------------------------
//  O registo e o login fazem navegação forte; sem isto, o código de convite
//  perdia-se entre o link do terapeuta e a ligação. Só aceitamos valores de uma
//  forma conhecida, nunca URLs: não há redirecionamento aberto.
// =============================================================================

import { normalizeInviteCode } from "./invite-code";

const INVITE_PATTERN = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
export const THERAPIST_PROFILE = "terapeuta";
/** Único destino aceite em `?next=`: quem carregou em «Assinar» volta às camadas. */
export const PRICING_PATH = "/precos";

export type Entry = {
  invite: string | null;
  therapist: boolean;
  /** Veio da página de preços para comprar; depois de entrar volta lá. */
  pricing?: boolean;
};

type RawParams = Record<string, unknown>;

/**
 * Mailbox confirmation may stand in for a failed human check, but only when there is no invite:
 * a standalone registration and the therapist entry (`?perfil=terapeuta`) both qualify.
 * The account is created pending and stays unusable until the emailed link is opened.
 */
export function emailSignupAllowed(params: RawParams) {
  return params.convite === undefined && (params.perfil === undefined || params.perfil === THERAPIST_PROFILE);
}

export function parseInvite(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 32) return null;
  const code = normalizeInviteCode(value);
  return INVITE_PATTERN.test(code) ? code : null;
}

export function parseEntry(params: RawParams): Entry {
  return {
    invite: parseInvite(params.convite),
    therapist: params.perfil === THERAPIST_PROFILE,
    // Comparação exata com um caminho fixo: nunca um URL vindo de fora.
    pricing: params.next === PRICING_PATH,
  };
}

/** Query a manter entre /login, /register e /onboarding. */
export function entryQuery(entry: Entry): Record<string, string> {
  if (entry.invite) return { convite: entry.invite };
  if (entry.therapist) return { perfil: THERAPIST_PROFILE };
  if (entry.pricing) return { next: PRICING_PATH };
  return {};
}

/** Destino depois de entrar ou de criar conta (sem prefixo de locale). */
export function afterAuthPath(entry: Entry): string {
  if (entry.invite) return `/convite/${entry.invite}`;
  if (entry.therapist) return `/onboarding?perfil=${THERAPIST_PROFILE}`;
  if (entry.pricing) return PRICING_PATH;
  return "/today";
}

/** Destino de quem abre /login ou /register já com sessão. */
export function signedInPath(entry: Entry): string {
  if (entry.invite) return `/convite/${entry.invite}`;
  return entry.pricing ? PRICING_PATH : "/today";
}

/** Destino depois do onboarding (sem prefixo de locale). */
export function afterOnboardingPath(
  entry: Pick<Entry, "invite">,
  role: "INDIVIDUAL" | "THERAPIST",
): string {
  if (entry.invite) return `/convite/${entry.invite}`;
  return role === "THERAPIST" ? "/therapist" : "/today";
}
