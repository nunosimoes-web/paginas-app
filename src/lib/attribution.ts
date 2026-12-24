// =============================================================================
//  src/lib/attribution.ts — de que campanha veio a conta nova.
// -----------------------------------------------------------------------------
//  Só aceita campanhas de uma lista fechada e uma fonte curta em [a-z0-9_-];
//  qualquer outra coisa é ignorada (nunca guardamos texto livre de terceiros).
//  Não identifica pessoas: é o mesmo que já vai no URL da ligação.
// =============================================================================

/** Campanhas de aquisição conhecidas. Acrescentar aqui é a única forma de aceitar outra. */
export const CAMPAIGNS = ["diaspora", "terapeutas-ficha"] as const;
export type Campaign = (typeof CAMPAIGNS)[number];

export type Attribution = { source: string; campaign: Campaign };

const SOURCE_PATTERN = /^[a-z0-9_-]{1,32}$/;
/** Fonte usada quando a pessoa chega à página sem utm_source (ex.: pesquisa direta). */
export const DEFAULT_SOURCE = "pagina";

type RawParams = Record<string, string | string[] | undefined>;

export function cleanAttribution(source: unknown, campaign: unknown): Attribution | null {
  if (typeof campaign !== "string") return null;
  const c = campaign.trim().toLowerCase();
  if (!(CAMPAIGNS as readonly string[]).includes(c)) return null;
  const s = typeof source === "string" ? source.trim().toLowerCase() : "";
  return { source: SOURCE_PATTERN.test(s) ? s : DEFAULT_SOURCE, campaign: c as Campaign };
}

export function parseAttribution(params: RawParams): Attribution | null {
  return cleanAttribution(params.utm_source, params.utm_campaign);
}

/** Query a manter entre a página, /register e /login. */
export function attributionQuery(a: Attribution | null): Record<string, string> {
  return a ? { utm_source: a.source, utm_campaign: a.campaign } : {};
}

/**
 * Query que o botão «Criar conta» de /terapeutas reencaminha para /register quando a visita chegou
 * de uma campanha da lista fechada: fonte e campanha validadas, mais o meio (mesmo padrão curto).
 * Sem campanha da lista devolve null e o botão mantém a sua query interna.
 */
export function forwardedQuery(params: RawParams): Record<string, string> | null {
  const a = parseAttribution(params);
  if (!a) return null;
  const m = typeof params.utm_medium === "string" ? params.utm_medium.trim().toLowerCase() : "";
  return { ...attributionQuery(a), ...(SOURCE_PATTERN.test(m) ? { utm_medium: m } : {}) };
}
