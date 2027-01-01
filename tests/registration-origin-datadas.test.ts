// Job 2360: as páginas datadas publicadas (/pergunta-2027, /namorados-2027, /blue-monday-2027)
// ligam ao registo com UTM próprias. A lista fechada tem de as reconhecer, senão a conta fica sem origem.
import { describe, expect, it } from "vitest";
import { registrationOrigin } from "../src/lib/registration-origin";
import { registerHref as pergunta } from "../src/lib/ano-novo-2027";
import { registerHref as namorados } from "../src/lib/namorados-2027";
import { registerHref as blueMonday } from "../src/lib/blue-monday-2027";

const fromHref = (href: string) => {
  const q = new URL(href, "https://mindwink.cognixhub.com").searchParams;
  return registrationOrigin({ utmSource: q.get("utm_source"), utmMedium: q.get("utm_medium"), utmCampaign: q.get("utm_campaign"), landingReferrer: null });
};

describe("origem de registo das páginas datadas", () => {
  it.each([
    ["pergunta-2027", (pergunta as (id?: string) => string)("gentileza"), "pagina-pergunta", "ano-novo-2027"],
    ["namorados-2027", (namorados as (id?: string) => string)("conversa"), "pagina-namorados", "namorados-2027"],
    ["blue-monday-2027", (blueMonday as () => string)(), "pagina-blue-monday", "blue-monday-2027"],
  ])("%s: fonte, meio e campanha reconhecidos", (_n, href, source, campaign) => {
    expect(fromHref(href)).toEqual({ utmSource: source, utmMedium: "organico", utmCampaign: campaign, landingReferrer: null });
  });

  it("continua fechada: texto livre não passa", () => {
    expect(registrationOrigin({ utmSource: "pagina-qualquer", utmMedium: "x", utmCampaign: "ano-novo-2028" }))
      .toEqual({ utmSource: null, utmMedium: null, utmCampaign: null, landingReferrer: null });
  });
});
