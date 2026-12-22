// =============================================================================
//  src/lib/therapist-interest.ts — pedido de acesso antecipado de terapeutas.
// -----------------------------------------------------------------------------
//  Formulário público em /terapeutas. Só guarda quem o preencheu e aceitou ser
//  contactado sobre o Mindwink: sem marketing, sem listas, sem contas
//  existentes (amigos incluídos). Ver docs/THERAPIST-INTEREST.md.
// =============================================================================

import { z } from "zod";

export const PROFESSIONS = ["psicologo", "psicoterapeuta", "psiquiatra", "outro"] as const;
export const PRACTICES = ["clinica", "online", "ambos"] as const;
export const CONSENT_VERSION = "contacto-v1";

export const consentText = {
  "pt-PT": "Aceito que o Mindwink me contacte por email sobre o acesso antecipado para terapeutas. Não vou receber mais nada além disso.",
  en: "I agree that Mindwink may contact me by email about early access for therapists. I will not receive anything else.",
} as const;

export const professionLabel = {
  "pt-PT": { psicologo: "Psicólogo/a", psicoterapeuta: "Psicoterapeuta", psiquiatra: "Psiquiatra", outro: "Outra profissão" },
  en: { psicologo: "Psychologist", psicoterapeuta: "Psychotherapist", psiquiatra: "Psychiatrist", outro: "Other profession" },
} as const;

export const practiceLabel = {
  "pt-PT": { clinica: "Em consultório ou clínica", online: "Online", ambos: "Das duas formas" },
  en: { clinica: "In a clinic or office", online: "Online", ambos: "Both" },
} as const;

const checked = z.string().refine(v => ["on", "true", "1"].includes(v.toLowerCase()));

export const therapistInterestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  profession: z.enum(PROFESSIONS),
  // Opcional. Só o formato; não é validado contra a Ordem.
  orderNumber: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9 ./-]{1,19}$/).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  practice: z.enum(PRACTICES),
  consent: checked,
  locale: z.enum(["pt-PT", "en"]).optional(),
  // Origem (utm_source) vinda da página; só letras minúsculas, dígitos, _ e -.
  src: z.string().trim().regex(/^[a-z0-9_-]{1,40}$/).optional().or(z.literal("")),
});
export type TherapistInterestInput = z.infer<typeof therapistInterestSchema>;

/** Origem a guardar: só se for um utm_source simples. */
export function safeSource(value: unknown): string {
  return typeof value === "string" && /^[a-z0-9_-]{1,40}$/.test(value) ? value : "";
}

/** Resposta transacional ao pedido da própria pessoa. Texto simples, só a marca Mindwink. */
export function acknowledgement(locale: "pt-PT" | "en", name: string) {
  const first = name.trim().split(/\s+/)[0] || "";
  if (locale === "en") {
    return {
      subject: "We received your request · Mindwink",
      text: [
        first ? `Hello, ${first}.` : "Hello.",
        "",
        "We received your request for early access to Mindwink for therapists.",
        "We will write to you at this address about the access, and only about that. You don't need to do anything else.",
        "",
        "If you didn't make this request, you can ignore this email. If you want us to delete it, reply to this message.",
        "",
        "Mindwink",
        "A reflective companion. It does not replace clinical care.",
      ].join("\n"),
    };
  }
  return {
    subject: "Recebemos o teu pedido · Mindwink",
    text: [
      first ? `Olá, ${first}.` : "Olá.",
      "",
      "Recebemos o teu pedido de acesso antecipado ao Mindwink para terapeutas.",
      "Vamos escrever-te para este endereço sobre o acesso, e só sobre isso. Não precisas de fazer mais nada.",
      "",
      "Se não fizeste este pedido, podes ignorar este email. Se quiseres que o apaguemos, responde a esta mensagem.",
      "",
      "Mindwink",
      "Um apoio de reflexão. Não substitui acompanhamento clínico.",
    ].join("\n"),
  };
}
