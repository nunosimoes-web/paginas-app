import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { afterAll, beforeAll, expect, it } from "vitest";

const dist = mkdtempSync(join(tmpdir(), "dl-1692-test-"));
const aimi = "aimi-tributacao-conjunta-2027";
const faturas = "comunicacao-faturas-at-2027";

beforeAll(() => {
  execFileSync("node", ["datalimite/build.mjs"], {
    env: { ...process.env, DIST_DIR: dist, BUILD_DATE: "2026-12-27" },
  });
});
afterAll(() => rmSync(dist, { recursive: true, force: true }));

function page(id: string) {
  return new JSDOM(readFileSync(join(dist, id, "index.html"), "utf8")).window.document;
}

function faq(document: Document) {
  return Array.from(document.querySelectorAll('script[type="application/ld+json"]'))
    .map((script) => JSON.parse(script.textContent || "{}"))
    .find((item) => item["@type"] === "FAQPage");
}

function prazo(id: string) {
  const dataset = JSON.parse(readFileSync(join(dist, "prazos.json"), "utf8"));
  return dataset.prazos.find((item: { id: string }) => item.id === id);
}

it("limita o prazo de maio do AIMI aos casais e mostra as duas datas das heranças", () => {
  const document = page(aimi);
  const item = prazo(aimi);
  const answer = document.querySelector(".answer")?.textContent;
  expect(answer).toContain("Casados e unidos de facto podem optar pela tributação conjunta até 31 de maio de 2027");
  expect(answer).toContain("o cabeça de casal entrega a declaração de 1 a 31 de março");
  expect(answer).toContain("Cada herdeiro confirma a sua quota de 1 a 30 de abril");
  expect(faq(document).mainEntity[0].acceptedAnswer.text).toBe(answer);
  expect(item.resposta).toBe(answer);
  expect(item.quem).not.toContain("herdeiros");
  expect(item.ocorrencias).toEqual(["2027-05-31"]);
  expect(item.fonte_url).toMatch(/cimi135d\.aspx$/);
  expect(item.fontes.map((source: string[]) => source[2])).toEqual([
    "deve ser apresentada de 1 a 31 de março",
    "devem ser apresentadas de 1 a 30 de abril",
  ]);
});

it("assinala a confirmação pendente das faturas e conserva as datas de referência", () => {
  const document = page(faturas);
  const item = prazo(faturas);
  const note = document.querySelector(".note")?.textContent;
  expect(note).toContain("Prazo geral de 2027 não verificado.");
  expect(note).toContain("prevê o dia 7 do mês seguinte");
  expect(note).toContain("Os dias 8 de abril e 8 de maio de 2026 resultaram de despachos");
  expect(note).toContain(item.aviso);
  expect(faq(document).mainEntity[0].acceptedAnswer.text).toContain("A regra geral de 2027 está por confirmar.");
  expect(item.ocorrencias).toEqual([
    "2027-01-05", "2027-02-05", "2027-03-05", "2027-04-05", "2027-05-05", "2027-06-07",
    "2027-07-05", "2027-08-31", "2027-09-06", "2027-10-06", "2027-11-05", "2027-12-06",
  ]);
});
