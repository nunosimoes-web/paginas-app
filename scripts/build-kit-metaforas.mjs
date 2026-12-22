// Gera public/kit/30-metaforas-terapeuticas-mindwink.pdf (A4, PT-PT) a partir de
// data/kit-metaforas.json + data/content_365.json, com o Chrome em modo headless.
// Uso: node scripts/build-kit-metaforas.mjs   (CHROME=/caminho/chrome para outro binário)
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const kit = JSON.parse(readFileSync(join(root, "data/kit-metaforas.json"), "utf-8"));
const content = JSON.parse(readFileSync(join(root, "data/content_365.json"), "utf-8"));
const text = new Map(content.pieces.map((p) => [p.id, p.body["pt-PT"]]));

const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = join(root, "public/kit/30-metaforas-terapeuticas-mindwink.pdf");
const ACCOUNT_URL = "https://mindwink.cognixhub.com/register?perfil=terapeuta&utm_source=kit&utm_content=metaforas";
const PAGE_URL = "https://mindwink.cognixhub.com/terapeutas/metaforas";
const FOLLOW_UP = "Continue esta metáfora com o cliente ao longo da semana.";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

let n = 0;
const sections = kit.themeOrder.map((theme, ti) => {
  const cards = kit.items.filter((i) => i.theme === theme).map((i) => {
    n += 1;
    return `<article class="card">
  <p class="num">${n}</p>
  <blockquote>${esc(text.get(i.id))}</blockquote>
  <p class="q"><span>Pergunta para a sessão</span>${esc(i.question)}</p>
  <p class="week">${esc(FOLLOW_UP)}</p>
  <div class="notes" aria-hidden="true"></div>
</article>`;
  }).join("\n");
  return `<section class="theme"><h2><span>${ti + 1}</span> ${esc(kit.themes[theme])}</h2>\n${cards}</section>`;
}).join("\n");

const toc = kit.themeOrder.map((t, i) => `<li>${esc(kit.themes[t])}</li>`).join("");

const html = `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8">
<title>30 metáforas terapêuticas · Kit gratuito para terapeutas · Mindwink</title>
<meta name="author" content="Mindwink"><meta name="subject" content="Kit gratuito de 30 metáforas de bem-estar para usar entre sessões">
<style>
@page { size: A4; margin: 18mm 18mm 20mm;
  @bottom-left { content: "Mindwink · Bem-estar, não tratamento · Peças ainda não revistas clinicamente"; font: 8pt Charter, serif; color: #6d675d; }
  @bottom-right { content: counter(page); font: 8pt Charter, serif; color: #6d675d; } }
@page :first { @bottom-left { content: ""; } @bottom-right { content: ""; } }
* { box-sizing: border-box; }
body { font: 11.5pt/1.5 Charter, "Iowan Old Style", Georgia, serif; color: #2f2b26; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3 { font-weight: 600; margin: 0; }
.cover { page-break-after: always; padding-top: 22mm; }
.kicker { color: #515c43; letter-spacing: .04em; font-size: 11pt; margin: 0 0 6mm; }
h1 { font-size: 34pt; line-height: 1.1; margin-bottom: 5mm; }
.lead { font-size: 14pt; line-height: 1.45; color: #2f2b26; margin: 0 0 9mm; max-width: 150mm; }
.box { border: 1px solid #b9714f55; background: #b9714f0d; border-radius: 4mm; padding: 5mm 6mm; margin: 0 0 8mm; font-size: 10.5pt; }
.box h3 { font-size: 12pt; margin-bottom: 2mm; }
.box p { margin: 0 0 2mm; } .box p:last-child { margin: 0; }
.toc { columns: 2; column-gap: 10mm; padding-left: 6mm; margin: 3mm 0 0; font-size: 11pt; }
.toc li { margin: 0 0 1.5mm; break-inside: avoid; }
h2.sub { font-size: 15pt; margin: 8mm 0 2mm; }
.how { page-break-after: always; }
.how ol { padding-left: 6mm; } .how li { margin-bottom: 3mm; }
.theme > h2 { font-size: 17pt; color: #515c43; margin: 0 0 4mm; padding-bottom: 2mm; border-bottom: 1.5px solid #6c7a5b; break-after: avoid; }
.theme > h2 span { display: inline-block; width: 8mm; height: 8mm; line-height: 8mm; border-radius: 50%; background: #edefe6; text-align: center; font-size: 11pt; margin-right: 2mm; }
.theme { margin-bottom: 8mm; }
.card { break-inside: avoid; border: 1px solid #e7e0d3; border-radius: 4mm; padding: 4.5mm 6mm 3.5mm; margin: 0 0 5mm; position: relative; }
.num { position: absolute; right: 5mm; top: 3mm; font-size: 9pt; color: #6d675d; margin: 0; }
blockquote { margin: 0 0 3mm; font-size: 13pt; line-height: 1.45; }
.q { margin: 0 0 2mm; padding: 2mm 3mm; background: #edefe6; border-radius: 2mm; font-size: 11pt; }
.q span { display: block; font-size: 8.5pt; letter-spacing: .05em; text-transform: uppercase; color: #515c43; margin-bottom: .5mm; }
.week { margin: 0; font-size: 10pt; font-style: italic; color: #6d675d; }
.notes { height: 9mm; border-bottom: 1px dotted #b3ab9c; margin-top: 2mm; }
.end { break-before: page; }
.end a { color: #515c43; font-weight: 600; }
.btn { display: inline-block; padding: 3mm 6mm; border-radius: 99px; background: #515c43; color: #fff !important; text-decoration: none; margin: 2mm 0 1mm; }
.small { font-size: 9.5pt; color: #6d675d; }
</style></head><body>
<section class="cover">
  <p class="kicker">Mindwink · Kit gratuito para terapeutas</p>
  <h1>30 metáforas terapêuticas</h1>
  <p class="lead">Trinta imagens curtas, em português de Portugal, para levar uma conversa da sessão para a semana. Cada metáfora traz uma pergunta para a sessão e uma sugestão para a retomar com o cliente.</p>
  <div class="box">
    <h3>Peças ainda não revistas clinicamente</h3>
    <p>Estas peças são textos de bem-estar e ainda aguardam revisão por um profissional de saúde mental. Escolhe e adapta cada uma com o teu critério clínico.</p>
    <h3>Bem-estar, não tratamento</h3>
    <p>O Mindwink é uma ferramenta de bem-estar e apoio. Não é um dispositivo médico nem substitui acompanhamento psicológico ou psiquiátrico.</p>
  </div>
  <h2 class="sub">Nove temas</h2>
  <ol class="toc">${toc}</ol>
</section>
<section class="how">
  <h2 class="sub" style="margin-top:0">Como usar este kit</h2>
  <ol>
    <li><strong>Escolhe uma metáfora com o cliente.</strong> Lê-a em voz alta e pergunta o que a imagem lhe diz. Se preferir, deixa-o escolher entre duas ou três.</li>
    <li><strong>Usa a pergunta na sessão.</strong> Cada metáfora tem uma pergunta aberta. Adapta as palavras ao teu estilo e ao ritmo da pessoa.</li>
    <li><strong>Continua ao longo da semana.</strong> Combina com o cliente um momento em que se lembre da imagem. Na sessão seguinte, o cliente decide o que quer contar.</li>
  </ol>
  <p>Imprime as folhas que quiseres. Em cada cartão há uma linha para notas.</p>
  <div class="box" style="margin-top:8mm">
    <h3>Se a pessoa estiver em sofrimento agudo</h3>
    <p>Estas metáforas não são um recurso de urgência. Em perigo imediato, liga 112. Para aconselhamento psicológico, o SNS 24 atende em 808 24 24 24 (opção 4), todos os dias, a qualquer hora.</p>
  </div>
</section>
${sections}
<section class="end">
  <h2 class="sub" style="margin-top:0">Continua com o cliente entre sessões</h2>
  <p>No Mindwink, o cliente lê uma reflexão de um minuto por dia e escreve num diário privado. O que escreve, o humor e as leituras ficam privados; o convite só te liga a ele com o consentimento explícito do cliente, e o cliente pode desligar quando quiser.</p>
  <p>Criar conta e ligar-te a clientes é gratuito.</p>
  <p><a class="btn" href="${esc(ACCOUNT_URL)}">Criar conta de terapeuta</a></p>
  <p class="small">Em papel: ${esc(PAGE_URL.replace("https://", ""))}<br>Este kit pode ser descarregado, impresso e partilhado sem registo.</p>
  <div class="box" style="margin-top:10mm">
    <h3>Peças ainda não revistas clinicamente</h3>
    <p>Textos de bem-estar, ainda à espera de revisão por um profissional de saúde mental. Bem-estar, não tratamento.</p>
  </div>
</section>
</body></html>`;

const tmp = mkdtempSync(join(tmpdir(), "kit-metaforas-"));
try {
  writeFileSync(join(tmp, "kit.html"), html);
  mkdirSync(join(root, "public/kit"), { recursive: true });
  execFileSync(CHROME, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
    `--user-data-dir=${join(tmp, "profile")}`, "--no-pdf-header-footer",
    `--print-to-pdf=${OUT}`, `file://${join(tmp, "kit.html")}`,
  ], { stdio: "ignore", timeout: 90000 });
  console.log("wrote", OUT);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
