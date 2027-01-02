// Vocabulário fechado dos links de aquisição. Nunca persistir texto livre,
// utm_content, caminhos, parâmetros de pesquisa ou identificadores de convite.
function allowed(value: unknown, choices: string[]) {
  if (typeof value !== "string") return null;
  const token = value.trim().toLowerCase();
  return choices.includes(token) ? token : null;
}

export function registrationOrigin(value: unknown) {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    utmSource: allowed(raw.utmSource, [
      "mindwink", "guia", "guia-terapeuta", "terapeutas", "ficha", "intervisao",
      "convite", "circulo", "coautoria", "opp", "capterra", "ponte", "cognixhub",
      "paginasemetaforas", "parentclasses", "playandmusic", "google", "instagram", "facebook",
      "pagina-pergunta", "pagina-namorados", "pagina-blue-monday",
    ]),
    utmMedium: allowed(raw.utmMedium, [
      "internal", "ficha", "directory", "email", "partilha", "peca", "pessoal",
      "social", "ponte", "referral", "organic", "organico",
    ]),
    utmCampaign: allowed(raw.utmCampaign, [
      "mindwink", "guias", "therapist_acquisition", "diario_entre_sessoes",
      "clinicas-parceiras", "listagem-gratuita", "namorados-2027", "pecas-por-tema",
      "terapeutas-ficha", "terapeutas-pt-1690", "ano-novo-2027", "blue-monday-2027",
    ]),
    landingReferrer: allowed(raw.landingReferrer, [
      "google.com", "google.pt", "bing.com", "duckduckgo.com", "instagram.com",
      "facebook.com", "linkedin.com", "cognixhub.com", "parenting.cognixhub.com",
      "paginasemetaforas.pt", "parentclasses.org", "playandmusic.pt",
    ]),
  };
}
