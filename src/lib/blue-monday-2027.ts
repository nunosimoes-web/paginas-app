// =============================================================================
//  src/lib/blue-monday-2027.ts — «Blue Monday» (rascunho, brief 1766).
// -----------------------------------------------------------------------------
//  Página pública de aquisição para segunda-feira 18/01/2027: uma leitura honesta
//  do mito + UM exercício gratuito que JÁ existe em data/content_365.json (copiado
//  sem alterações; tests/blue-monday-2027.test.tsx confirma-o). Sem preço, sem
//  email, sem campo de dados, sem conteúdo clínico novo.
//  REGRA DOS AMIGOS: contas founder (planSource="founder" ou criadas antes de
//  EXISTING_ACCOUNTS_BEFORE) nunca veem a página; a decisão passa por
//  `seesNewExperience`, o único sítio onde essa regra se toma.
//  A página não tem ligação em menus, cabeçalhos, banners nem no sitemap.
// =============================================================================

import { seesNewExperience, type AudienceUser } from "./audience";

export const CAMPAIGN_PATH = "/blue-monday-2027";
export const CAMPAIGN = "blue-monday-2027";

/** Peça de data/content_365.json (type EXERCISE, theme self_criticism, depth 1, mood low). */
export const EXERCISE_PIECE_ID = "pc_e1d10ce5c83f";

export type Lang = "pt-PT" | "en";

export type SourceLink = { name: string; date: string; href: string; lang: string };

type Copy = {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lead: string;
  mythTitle: string;
  myth: readonly string[];
  exerciseTitle: string;
  exerciseIntro: string;
  exerciseText: string;
  cta: string;
  ctaMember: string;
  ctaNote: string;
  sourcesTitle: string;
  sources: readonly SourceLink[];
  disclaimer: string;
};

// Fontes lidas a 24/12/2026 (ver intel.md do job 1766). Só se afirma o que estas duas páginas dizem.
const SOURCES_PT: readonly SourceLink[] = [
  {
    name: "Observador",
    date: "15/01/2018",
    href: "https://observador.pt/2018/01/15/hoje-e-o-dia-mais-triste-do-ano-mas-a-nova-onda-e-esquecer-isso/",
    lang: "pt-PT",
  },
  {
    name: "Pplware",
    date: "19/01/2026",
    href: "https://pplware.sapo.pt/internet/afinal-a-blue-monday-nao-e-o-dia-mais-triste-do-ano/",
    lang: "pt-PT",
  },
];
const SOURCES_EN: readonly SourceLink[] = SOURCES_PT.map((s) => ({ ...s, date: s.date.split("/").reverse().join("-") }));

export const COPY: Record<Lang, Copy> = {
  "pt-PT": {
    title: "Blue Monday: o dia mais triste do ano?",
    description: "A Blue Monday nasceu num comunicado de uma agência de viagens. Janeiro pode custar, e sentir-se em baixo é humano. Um exercício de um minuto, grátis.",
    eyebrow: "Segunda-feira, 18 de janeiro",
    h1: "Blue Monday: o dia mais triste do ano?",
    lead: "Não é bem assim. Mas janeiro pode custar, e tu não tens de fingir que não.",
    mythTitle: "O que se sabe",
    myth: [
      "A ideia surgiu em 2005, numa campanha da agência de viagens Sky Travel, com uma «fórmula» de clima, dívidas e resoluções falhadas. A imprensa portuguesa diz que não tem base científica sólida.",
      "Um psicólogo citado pelo Observador diz que não há evidências de um dia mais triste do ano, mas admite que as segundas-feiras e o inverno também são difíceis, e que estar triste é normal.",
      "Por isso, em vez de esperar por um dia «mau», podes fazer uma coisa pequena hoje.",
    ],
    exerciseTitle: "Um exercício de um minuto",
    exerciseIntro: "É uma das práticas do Mindwink. Não precisas de conta para a fazer agora.",
    exerciseText: "Faz uma pausa de um minuto. Não tentes mudar nada — só repara em como estás a respirar, sem corrigir. Por vezes, a única tarefa é estar presente sem te exigires nada.",
    cta: "Começar grátis",
    ctaMember: "Ir para o meu diário",
    ctaNote: "Criar conta é grátis e não pede cartão. Nada do que leste aqui é guardado ou enviado.",
    sourcesTitle: "Fontes",
    sources: SOURCES_PT,
    disclaimer: "O Mindwink é um diário privado com perguntas para pensar. Não substitui apoio psicológico.",
  },
  en: {
    title: "Blue Monday: the saddest day of the year?",
    description: "Blue Monday started as a travel agency press release. January can be hard, and feeling low is human. A free one-minute exercise.",
    eyebrow: "Monday, 18 January",
    h1: "Blue Monday: the saddest day of the year?",
    lead: "Not really. But January can be hard, and you don't have to pretend it isn't.",
    mythTitle: "What we know",
    myth: [
      "The idea appeared in 2005, in a campaign by the travel agency Sky Travel, with a “formula” of weather, debt and failed resolutions. The Portuguese press reports it has no solid scientific basis.",
      "A psychologist quoted by Observador says there is no evidence of a saddest day of the year, but admits that Mondays and winter are hard too, and that being sad is normal.",
      "So instead of waiting for a “bad” day, you can do one small thing today.",
    ],
    exerciseTitle: "A one-minute exercise",
    exerciseIntro: "It is one of the practices in Mindwink. You don't need an account to do it right now.",
    exerciseText: "Take a one-minute pause. Don't try to change anything — just notice how you're breathing, without correcting it. Sometimes the only task is to be present without demanding anything of yourself.",
    cta: "Start free",
    ctaMember: "Go to my journal",
    ctaNote: "Creating an account is free and needs no card. Nothing you read here is saved or sent.",
    sourcesTitle: "Sources (in Portuguese)",
    sources: SOURCES_EN,
    disclaimer: "Mindwink is a private journal with questions to think about. It is not a substitute for psychological support.",
  },
};

export function copyFor(locale: string): Copy {
  return locale === "en" ? COPY.en : COPY["pt-PT"];
}

/** Query de acompanhamento da campanha. */
export function registerHref(): string {
  const q = new URLSearchParams({
    utm_source: "pagina-blue-monday",
    utm_medium: "organico",
    utm_campaign: CAMPAIGN,
    utm_content: "exercicio-1-minuto",
  });
  return `/register?${q}`;
}

export type CampaignView = "visitor" | "member" | "redirect";

/** Visitante e conta nova veem a página; founder (e dúvida) é reencaminhado sem conteúdo. */
export function campaignView(user: (AudienceUser & { id?: string }) | null): CampaignView {
  if (user === null) return "visitor";
  return seesNewExperience(user) ? "member" : "redirect";
}
