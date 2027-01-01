// =============================================================================
//  src/lib/register-metrics.ts — contadores diários agregados do registo.
// -----------------------------------------------------------------------------
//  Só incrementa linhas de MetricCounter (chave + dia). Nunca recebe email, IP,
//  user-agent nem qualquer dado pessoal. Um erro a contar nunca bloqueia o registo.
//  Leitura: ver CONSULTA.md (trabalho/mindwink/registo-zero-2344).
// =============================================================================

import { prisma } from "./prisma";

export const REGISTER_EVENTS = [
  "register_view",
  "register_view_therapist",
  "register_submit",
  "register_reject_turnstile",
  "register_reject_validation",
  "register_reject_duplicate",
  "register_reject_other",
  "register_created_individual",
  "register_created_therapist",
  "register_pending_individual",
  "register_pending_therapist",
] as const;

export type RegisterEvent = (typeof REGISTER_EVENTS)[number];

/** A fixed `qa_` namespace keeps marked test events out of the real totals. */
export async function countRegister(event: RegisterEvent, qa = false) {
  try {
    const key = (qa ? "qa_" : "") + event;
    const day = new Date(new Date().toISOString().slice(0, 10));
    await prisma.metricCounter.upsert({
      where: { key_day: { key, day } },
      create: { key, day, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch {
    // contar nunca pode estragar o registo
  }
}
