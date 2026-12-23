// Gera public/colegas/ficha-entre-sessoes.html e .pdf (A4, 1 página, pt-PT) a partir de content.mjs.
// Uso: node scripts/colegas/build.mjs   (requer Google Chrome; CHROME_BIN para outro caminho)
// Fonte: Inter (SIL OFL 1.1), em scripts/fichas/fonts/. O QR (scripts/colegas/qr.svg) codifica SHEET_URL.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sheet, SHEET_URL, PRIVACY_URL, VERSION } from "./content.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const fonts = join(root, "scripts/fichas/fonts");
const chrome = process.env.CHROME_BIN || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const face = w => `@font-face{font-family:"Inter";font-weight:${w};src:url("data:font/woff2;base64,${readFileSync(join(fonts, `inter-latin-${w}-normal.woff2`)).toString("base64")}") format("woff2")}`;
const qr = readFileSync(join(root, "scripts/colegas/qr.svg"), "utf8").replace("<svg ", `<svg role="img" aria-label="${esc(sheet.qrAlt)}" `);

const css = `${face(400)}${face(600)}${face(700)}
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}
html{font-family:"Inter",system-ui,sans-serif;color:#1c1b19;font-size:9.6pt;line-height:1.4;background:#fff}
body{margin:0}
.page{width:210mm;min-height:297mm;height:297mm;padding:11mm 14mm 8mm;display:flex;flex-direction:column;overflow:hidden;margin:0 auto}
header{border-bottom:0.5mm solid #4a6a58;padding-bottom:2.5mm;margin-bottom:3mm}
.kicker{font-size:7.6pt;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#3b5a48;margin:0 0 1mm}
h1{font-size:17pt;line-height:1.18;margin:0 0 1mm;font-weight:700}
.sub{font-size:10.4pt;margin:0;color:#3d3a35}
h2{font-size:11.4pt;margin:3.2mm 0 1mm;font-weight:700}
p{margin:0 0 1.6mm}
ul{margin:0 0 1mm;padding-left:4.2mm}
li{margin:0 0 .9mm}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5mm;margin:0 0 1mm;padding:0;list-style:none}
.steps li{border:0.3mm solid #5a554e;padding:1.8mm 2.4mm;margin:0;background:#f3f0ea}
.steps b{display:block;font-size:9.8pt}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.rgpd{border-left:1mm solid #4a6a58;background:#f3f0ea;padding:2mm 3mm;margin-top:3mm}
.rgpd h2{margin-top:0}
.crisis{border:0.3mm solid #3d3a35;padding:1.8mm 3mm;margin-top:3mm}
footer{margin-top:auto;padding-top:2.5mm;border-top:0.3mm solid #5a554e;display:flex;gap:5mm;align-items:center}
footer .qr{width:22mm;height:22mm;flex:none}
footer .qr svg{width:22mm;height:22mm;display:block}
footer p{margin:0 0 .8mm}
footer .small{font-size:8.4pt;color:#3d3a35}
a{color:#1c1b19;font-weight:600}
@media screen{body{background:#e8e4dc}.page{background:#fff;margin:6mm auto;box-shadow:0 0 0 .3mm #c9c3b8}}
@media screen and (max-width:830px){.page{width:auto;height:auto;min-height:0;overflow:visible;padding:6mm 5mm}.cols,.steps{grid-template-columns:1fr}html{font-size:11pt}h1{font-size:17pt}}
@media print{body{background:#fff}.page{margin:0;box-shadow:none}}
`;

const html = `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(sheet.title)} · Mindwink</title>
<meta name="description" content="${esc(sheet.subtitle)}">
<style>${css}</style>
</head>
<body>
<main class="page">
<header>
<p class="kicker">Mindwink · ficha para colegas · versão de ${esc(VERSION)}</p>
<h1>${esc(sheet.title)}</h1>
<p class="sub">${esc(sheet.subtitle)}</p>
</header>
<section aria-labelledby="o-que-e">
<h2 id="o-que-e">O que é</h2>
${sheet.what.map(t => `<p>${esc(t)}</p>`).join("\n")}
</section>
<section aria-labelledby="como-usar">
<h2 id="como-usar">${esc(sheet.stepsTitle)}</h2>
<ol class="steps">
${sheet.steps.map(([a, b], i) => `<li><b>${i + 1}. ${esc(a)}</b>${esc(b)}</li>`).join("\n")}
</ol>
</section>
<div class="cols">
<section aria-labelledby="nao-e">
<h2 id="nao-e">${esc(sheet.isNotTitle)}</h2>
<ul>${sheet.isNot.map(t => `<li>${esc(t)}</li>`).join("\n")}</ul>
</section>
<section aria-labelledby="quem-ve">
<h2 id="quem-ve">${esc(sheet.whoSeesTitle)}</h2>
<ul>${sheet.whoSees.map(t => `<li>${esc(t)}</li>`).join("\n")}</ul>
</section>
</div>
<section class="rgpd" aria-labelledby="rgpd">
<h2 id="rgpd">${esc(sheet.rgpdTitle)}</h2>
${sheet.rgpd.map(t => `<p>${esc(t)}</p>`).join("\n")}
<p>Política completa: <a href="${PRIVACY_URL}">mindwink.cognixhub.com/privacy</a></p>
</section>
<p class="crisis">${esc(sheet.crisis)}</p>
<footer>
<div class="qr">${qr}</div>
<div>
<p><b>${esc(sheet.ctaTitle)}:</b> <a href="${SHEET_URL}">${esc(sheet.ctaText)}</a></p>
<p class="small">${esc(sheet.ctaNote)}</p>
</div>
</footer>
</main>
</body>
</html>
`;

const out = join(root, "public/colegas");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "ficha-entre-sessoes.html"), html);
const tmp = mkdtempSync(join(tmpdir(), "colegas-"));
try {
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${join(tmp, "profile")}`, `--print-to-pdf=${join(out, "ficha-entre-sessoes.pdf")}`, pathToFileURL(join(out, "ficha-entre-sessoes.html")).href], { stdio: "ignore", timeout: 60000 });
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log("ok", join(out, "ficha-entre-sessoes.pdf"));
