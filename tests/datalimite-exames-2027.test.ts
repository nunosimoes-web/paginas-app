import { expect, it } from "vitest";
import educacao from "../datalimite/data/educacao.json";

const despacho = "https://files.diariodarepublica.pt/2s/2026/12/241000002/0000200006.pdf";

it("respeita os dias e o intervalo das provas práticas do anexo I", () => {
  const moda = educacao.find(p => p.id === "provas-moda-2027")!;
  expect(moda).toMatchObject({ fonte_url: despacho, data_inicio: "2027-04-19", data_fim: "2027-04-30" });
  expect(moda.notas).toMatch(/Educação Física.*Educação Visual.*entre 19 e 30 de abril/);
  expect(moda.datas).toEqual([
    { data: "2027-04-19", descricao: "Português 4.º ano" },
    { data: "2027-04-21", descricao: "Matemática 4.º ano" },
    { data: "2027-04-22", descricao: "Português 6.º ano" },
    { data: "2027-04-27", descricao: "Matemática 6.º ano" },
    { data: "2027-04-30", descricao: "Fim do período das provas práticas", ambito: "ModA, 4.º e 6.º anos" },
  ]);
});

it("respeita as colunas da 1.ª fase no quadro 1 do anexo IV", () => {
  const exames = educacao.find(p => p.id === "exames-nacionais-2027-1-fase")!;
  expect(exames).toMatchObject({ fonte_url: despacho, data_inicio: "2027-06-16", data_fim: "2027-06-28" });
  expect(exames.datas).toEqual([
    { data: "2027-06-16", descricao: "Português (639)" },
    { data: "2027-06-18", descricao: "Física e Química A" },
    { data: "2027-06-22", descricao: "História A" },
    { data: "2027-06-23", descricao: "Matemática A" },
    { data: "2027-06-25", descricao: "Biologia e Geologia" },
    { data: "2027-07-14", descricao: "Afixação de pautas da 1.ª fase" },
  ]);
});

it("cita o Despacho (alta) na 2.ª fase dos exames e nas provas finais do 9.º ano, sem mudar as datas", () => {
  const f2 = educacao.find(p => p.id === "exames-nacionais-2027-2-fase")!;
  expect(f2).toMatchObject({ fonte_url: despacho, confianca: "alta", data_inicio: "2027-07-20", data_fim: "2027-07-26" });
  expect(f2.fonte_nome).toMatch(/anexo IV, quadro 2/);
  expect((f2.datas as { data: string }[]).map(d => d.data)).toEqual(["2027-07-20", "2027-08-06"]);
  const b9 = educacao.find(p => p.id === "provas-finais-9-ano-2027")!;
  expect(b9).toMatchObject({ fonte_url: despacho, confianca: "alta", data_inicio: "2027-06-18", data_fim: "2027-06-21" });
  expect(b9.fonte_nome).toMatch(/anexo II/);
  expect((b9.datas as { data: string }[]).map(d => d.data)).toEqual(["2027-06-18", "2027-06-21"]);
  for (const p of [f2, b9]) expect(JSON.stringify(p)).not.toMatch(/proposta|Público|publico\.pt|consulta pública/);
});
