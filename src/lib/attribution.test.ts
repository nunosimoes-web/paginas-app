import { describe, expect, it } from "vitest";
import { CAMPAIGNS, attributionQuery, cleanAttribution, forwardedQuery, parseAttribution } from "./attribution";

describe("atribuição da campanha", () => {
  it("aceita a campanha diaspora com a fonte indicada", () => {
    expect(parseAttribution({ utm_source: "lusojornal", utm_campaign: "diaspora" })).toEqual({
      source: "lusojornal",
      campaign: "diaspora",
    });
  });

  it("sem fonte válida usa «pagina» e mantém a campanha", () => {
    for (const source of [undefined, "", "Rádio Latina!", "a".repeat(40), ["x"], "https://evil.example"]) {
      expect(cleanAttribution(source, "diaspora")?.source).toBe("pagina");
    }
  });

  it("normaliza maiúsculas", () => {
    expect(cleanAttribution("FaPS", " Diaspora ")).toEqual({ source: "faps", campaign: "diaspora" });
  });

  it("ignora campanhas fora da lista e valores que não são texto", () => {
    for (const campaign of [undefined, "", "outra", "diaspora2", ["diaspora"], 7, "<script>"]) {
      expect(cleanAttribution("x", campaign)).toBeNull();
    }
    expect(parseAttribution({})).toBeNull();
  });

  it("a query só leva os dois campos permitidos", () => {
    expect(attributionQuery(null)).toEqual({});
    expect(attributionQuery({ source: "faps", campaign: "diaspora" })).toEqual({
      utm_source: "faps",
      utm_campaign: "diaspora",
    });
  });

  it("1661: aceita terapeutas-ficha (lista fechada, não texto livre) e continua a recusar o resto", () => {
    expect([...CAMPAIGNS]).toEqual(["diaspora", "terapeutas-ficha"]);
    expect(parseAttribution({ utm_source: "ficha", utm_campaign: "terapeutas-ficha" })).toEqual({ source: "ficha", campaign: "terapeutas-ficha" });
    for (const campaign of ["capterra", "terapeutas", "terapeutas-ficha2", "terapeutas-ficha ", "therapist_acquisition", "Terapeutas_Ficha"]) {
      if (campaign === "terapeutas-ficha ") expect(cleanAttribution("x", campaign)?.campaign).toBe("terapeutas-ficha"); // trim
      else expect(cleanAttribution("x", campaign)).toBeNull();
    }
  });

  it("1661: o botão reencaminha source/medium/campaign validados; sem campanha da lista devolve null", () => {
    expect(forwardedQuery({ utm_source: "ficha", utm_medium: "partilha", utm_campaign: "terapeutas-ficha" }))
      .toEqual({ utm_source: "ficha", utm_campaign: "terapeutas-ficha", utm_medium: "partilha" });
    expect(forwardedQuery({ utm_source: "ficha", utm_campaign: "terapeutas-ficha" }))
      .toEqual({ utm_source: "ficha", utm_campaign: "terapeutas-ficha" });
    expect(forwardedQuery({ utm_source: "ficha", utm_medium: "https://evil.example", utm_campaign: "terapeutas-ficha" }))
      .toEqual({ utm_source: "ficha", utm_campaign: "terapeutas-ficha" });
    for (const p of [{}, { utm_source: "ficha" }, { utm_campaign: "capterra" }, { utm_campaign: ["x"] }])
      expect(forwardedQuery(p)).toBeNull();
  });
});
