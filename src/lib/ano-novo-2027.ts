// =============================================================================
//  src/lib/ano-novo-2027.ts — «A tua pergunta para 2027» (rascunho, brief 1702).
// -----------------------------------------------------------------------------
//  Página pública de aquisição: sem preço, sem email, sem campo de dados.
//  REGRA DOS AMIGOS: contas founder (planSource="founder" ou criadas antes de
//  EXISTING_ACCOUNTS_BEFORE) nunca veem a página; a decisão passa por
//  `seesNewExperience`, o único sítio onde essa regra se toma.
//  A página não tem ligação em menus, cabeçalhos, banners nem no sitemap.
// =============================================================================

import { seesNewExperience, type AudienceUser } from "./audience";

export const CAMPAIGN_PATH = "/pergunta-2027";
export const CAMPAIGN = "ano-novo-2027";

export type NewYearQuestion = { id: string; theme: string; text: string };

export const QUESTIONS: readonly NewYearQuestion[] = [
  { id: "pausa", theme: "Pausa", text: "De que preciso de descansar para começar 2027 com mais calma?" },
  { id: "gentileza", theme: "Gentileza", text: "O que diria a um amigo que sentisse o mesmo que eu sinto este ano?" },
  { id: "atencao", theme: "Atenção", text: "A que merece mais da minha atenção em 2027, e o que posso deixar de lado?" },
  { id: "corpo", theme: "Corpo", text: "O que é que o meu corpo me tem tentado dizer?" },
  { id: "relacoes", theme: "Relações", text: "Com quem quero estar mais presente em 2027?" },
  { id: "limites", theme: "Limites", text: "Onde posso dizer «não» mais cedo, sem culpa?" },
  { id: "gratidao", theme: "Gratidão", text: "O que correu melhor em 2026 do que eu admiti na altura?" },
  { id: "pequeno", theme: "Um passo", text: "Qual é o gesto mais pequeno que me aproxima de como quero viver em 2027?" },
];

/** Query de acompanhamento: o `utm_content` diz que pergunta estava escolhida. */
export function registerHref(questionId: string): string {
  const q = new URLSearchParams({
    utm_source: "pagina-pergunta",
    utm_medium: "organico",
    utm_campaign: CAMPAIGN,
    utm_content: QUESTIONS.some((x) => x.id === questionId) ? questionId : QUESTIONS[0].id,
  });
  return `/register?${q}`;
}

export type CampaignView = "visitor" | "member" | "redirect";

/** Visitante e conta nova veem a página; founder (e dúvida) é reencaminhado sem conteúdo. */
export function campaignView(user: (AudienceUser & { id?: string }) | null): CampaignView {
  if (user === null) return "visitor";
  return seesNewExperience(user) ? "member" : "redirect";
}
