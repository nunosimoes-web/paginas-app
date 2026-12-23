import { describe, expect, it } from "vitest";
import { attributionQuery, cleanAttribution, parseAttribution } from "./attribution";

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
});
