import { describe, expect, it } from "vitest";
import { copy, HELP_CHECKED } from "./copy";

const all = JSON.stringify(copy);

describe("página para quem vive fora", () => {
  it("não escreve preços: vêm das mensagens da página de preços", () => {
    expect(all).not.toMatch(/€|\bEUR\b|\d+[.,]\d{2}\s?(euros?|\/)/i);
  });

  it("não promete terapia nem tratamento e diz o que não é", () => {
    expect(all).not.toMatch(/\b(cura|curar|tratamento garantido|diagnostic[ao]s? grátis)\b/i);
    expect(copy.not.join(" ")).toMatch(/não é terapia/i);
    expect(copy.not.join(" ")).toMatch(/não substitui/i);
  });

  it("sem marca Gymboree nem testemunhos inventados", () => {
    expect(all).not.toMatch(/gymboree|testemunho|«|“/i);
  });

  it("cada país tem contactos com ligação telefónica e fonte oficial https", () => {
    expect(copy.help.map((h) => h.country)).toEqual(["Portugal", "França", "Suíça", "Luxemburgo", "Reino Unido"]);
    for (const h of copy.help) {
      expect(h.lines.length).toBeGreaterThan(0);
      for (const l of h.lines) expect(l.tel).toMatch(/^\d{3,12}$/);
      expect(h.source.url).toMatch(/^https:\/\//);
    }
    expect(HELP_CHECKED).toBe("23/12/2026");
  });
});
