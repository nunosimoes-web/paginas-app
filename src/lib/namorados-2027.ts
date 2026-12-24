// =============================================================================
//  src/lib/namorados-2027.ts — «Perguntas para fazer a dois» (rascunho, brief 1725).
// -----------------------------------------------------------------------------
//  Página pública de aquisição para o Dia dos Namorados (14/02/2027): sem preço,
//  sem email, sem campo de dados. As perguntas são peças que JÁ existem em
//  data/content_365.json, copiadas sem alterações (tests/namorados-2027.test.tsx
//  confirma-o). Não se escreve conteúdo novo da app.
//  REGRA DOS AMIGOS: contas founder (planSource="founder" ou criadas antes de
//  EXISTING_ACCOUNTS_BEFORE) nunca veem a página; a decisão passa por
//  `seesNewExperience`, o único sítio onde essa regra se toma.
//  A página não tem ligação em menus, cabeçalhos, banners nem no sitemap.
// =============================================================================

import { seesNewExperience, type AudienceUser } from "./audience";

export const CAMPAIGN_PATH = "/namorados-2027";
export const CAMPAIGN = "namorados-2027";

export type CoupleQuestion = { pieceId: string; text: string };
export type CoupleTheme = { id: string; theme: string; questions: readonly CoupleQuestion[] };

export const THEMES: readonly CoupleTheme[] = [
  {
    id: "seguranca",
    theme: "Segurança",
    questions: [
      { pieceId: "pc_60bc9c3b19c2", text: "Quem me faz sentir seguro para ser eu próprio? Quando foi a última vez que lho disse?" },
    ],
  },
  {
    id: "conversa",
    theme: "Uma conversa",
    questions: [
      { pieceId: "pc_0d1749aa3c54", text: "Que conversa tenho andado a adiar, e o que receio que aconteça se a tiver?" },
    ],
  },
  {
    id: "ser-visto",
    theme: "Ser visto",
    questions: [
      { pieceId: "pc_cb04c9585d10", text: "Que gesto pequeno faria alguém sentir-se visto hoje?" },
      { pieceId: "pc_0e30e78fc6e6", text: "Como gostaria que as pessoas se sentissem depois de estarem comigo?" },
    ],
  },
  {
    id: "gratidao",
    theme: "Gratidão",
    questions: [
      { pieceId: "pc_4e8741ec7a07", text: "Quem tornou a minha semana mais leve, mesmo sem saber?" },
      { pieceId: "pc_8f4e3643f0c2", text: "Que ajuda recebi recentemente sem ter pedido — e reparei nela?" },
    ],
  },
  {
    id: "espaco",
    theme: "Espaço para mim",
    questions: [
      { pieceId: "pc_8481af0493f6", text: "Onde confundo cuidar dos outros com desaparecer de mim?" },
      { pieceId: "pc_a77f5941d5b4", text: "Onde confundo amor com sacrifício de mim próprio?" },
    ],
  },
  {
    id: "gesto",
    theme: "Um gesto",
    questions: [
      {
        pieceId: "pc_7437a4dc7b17",
        text: "Envia uma mensagem curta e sincera a alguém de quem gostas, sem motivo nenhum. A conexão não precisa de ocasião — e fortalece-te tanto a ti como a quem a recebe.",
      },
    ],
  },
];

/** Query de acompanhamento: o `utm_content` diz que tema estava escolhido. */
export function registerHref(themeId: string): string {
  const q = new URLSearchParams({
    utm_source: "pagina-namorados",
    utm_medium: "organico",
    utm_campaign: CAMPAIGN,
    utm_content: THEMES.some((x) => x.id === themeId) ? themeId : THEMES[0].id,
  });
  return `/register?${q}`;
}

export type CampaignView = "visitor" | "member" | "redirect";

/** Visitante e conta nova veem a página; founder (e dúvida) é reencaminhado sem conteúdo. */
export function campaignView(user: (AudienceUser & { id?: string }) | null): CampaignView {
  if (user === null) return "visitor";
  return seesNewExperience(user) ? "member" : "redirect";
}
