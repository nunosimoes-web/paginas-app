import { expect, it } from "vitest";
import { therapistGuides } from "./therapist-guides";

it("keeps the reporter comparison tentative alongside its source", () => {
  const guide = therapistGuides.find(g => g.slug === "tarefas-terapeuticas-entre-sessoes");
  const text = guide?.sections.flatMap(s => s.paragraphs).join(" ");
  expect(text).toContain("As diferenças consoante quem reportou o cumprimento são provisórias, porque os intervalos de confiança se sobrepõem.");
  expect(text).not.toContain("os resultados variaram consoante quem reportou");
  expect(guide?.sources.map(s => s.href)).toContain("https://pubmed.ncbi.nlm.nih.gov/27816086/");
});
