// datalimite.pt: calendários em PDF (forense e fiscal 2027). G0: todas as datas dos PDF são as de prazos.json,
// cada PDF cabe numa página A4, a página /calendarios-pdf/ é noindex e, sem CALENDARIOS_PDF=1, a build não muda.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../datalimite");
const BASE = "https://www.datalimite.pt";
const BUILD_DATE = "2026-12-22";
const A4 = { w: 595.276, h: 841.89 };
const MARGEM = 28;

type Prazo = { id: string; titulo: string; url: string; sectores?: string[]; entidade?: string; estado?: string; datas?: (string | { data: string })[]; data_fim?: string | null; data_inicio?: string | null; ocorrencias?: string[] };
type Texto = { x: number; y: number; size: number; fonte: string; texto: string };

const tmp: string[] = [];
function build(env: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "datalimite-pdf-"));
  tmp.push(dir);
  execFileSync("node", [path.join(ROOT, "build.mjs")], { env: { ...process.env, CALENDARIO_ESCOLAR: "0", MIRR_PACOTES: "0", BASE_URL: BASE, BUILD_DATE, DIST_DIR: dir, ...env }, stdio: "pipe" });
  return dir;
}

// ---------- leitor mínimo de PDF (independente do gerador) ----------
function desescapar(s: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && i + 1 < s.length) { out.push(s.charCodeAt(i + 1)); i++; } else out.push(s.charCodeAt(i));
  }
  return Uint8Array.from(out);
}
function textos(pdf: Buffer): Texto[] {
  const src = pdf.toString("latin1");
  const re = /BT \/(F\d) ([\d.]+) Tf [\d. ]+ rg 1 0 0 1 ([\d.-]+) ([\d.-]+) Tm \(((?:\\.|[^\\)])*)\) Tj ET/g;
  const dec = new TextDecoder("windows-1252");
  return [...src.matchAll(re)].map((m) => ({ fonte: m[1], size: +m[2], x: +m[3], y: +m[4], texto: dec.decode(desescapar(m[5])) }));
}
function ligacoes(pdf: Buffer): string[] {
  return [...pdf.toString("latin1").matchAll(/\/URI \(((?:\\.|[^\\)])*)\)/g)].map((m) => m[1]);
}
const larguraAprox = (t: Texto) => t.texto.length * t.size * 0.3; // limite inferior: as larguras reais são maiores
const isoBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const datasDe = (p: Prazo) => [...new Set([...(p.datas || []).map((x) => (typeof x === "string" ? x : x.data)), p.data_fim].filter((s): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s)))].sort();

let comPdf = "";
let semPdf = "";
let prazosJson: { atualizado: string; prazos: Prazo[] };
let forense: Buffer;
let fiscal: Buffer;
let tForense: Texto[];
let tFiscal: Texto[];

beforeAll(() => {
  comPdf = build({ CALENDARIOS_PDF: "1" });
  semPdf = build({});
  prazosJson = JSON.parse(fs.readFileSync(path.join(comPdf, "prazos.json"), "utf8"));
  forense = fs.readFileSync(path.join(comPdf, "calendario-forense-2027.pdf"));
  fiscal = fs.readFileSync(path.join(comPdf, "calendario-fiscal-2027.pdf"));
  tForense = textos(forense);
  tFiscal = textos(fiscal);
});

describe("calendários PDF: A4 de uma página", () => {
  for (const [nome, get] of [["forense", () => forense], ["fiscal", () => fiscal]] as const) {
    it(`${nome}: PDF válido, 1 página, A4, xref certo`, () => {
      const pdf = get();
      const s = pdf.toString("latin1");
      expect(s.startsWith("%PDF-1.4")).toBe(true);
      expect(s.trimEnd().endsWith("%%EOF")).toBe(true);
      expect([...s.matchAll(/\/Type \/Page /g)]).toHaveLength(1);
      expect(s).toMatch(/\/Type \/Pages \/Kids \[3 0 R\] \/Count 1/);
      expect(s).toContain(`/MediaBox [0 0 ${A4.w} ${A4.h}]`);
      // cada objeto começa onde o xref diz
      const xref = +s.match(/startxref\n(\d+)/)![1];
      const linhas = s.slice(xref).split("\n");
      const total = +linhas[1].split(" ")[1];
      for (let i = 1; i < total; i++) {
        const off = +linhas[2 + i].slice(0, 10);
        expect(s.slice(off, off + `${i} 0 obj`.length), `objeto ${i}`).toBe(`${i} 0 obj`);
      }
    });

    it(`${nome}: todo o texto fica dentro da folha e das margens`, () => {
      const ts = nome === "forense" ? tForense : tFiscal;
      expect(ts.length).toBeGreaterThan(40);
      for (const t of ts) {
        expect(t.texto, "carácter não suportado").not.toContain("?");
        expect(t.x, t.texto).toBeGreaterThanOrEqual(MARGEM - 1);
        expect(t.x + larguraAprox(t), t.texto).toBeLessThanOrEqual(A4.w - MARGEM + 1);
        expect(t.y - 2, t.texto).toBeGreaterThan(14); // rodapé acima da margem inferior
        expect(t.y + t.size, t.texto).toBeLessThan(A4.h);
        expect(t.size, t.texto).toBeGreaterThanOrEqual(5);
      }
    });

    it(`${nome}: a descarga não tem formulário e a licença e o rodapé estão lá`, () => {
      const ts = (nome === "forense" ? tForense : tFiscal).map((t) => t.texto).join("\n");
      expect(ts).toContain("datalimite.pt");
      expect(ts).toContain("CC BY 4.0");
      expect(ts).toContain(`Datas verificadas a ${isoBr(prazosJson.atualizado)}`);
      expect(get().toString("latin1")).not.toMatch(/\/AcroForm|\/Widget/);
    });
  }

  it("renderizador real (se existir poppler): 1 página A4 e as datas legíveis", () => {
    const info = spawnSync("pdfinfo", [path.join(comPdf, "calendario-forense-2027.pdf")], { encoding: "utf8" });
    if (info.error) return; // sem poppler neste ambiente: a verificação do leitor acima chega
    expect(info.stdout).toMatch(/Pages:\s+1\b/);
    expect(info.stdout).toMatch(/\(A4\)/);
    const info2 = spawnSync("pdfinfo", [path.join(comPdf, "calendario-fiscal-2027.pdf")], { encoding: "utf8" });
    expect(info2.stdout).toMatch(/Pages:\s+1\b/);
    expect(info2.stdout).toMatch(/\(A4\)/);
    const txt = spawnSync("pdftotext", ["-layout", path.join(comPdf, "calendario-forense-2027.pdf"), "-"], { encoding: "utf8" }).stdout;
    for (const d of ["22/12/2026", "03/01/2027", "21/03/2027", "29/03/2027", "16/07/2027", "31/08/2027", "25/12/2027"]) expect(txt, d).toContain(d);
  });
});

describe("calendário forense: as datas são as de prazos.json", () => {
  it("férias judiciais: início, fim e número de dias de cada período", () => {
    const ferias = prazosJson.prazos.filter((p) => p.id.startsWith("ferias-judiciais-") && p.data_inicio && p.data_fim && p.data_fim >= "2027-01-01" && p.data_inicio <= "2027-12-31");
    expect(ferias.length).toBe(4);
    for (const p of ferias) {
      const linha = tForense.find((t) => t.texto === `datalimite.pt/${p.id}/`);
      expect(linha, p.id).toBeTruthy();
      const mesmaLinha = tForense.filter((t) => Math.abs(t.y - linha!.y) < 0.01);
      const datas = mesmaLinha.map((t) => t.texto).filter((s) => /^\d{2}\/\d{2}\/\d{4}$/.test(s));
      expect(datas, p.id).toEqual([isoBr(p.data_inicio!), isoBr(p.data_fim!)]);
      const dias = Math.round((Date.parse(p.data_fim! + "T12:00:00Z") - Date.parse(p.data_inicio! + "T12:00:00Z")) / 86400000) + 1;
      expect(mesmaLinha.map((t) => t.texto), p.id).toContain(String(dias));
    }
  });

  it("feriados nacionais: exatamente as 13 datas de feriados-nacionais-2027", () => {
    const fer = prazosJson.prazos.find((p) => p.id === "feriados-nacionais-2027")!;
    const esperadas = datasDe(fer).filter((d) => d.startsWith("2027"));
    expect(esperadas).toHaveLength(13);
    const topFerias = tForense.find((t) => t.texto === "Feriados nacionais 2027")!.y;
    const topCal = tForense.find((t) => t.texto === "Calendário de 2027")!.y;
    const noPdf = tForense.filter((t) => /^\d{2}\/\d{2}\/\d{4}$/.test(t.texto) && t.y < topFerias && t.y > topCal).map((t) => t.texto);
    expect(noPdf).toEqual(esperadas.map(isoBr));
  });

  it("todas as datas escritas no PDF vêm de prazos.json (nenhuma a mais)", () => {
    const permitidas = new Set<string>();
    for (const p of prazosJson.prazos.filter((p) => p.id.startsWith("ferias-judiciais-") || p.id === "feriados-nacionais-2027")) for (const d of [p.data_inicio, p.data_fim, ...datasDe(p)]) if (d) permitidas.add(isoBr(d));
    const rodape = `Datas verificadas a ${isoBr(prazosJson.atualizado)}`;
    for (const t of tForense) {
      if (t.texto.includes(rodape)) continue;
      for (const d of t.texto.match(/\d{2}\/\d{2}\/\d{4}/g) || []) expect(permitidas.has(d), `${d} em «${t.texto}»`).toBe(true);
    }
  });

  it("ligações: cada prazo aponta para o url de prazos.json; a regra de contagem cita os artigos", () => {
    const links = ligacoes(forense);
    for (const p of prazosJson.prazos.filter((p) => p.id.startsWith("ferias-judiciais-") && (p.data_fim || "") >= "2027-01-01" && (p.data_inicio || "") <= "2027-12-31")) expect(links).toContain(p.url);
    expect(links).toContain("https://creativecommons.org/licenses/by/4.0/deed.pt");
    const t = tForense.map((x) => x.texto).join(" ");
    expect(t).toMatch(/art\. 138\.º, n\.º 1/);
    expect(t).toMatch(/LOSJ, art\. 28\.º/);
    expect(t).toMatch(/seis meses ou mais/);
  });
});

describe("calendário fiscal: as datas são as de prazos.json", () => {
  // Helvetica-Bold (milésimos de em): letras dos meses, dígitos e «·». As células e os cabeçalhos são centrados.
  const AFM_BOLD: Record<string, number> = { J: 556, A: 722, N: 722, F: 611, E: 667, V: 667, M: 833, R: 722, B: 722, I: 278, U: 722, L: 611, G: 778, S: 667, T: 611, O: 778, D: 722, "·": 278 };
  const larguraBold = (t: Texto) => ([...t.texto].reduce((a, c) => a + (AFM_BOLD[c] ?? 556), 0) * t.size) / 1000;
  const centro = (t: Texto) => t.x + larguraBold(t) / 2;

  /** id do prazo -> (índice do mês -> texto da célula), lido só das posições no PDF. */
  function tabela() {
    const cab = tFiscal.filter((t) => /^(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)$/.test(t.texto)).sort((a, b) => a.x - b.x);
    expect(cab.map((m) => m.texto)).toEqual(["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"]);
    const centros = cab.map(centro);
    const passo = (centros[11] - centros[0]) / 11;
    const linhas = new Map<string, Map<number, string>>();
    for (const u of tFiscal.filter((t) => /^datalimite\.pt\/[a-z0-9-]+\/$/.test(t.texto) && t.size < 6.5)) {
      const id = u.texto.slice("datalimite.pt/".length, -1);
      const celulas = new Map<number, string>();
      // células: negrito, só dígitos e «·», com a linha de base logo acima do url (menos de 10 pt)
      for (const t of tFiscal.filter((t) => t.fonte === "F2" && /^[\d·]+$/.test(t.texto) && t.y > u.y && t.y - u.y < 10)) {
        const m = Math.round((centro(t) - centros[0]) / passo);
        expect(m, `${id}: «${t.texto}» fora das colunas`).toBeGreaterThanOrEqual(0);
        expect(m).toBeLessThanOrEqual(11);
        expect(Math.abs(centro(t) - (centros[0] + passo * m)), `${id}: célula descentrada`).toBeLessThan(1);
        celulas.set(m, t.texto);
      }
      linhas.set(id, celulas);
    }
    return linhas;
  }

  it("cada linha do PDF tem exatamente as datas de 2027 desse prazo em prazos.json", () => {
    const linhas = tabela();
    expect(linhas.size).toBeGreaterThanOrEqual(35);
    for (const [id, celulas] of linhas) {
      const p = prazosJson.prazos.find((x) => x.id === id);
      expect(p, `${id} não existe em prazos.json`).toBeTruthy();
      const lidas: string[] = [];
      for (const [m, txt] of celulas) for (const dia of txt.split("·")) lidas.push(`2027-${String(m + 1).padStart(2, "0")}-${dia.padStart(2, "0")}`);
      const esperadas = datasDe(p!).filter((d) => d.startsWith("2027"));
      expect(lidas.sort(), id).toEqual(esperadas);
      if (p!.ocorrencias) expect(esperadas, id).toEqual(p!.ocorrencias.filter((d) => d.startsWith("2027")));
    }
  });

  it("nenhum prazo de empresas ou independentes das entidades fiscais fica de fora", () => {
    const linhas = tabela();
    const entidade = /^Autoridade Tributária|Segurança Social|ACT\b|GEP|Fundo de Compensação do Trabalho|Beneficiário Efetivo|Sociedades Comerciais/;
    const devidos = prazosJson.prazos.filter((p) => !p.estado && (p.sectores || []).some((s) => s === "empresas" || s === "independentes") && datasDe(p).some((d) => d.startsWith("2027")) && entidade.test(p.entidade || ""));
    expect(devidos.length).toBeGreaterThanOrEqual(35);
    for (const p of devidos) expect(linhas.has(p.id), `${p.id} falta no calendário fiscal`).toBe(true);
    expect([...linhas.keys()].sort()).toEqual(devidos.map((p) => p.id).sort());
  });

  it("o url impresso e a ligação de cada linha são os de prazos.json", () => {
    const links = ligacoes(fiscal);
    for (const id of tabela().keys()) {
      const p = prazosJson.prazos.find((x) => x.id === id)!;
      expect(p.url).toBe(`${BASE}/${id}/`);
      expect(links, id).toContain(p.url);
    }
  });

  it("casos que não podem falhar: IVA mensal, trimestral, IRS, Modelo 22, IES", () => {
    const linhas = tabela();
    expect([...linhas.get("iva-pagamento-mensal-2027")!.entries()].map(([m, t]) => `${m + 1}:${t}`).slice(0, 3)).toEqual(["1:25", "2:25", "3:25"]);
    expect(linhas.get("iva-trimestral-1t-2027")!.get(4)).toBe("20·25");
    expect(linhas.get("irs-entrega-2027")!.get(5)).toBe("30");
    expect(linhas.get("irc-modelo-22-2027")!.get(4)).toBe("31");
    expect(linhas.get("ies-2027")!.get(6)).toBe("15");
  });
});

describe("página /calendarios-pdf/ (pré-visualização) e produção intacta", () => {
  it("a página é noindex, liga aos dois PDF com descarga direta, sem formulário, e fica fora do sitemap", () => {
    const html = fs.readFileSync(path.join(comPdf, "calendarios-pdf", "index.html"), "utf8");
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toMatch(/content="index,follow/);
    expect(html).toContain('href="/calendario-forense-2027.pdf" download');
    expect(html).toContain('href="/calendario-fiscal-2027.pdf" download');
    expect(html).not.toMatch(/<form|<input|type="email"/);
    expect(html).toContain("CC BY 4.0");
    expect(html).toContain(`Datas verificadas a`);
    for (const f of ["sitemap.xml", "llms.txt", "llms-full.txt", "robots.txt", "calendario.ics"]) expect(fs.readFileSync(path.join(comPdf, f), "utf8"), f).not.toMatch(/calendarios-pdf|calendario-(forense|fiscal)-2027/);
    expect(fs.readFileSync(path.join(comPdf, "_headers"), "utf8")).toMatch(/\/calendario-\*-2027\.pdf\n {2}Content-Type: application\/pdf\n {2}Cache-Control: public, max-age=3600\n {2}X-Robots-Tag: noindex/);
  });

  it("sem CALENDARIOS_PDF=1 não há PDF, nem página, nem cabeçalhos novos (produção igual)", () => {
    for (const f of ["calendario-forense-2027.pdf", "calendario-fiscal-2027.pdf", "calendarios-pdf"]) expect(fs.existsSync(path.join(semPdf, f)), f).toBe(false);
    expect(fs.readFileSync(path.join(semPdf, "_headers"), "utf8")).not.toMatch(/\.pdf|X-Robots-Tag/);
    // os ficheiros comuns são byte a byte iguais nas duas builds, exceto os que a variável acrescenta
    const ficheiros = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? ficheiros(path.join(dir, e.name)).map((f) => path.join(e.name, f)) : [e.name]));
    const a = ficheiros(semPdf).sort();
    const b = ficheiros(comPdf).filter((f) => !/\.pdf$|^calendarios-pdf/.test(f)).sort();
    expect(a).toEqual(b);
    for (const f of a) if (f !== "_headers") expect(fs.readFileSync(path.join(semPdf, f)).equals(fs.readFileSync(path.join(comPdf, f))), f).toBe(true);
    // a página de produção não ganha noindex por causa disto
    expect(fs.readFileSync(path.join(semPdf, "index.html"), "utf8")).toMatch(/content="index,follow/);
  });

  it("a mesma entrada dá sempre os mesmos bytes (PDF reprodutível)", () => {
    const outra = build({ CALENDARIOS_PDF: "1" });
    for (const f of ["calendario-forense-2027.pdf", "calendario-fiscal-2027.pdf"]) expect(fs.readFileSync(path.join(outra, f)).equals(fs.readFileSync(path.join(comPdf, f))), f).toBe(true);
  });
});

afterAll(() => { for (const d of tmp) fs.rmSync(d, { recursive: true, force: true }); });
