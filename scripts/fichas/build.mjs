// Gera os PDF das fichas em public/fichas/ a partir de src/lib/fichas.json.
// Uso: node scripts/fichas/build.mjs [--html-only]
// Requer o Google Chrome (CHROME_BIN para outro caminho). O Chrome gera PDF com
// etiquetas de acessibilidade, texto real, idioma (pt-PT) e título do documento.
// Fonte: Inter (SIL OFL 1.1), em scripts/fichas/fonts/.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const fichas = JSON.parse(readFileSync(join(root, "src/lib/fichas.json"), "utf8"));
const fontDir = pathToFileURL(join(root, "scripts/fichas/fonts")).href;
const chrome = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SITE = "https://mindwink.cognixhub.com";

export const notice = {
  heading: "Aviso e ajuda",
  paragraphs: [
    "Esta ficha ajuda-te a organizar o que queres dizer. Não serve para diagnosticar nem para decidir tratamentos e não substitui aconselhamento profissional. O que escreves aqui é teu: partilha só o que quiseres.",
    "Se precisas de falar com alguém, liga para o SNS 24 (808 24 24 24) e escolhe a opção 4, aconselhamento psicológico, disponível 24 horas por dia. Numa situação grave ou de risco de vida, liga 112 (INEM).",
  ],
};

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const css = o => `
@font-face{font-family:"Inter";font-weight:400;src:url("${fontDir}/inter-latin-400-normal.woff2") format("woff2")}
@font-face{font-family:"Inter";font-weight:600;src:url("${fontDir}/inter-latin-600-normal.woff2") format("woff2")}
@font-face{font-family:"Inter";font-weight:700;src:url("${fontDir}/inter-latin-700-normal.woff2") format("woff2")}
@page{size:A4 ${o};margin:0}
*{box-sizing:border-box}
html{font-family:"Inter",sans-serif;color:#1c1b19;font-size:10pt;line-height:1.45}
body{margin:0}
.page{width:${o === "landscape" ? "297mm" : "210mm"};height:${o === "landscape" ? "210mm" : "297mm"};padding:12mm 14mm 10mm;display:flex;flex-direction:column;break-after:page;overflow:hidden}
.page:last-child{break-after:auto}
.page>footer{margin-top:auto;padding-top:3mm;border-top:0.3mm solid #5a554e;font-size:8pt;color:#3d3a35;display:flex;justify-content:space-between;gap:6mm}
h1{font-size:20pt;line-height:1.2;margin:0 0 1mm;font-weight:700}
.sub{font-size:11pt;margin:0 0 4mm;color:#3d3a35}
h2{font-size:12.5pt;margin:5mm 0 1.5mm;font-weight:700}
p{margin:0 0 2mm}
ul{margin:0 0 3mm;padding-left:5mm}
li{margin:0 0 1mm}
table{width:100%;border-collapse:collapse;table-layout:fixed;margin:2mm 0 3mm}
caption{text-align:left;font-weight:600;margin-bottom:1.5mm}
th,td{border:0.35mm solid #3d3a35;padding:1.2mm 1.8mm;vertical-align:top;font-size:8.6pt;text-align:left;overflow-wrap:anywhere}
thead th{background:#e8e4dc;font-weight:600}
tbody th{background:#f3f0ea;font-weight:600}
td.ex{font-style:italic;color:#3d3a35}
.ex-box{border-left:1mm solid #4a6a58;background:#f3f0ea;padding:2mm 3mm;margin:0 0 3mm}
.ex-box b{display:block;font-size:8.5pt}
.field{margin:0 0 3mm}
.field .lab{font-weight:600;margin:0 0 1mm}
.rule{height:8.5mm;border-bottom:0.3mm solid #3d3a35}
.box{display:inline-block;width:3.6mm;height:3.6mm;border:0.4mm solid #1c1b19;margin-right:2mm;vertical-align:-0.6mm}
.check{margin:0 0 2.5mm}
.notice{border:0.3mm solid #3d3a35;padding:2.5mm 3.5mm;margin-top:4mm;font-size:8.6pt}
.notice h2{font-size:10pt;margin:0 0 1mm}
.src{font-size:8.3pt}
.src ul{margin:0;padding-left:4mm}
a{color:#1c1b19}
`;

function table(b, f) {
  const cols = b.columns;
  const rh = b.rowHeight ? `style="height:${b.rowHeight}mm"` : "";
  let head;
  let widths = "";
  if (b.columnWidths) {
    const first = 100 - b.columnWidths.reduce((a, c) => a + c, 0);
    widths = `<colgroup><col style="width:${first}%">${b.columnWidths.map(w => `<col style="width:${w}%">`).join("")}</colgroup>`;
  } else if (b.noRowHeader) {
    widths = `<colgroup>${cols.map(() => `<col style="width:${100 / cols.length}%">`).join("")}</colgroup>`;
  } else {
    widths = `<colgroup><col style="width:27%">${cols.map(() => `<col style="width:${73 / cols.length}%">`).join("")}</colgroup>`;
  }
  head = `<thead><tr>${b.noRowHeader ? "" : `<th scope="col">${esc(b.corner || "Registo")}</th>`}${cols.map(c => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>`;
  let body = "";
  if (b.rows) {
    // Linhas = perguntas; colunas = dias (diário do sono).
    body = b.rows.map(r => `<tr ${rh}><th scope="row">${esc(r)}</th>${cols.map(() => "<td></td>").join("")}</tr>`).join("");
  } else if (b.rowGroups) {
    body = b.rowGroups.map(g => g.rows.map(r => `<tr ${rh}><th scope="row">${esc(g.label)}, ${esc(r)}</th>${cols.map(() => "<td></td>").join("")}</tr>`).join("")).join("");
  } else {
    if (b.exampleRow) body += `<tr ${rh}>${b.exampleRow.map(c => `<td class="ex">${esc(c)}</td>`).join("")}</tr>`;
    for (let i = 0; i < b.blankRows; i++) body += `<tr ${rh}>${cols.map(() => "<td></td>").join("")}</tr>`;
  }
  return `<table><caption>${esc(b.caption)}</caption>${widths}${head}<tbody>${body}</tbody></table>`;
}

function block(b, f) {
  switch (b.type) {
    case "table": return table(b, f);
    case "section": return `<section><h2>${esc(b.heading)}</h2>${b.paragraphs.map(p => `<p>${esc(p)}</p>`).join("")}</section>`;
    case "example": return `<div class="ex-box"><b>${esc(b.label)}</b>${esc(b.text)}</div>`;
    case "lines": return `<div class="field"><p class="lab">${esc(b.label)}</p>${'<div class="rule"></div>'.repeat(b.count)}</div>`;
    case "checklist": return `<section><h2>${esc(b.label)}</h2>${b.items.map(i => `<p class="check"><span class="box"></span>${esc(i)}</p>`).join("")}${Array.from({ length: b.extra || 0 }, () => `<p class="check"><span class="box"></span><span style="display:inline-block;width:80%;border-bottom:0.3mm solid #3d3a35">&nbsp;</span></p>`).join("")}</section>`;
    default: throw new Error("bloco desconhecido: " + b.type);
  }
}

export function html(f) {
  const total = f.pages.length;
  const url = `${SITE}/guias/${f.guide}`;
  const pages = f.pages.map((p, i) => {
    const first = i === 0;
    const last = i === total - 1;
    const intro = first
      ? `<header><h1>${esc(f.title)}</h1><p class="sub">${esc(f.subtitle)}</p><h2 style="margin-top:0">Como usar</h2><ul>${f.howTo.map(h => `<li>${esc(h)}</li>`).join("")}</ul></header>`
      : `<header><p class="sub"><strong>${esc(f.title)}</strong>, continuação</p></header>`;
    const tail = last
      ? `<section class="src"><h2>Fontes</h2><ul>${f.sources.map(s => `<li><a href="${esc(s.href)}">${esc(s.label)}</a></li>`).join("")}</ul></section><section class="notice"><h2>${esc(notice.heading)}</h2>${notice.paragraphs.map(t => `<p>${esc(t)}</p>`).join("")}</section>`
      : "";
    return `<section class="page">${intro}<main>${p.blocks.map(b => block(b, f)).join("")}</main>${tail}<footer><span>Ficha do Mindwink · <a href="${url}">${url.replace("https://", "")}</a></span><span>Página ${i + 1} de ${total}</span></footer></section>`;
  }).join("\n");
  return `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><title>${esc(f.title)} · Mindwink</title><meta name="author" content="Mindwink"><style>${css(f.orientation)}</style></head><body>${pages}</body></html>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(root, "public/fichas");
  mkdirSync(out, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), "fichas-"));
  try {
    for (const f of fichas) {
      const page = join(tmp, f.slug + ".html");
      writeFileSync(page, html(f));
      rmSync(join(out, f.file), { force: true });
      for (let n = 1; n <= 3 && !existsSync(join(out, f.file)); n++) {
        try { execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${join(tmp, "profile" + n)}`, `--print-to-pdf=${join(out, f.file)}`, pathToFileURL(page).href], { stdio: "ignore", timeout: 60000 }); }
        catch { /* o Chrome por vezes sai com código 2 e repete-se */ }
      }
      if (!existsSync(join(out, f.file))) throw new Error("PDF não gerado: " + f.file);
      console.log("ok", f.file);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
