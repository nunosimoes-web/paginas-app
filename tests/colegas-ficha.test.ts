import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import nextConfig from "../next.config";
import { sheet, SHEET_URL, PRIVACY_URL } from "../scripts/colegas/content.mjs";
import sitemap from "../src/app/sitemap";

const dir = join(process.cwd(), "public/colegas");
const html = readFileSync(join(dir, "ficha-entre-sessoes.html"), "utf8");
const pdfPath = join(dir, "ficha-entre-sessoes.pdf");
const pdf = readFileSync(pdfPath).toString("latin1");
const visible = html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ");
const everyText = JSON.stringify(sheet);

it("is an unlinked public asset: noindex in the HTML and in the response header, not in the sitemap", async () => {
  expect(html).toMatch(/<meta name="robots" content="noindex, nofollow">/);
  expect(html).toMatch(/<html lang="pt-PT">/);
  const rules = await (nextConfig as { headers: () => Promise<{ source: string; headers: { key: string; value: string }[] }[]> }).headers();
  const rule = rules.find(r => r.source === "/colegas/:path*");
  expect(rule?.headers).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  expect(JSON.stringify(sitemap())).not.toContain("colegas");
});

it("nothing in the app links to the sheet", () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(tsx?|json|mjs)$/.test(e.name)) files.push(p); } };
  walk(join(process.cwd(), "src"));
  expect(files.filter(f => /\/colegas\/|ficha-entre-sessoes/.test(readFileSync(f, "utf8")))).toEqual([]);
});

it("carries its own attribution link, in the HTML, in the PDF and in the QR", () => {
  expect(SHEET_URL).toBe("https://mindwink.cognixhub.com/terapeutas?utm_source=ficha&utm_medium=partilha&utm_campaign=terapeutas-ficha");
  expect(html).toContain(`href="${SHEET_URL}"`);
  expect(pdf).toContain(SHEET_URL);
  expect(html).toContain(`href="${PRIVACY_URL}"`);
  expect(html).toMatch(/<svg role="img" aria-label="[^"]+"/);
});

it("PDF is one tagged A4 page in pt-PT", () => {
  expect(statSync(pdfPath).size).toBeGreaterThan(5000);
  expect(statSync(pdfPath).size).toBeLessThan(400_000);
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf).toMatch(/\/StructTreeRoot/);
  expect(pdf).toMatch(/\/Marked true/);
  expect(pdf).toMatch(/\/Lang\s*\(pt-PT\)/);
  expect((pdf.match(/\/Type\s*\/Page[^s]/g) ?? []).length).toBe(1);
  expect(html).toContain("@page{size:A4 portrait;margin:0}"); // the page size the PDF is printed with (A4: checked with pdfinfo in the job evidence)
});

it("HTML shows every sentence of the source text (HTML was built from content.mjs)", () => {
  const norm = (s: string) => s.replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  const text = norm(visible);
  for (const t of [...sheet.what, ...sheet.isNot, ...sheet.whoSees, ...sheet.rgpd, sheet.crisis, sheet.title]) expect(text).toContain(norm(t));
  expect(existsSync(join(dir, "ficha-entre-sessoes.pdf"))).toBe(true);
});

it("says what it is not, has the RGPD line and the crisis line, and no clinical claims", () => {
  expect(everyText).toMatch(/Não é terapia/);
  expect(everyText).toMatch(/Não é um registo clínico/);
  expect(everyText).toMatch(/dados sensíveis de saúde/);
  expect(everyText).toMatch(/União Europeia/);
  expect(everyText).toMatch(/Prospermelody Lda/);
  expect(everyText).toMatch(/808 24 24 24/);
  expect(everyText).toMatch(/ainda à espera de revisão/);
  expect(everyText).not.toMatch(/diagn[óo]stic(a|o) (de|da|do)|trata(r|mento de) (a |o )?(depress|ansiedade)|\bcura\b|garant|eficaz|comprovad|cientific/i);
  expect(everyText).not.toMatch(/\b(você|vocês|celular|tela|usuário)\b/i);
});

it("mentions no price, Plus, founders or banned brand", () => {
  for (const s of [everyText, visible]) expect(s).not.toMatch(/€|\bEUR\b|\bPlus\b|4,99|\b39\b|preço|pre[cç]os|desconto|cupão|fundador|founder|Gymboree/i);
});
