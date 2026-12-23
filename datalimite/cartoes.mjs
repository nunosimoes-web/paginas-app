// datalimite.pt — gerador dos cartões «Prazos desta semana» (1080×1350).
// Lê o prazos.json do build (dist/prazos.json), escolhe até 5 datas da semana (segunda a domingo,
// a mesma regra de ocorrências do email semanal), escreve HTML + JSON e rasteriza o PNG com o Chrome.
// Sem dependências npm. Nada é publicado: os ficheiros ficam numa pasta do repositório (não em dist/).
//
//   node cartoes.mjs --semanas 2027-01-04,2027-01-11 --out cartoes/2027-01 [--prazos dist/prazos.json] [--sem-png]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { occurrences } from "./lib/mail.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const LARGURA = 1080;
export const ALTURA = 1350;
export const MAX_DATAS = 5;
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
// Públicos transversais passam à frente das bolsas quando há mais de 5 prazos na semana.
const GERAL = new Set(["independentes", "empresas", "pais", "funcao-publica"]);

const dt = (iso) => new Date(iso + "T12:00:00Z");
export const somarDias = (iso, n) => new Date(dt(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
export const dataCurta = (iso) => { const x = dt(iso); return `${x.getUTCDate()} de ${MESES[x.getUTCMonth()]}`; };
export const dataLonga = (iso) => `${dataCurta(iso)} de ${dt(iso).getUTCFullYear()}`;
export const dataComSemana = (iso) => `${DIAS[dt(iso).getUTCDay()]}, ${dataCurta(iso)}`;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function intervalo(segunda) {
  const dom = somarDias(segunda, 6);
  const a = dt(segunda), b = dt(dom);
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()} a ${dataLonga(dom)}`;
  if (a.getUTCFullYear() === b.getUTCFullYear()) return `${dataCurta(segunda)} a ${dataLonga(dom)}`;
  return `${dataLonga(segunda)} a ${dataLonga(dom)}`;
}

// ---------- seleção ----------
// Ocorrências retiradas do cartão por falta de regra oficial verificada (ex.: passagem do dia 10 de um domingo para segunda-feira).
export function lerExcluidos(file = path.join(ROOT, "cartoes", "excluidos.json")) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
}
// Rótulo da data: só quando o prazo descreve essa data e indica o âmbito (opt-in nos dados), o cartão mostra a descrição
// da data em vez do título geral do prazo. Ex.: 4 de janeiro de 2027 = «Início do 2.º período letivo», não «Fim do 1.º período…».
export function rotuloDaData(p, data) {
  const d = (Array.isArray(p.datas) ? p.datas : []).find((x) => x && typeof x === "object" && x.data === data && x.descricao && x.ambito);
  return d ? `${d.descricao} · ${d.ambito}` : p.titulo;
}
export function selecionar(prazos, segunda, excluidos = lerExcluidos()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(segunda) || dt(segunda).getUTCDay() !== 1) throw new Error(`A semana tem de começar a uma segunda-feira (AAAA-MM-DD): ${segunda}`);
  const fora = new Set(excluidos.map((e) => `${e.id} ${e.data}`));
  const todas = occurrences(prazos, [], segunda, somarDias(segunda, 6)).filter(({ p, data }) => !fora.has(`${p.id} ${data}`));
  const tier = (p) => ((p.sectores || []).some((s) => GERAL.has(s)) ? 0 : 1);
  todas.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1
    : tier(a.p) - tier(b.p) || (b.p.sectores || []).length - (a.p.sectores || []).length || a.p.titulo.localeCompare(b.p.titulo, "pt")));
  const itens = todas.slice(0, MAX_DATAS).map(({ p, data }) => {
    const fontes = Array.isArray(p.fontes) && p.fontes.length ? p.fontes : null;
    const [cit_nome, cit_url, cit_texto] = fontes ? fontes[0] : [p.fonte_nome, p.fonte_url, p.citacao];
    return { id: p.id, titulo: rotuloDaData(p, data), titulo_prazo: p.titulo, data, fonte: p.entidade || p.fonte_nome, verificado: p.verificado || null,
      fonte_url: p.fonte_url || null, citacao: { fonte: cit_nome || null, url: cit_url || null, texto: cit_texto || null } };
  });
  const retirados = excluidos.filter((e) => e.data >= segunda && e.data <= somarDias(segunda, 6) && (prazos.find((p) => p.id === e.id)?.ocorrencias || []).includes(e.data)).map((e) => ({ id: e.id, data: e.data, motivo: e.motivo }));
  return { semana: segunda, total: todas.length, itens, extra: Math.max(0, todas.length - itens.length), excluidos: retirados };
}

// ---------- medição de texto (estimativa conservadora: nunca subestima a largura) ----------
export function larguraEstimada(texto, px) {
  let w = 0;
  for (const c of String(texto)) {
    if (c === " ") w += 0.3;
    else if ("MWmw".includes(c)) w += 0.92;
    else if (/[A-ZÀ-ÖØ-Þ0-9]/.test(c)) w += 0.72;
    else if ("iljtfr.,;:'’·|!()ı".includes(c)) w += 0.4;
    else w += 0.62;
  }
  return w * px;
}
export function quebrar(texto, px, larguraMax) {
  const linhas = [];
  let atual = "";
  for (const palavra of String(texto).split(/\s+/).filter(Boolean)) {
    const tent = atual ? `${atual} ${palavra}` : palavra;
    if (larguraEstimada(tent, px) <= larguraMax || !atual) { atual = tent; } else { linhas.push(atual); atual = palavra; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}
const LARG_TEXTO = LARGURA - 2 * 72;
const TAMANHOS_TITULO = [36, 34, 32, 30, 28, 26];
const ALTURA_LISTA = 850;
const alturaItem = (linhas, px) => 2 + 16 + 12 + 34 + 6 + linhas * Math.round(px * 1.2) + 6 + 30;
// Um só tamanho por cartão: o maior em que todos os títulos cabem em 2 linhas e a lista cabe na altura disponível.
export function tamanhoTitulos(titulos) {
  for (const px of TAMANHOS_TITULO) {
    const n = titulos.map((t) => quebrar(t, px, LARG_TEXTO));
    if (n.some((l) => l.length > 2 || l.some((x) => larguraEstimada(x, px) > LARG_TEXTO))) continue;
    if (n.reduce((a, l) => a + alturaItem(l.length, px), 0) <= ALTURA_LISTA) return px;
  }
  throw new Error(`Os títulos não cabem no cartão: ${titulos.join(" | ")}`);
}

// ---------- HTML ----------
export function dataVerificacao(sel, atualizado) {
  const datas = sel.itens.map((i) => i.verificado).filter(Boolean).sort();
  return datas[0] || atualizado; // a mais antiga entre as mostradas: não afirma mais do que foi verificado
}

export function htmlCartao(sel, { atualizado, fontesRel }) {
  const verif = dataVerificacao(sel, atualizado);
  const px = sel.itens.length ? tamanhoTitulos(sel.itens.map((i) => i.titulo)) : 30;
  const linha = Math.round(px * 1.2);
  const itens = sel.itens.map((i) => {
    const fonte = `Fonte: ${i.fonte}`;
    if (larguraEstimada(fonte, 24) > LARG_TEXTO) throw new Error(`A linha de fonte não cabe: ${fonte}`);
    return `<li class="item" data-id="${esc(i.id)}">
<time datetime="${i.data}" data-fit="data ${esc(i.id)}">${esc(dataComSemana(i.data))}</time>
<p class="t" data-fit="titulo ${esc(i.id)}" style="font-size:${px}px;line-height:${linha}px;max-height:${linha * 2}px">${esc(i.titulo)}</p>
<p class="f" data-fit="fonte ${esc(i.id)}">${esc(fonte)}</p>
</li>`;
  }).join("\n");
  const vazio = sel.itens.length ? "" : `<li class="vazio">Não há prazos registados para esta semana.</li>`;
  const extra = sel.extra ? `<p class="extra" data-fit="extra">+ ${sel.extra} ${sel.extra === 1 ? "prazo" : "prazos"} nesta semana, em datalimite.pt/proximos</p>` : `<p class="extra"></p>`;
  return `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><title>Prazos desta semana · ${esc(intervalo(sel.semana))}</title>
<style>
@font-face{font-family:"Public Sans";src:url("${fontesRel}/public-sans-latin.woff2") format("woff2");font-weight:100 900}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${LARGURA}px;height:${ALTURA}px;background:#FBFAF7}
.card{position:relative;width:${LARGURA}px;height:${ALTURA}px;overflow:hidden;background:#FBFAF7;color:#14161A;font-family:"Public Sans",Arial,sans-serif;padding:64px 72px 0}
.marca{display:flex;align-items:center;gap:14px;font-size:34px;font-weight:800;letter-spacing:-.01em}
.marca i{width:18px;height:18px;border-radius:50%;background:#C8102E;display:block}
.kicker{margin-top:28px;font-size:28px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#C8102E}
h1{margin-top:10px;font-size:62px;line-height:76px;font-weight:800;letter-spacing:-.02em;height:80px;white-space:nowrap}
ul{list-style:none;position:absolute;left:72px;right:72px;top:300px;height:850px;overflow:hidden}
.item{border-top:2px solid #E6E3DC;padding:16px 0 12px}
time{display:block;font-size:28px;line-height:34px;font-weight:800;color:#C8102E;white-space:nowrap}
time::first-letter{text-transform:uppercase}
.t{margin-top:6px;font-weight:700;overflow:hidden}
.f{margin-top:6px;font-size:24px;line-height:30px;color:#5B6170;white-space:nowrap;overflow:hidden}
.vazio{font-size:34px;color:#5B6170;padding-top:24px}
.extra{position:absolute;left:72px;right:72px;top:1158px;height:34px;font-size:27px;line-height:34px;font-weight:700;color:#5B6170;white-space:nowrap}
footer{position:absolute;left:0;right:0;bottom:0;height:150px;border-top:2px solid #E6E3DC;padding:28px 72px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:24px}
.verif{width:640px;font-size:24px;line-height:32px;color:#5B6170}
.site{font-size:44px;line-height:50px;font-weight:800;color:#14161A;white-space:nowrap}
</style></head><body>
<div class="card" id="cartao" data-semana="${sel.semana}">
<div class="marca"><i></i>datalimite.pt</div>
<p class="kicker">Prazos desta semana</p>
<h1 data-fit="intervalo">${esc(intervalo(sel.semana))}</h1>
<ul data-fit="lista">
${itens}${vazio}
</ul>
${extra}
<footer>
<p class="verif" data-fit="verificacao">Verificado a <span data-verificado="${verif}">${esc(dataLonga(verif))}</span>. Confirme sempre na fonte oficial.</p>
<p class="site">datalimite.pt</p>
</footer>
</div>
<script>
document.fonts.ready.then(function(){
  var bad=[];
  document.querySelectorAll("[data-fit]").forEach(function(e){
    if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)bad.push(e.getAttribute("data-fit"));
  });
  var c=document.getElementById("cartao");
  if(c.scrollWidth>c.clientWidth||c.scrollHeight>c.clientHeight)bad.push("cartao");
  var ul=document.querySelector("ul"),last=ul.lastElementChild,ex=document.querySelector(".extra");
  if(last&&last.getBoundingClientRect().bottom>ex.getBoundingClientRect().top+1)bad.push("lista-sobre-extra");
  document.documentElement.setAttribute("data-fit",bad.length?"overflow:"+bad.join("|"):"ok");
});
</script>
</body></html>
`;
}

// ---------- Chrome ----------
export function procurarChrome() {
  const candidatos = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean);
  return candidatos.find((c) => fs.existsSync(c)) || null;
}
function chrome(args) {
  const bin = procurarChrome();
  if (!bin) throw new Error("Chrome não encontrado (defina CHROME_BIN).");
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "dl-cartoes-chrome-"));
  try {
    return spawnSync(bin, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--force-device-scale-factor=1", "--no-first-run", "--disable-extensions", `--user-data-dir=${perfil}`, ...args], { encoding: "utf8", timeout: 90000, maxBuffer: 64 * 1024 * 1024 });
  } finally { fs.rmSync(perfil, { recursive: true, force: true }); }
}
// Devolve "ok" ou "overflow:…" medido no navegador com a fonte real.
export function medirNoChrome(htmlPath) {
  const r = chrome(["--virtual-time-budget=4000", "--dump-dom", "file://" + htmlPath]);
  const m = /<html[^>]*\sdata-fit="([^"]*)"/.exec(r.stdout || "");
  return m ? m[1] : "sem-medicao";
}
export function rasterizar(htmlPath, pngPath) {
  chrome(["--virtual-time-budget=4000", `--window-size=${LARGURA},${ALTURA}`, `--screenshot=${pngPath}`, "file://" + htmlPath]);
  if (!fs.existsSync(pngPath)) throw new Error("O Chrome não gerou o PNG: " + pngPath);
  const b = fs.readFileSync(pngPath);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  if (w !== LARGURA || h !== ALTURA) throw new Error(`PNG com ${w}×${h}, esperado ${LARGURA}×${ALTURA}`);
}

// ---------- gerar ----------
export function gerar({ prazosPath, semanas, out, png = true }) {
  const doc = JSON.parse(fs.readFileSync(prazosPath, "utf8"));
  const outAbs = path.resolve(out);
  fs.mkdirSync(outAbs, { recursive: true });
  const fontesRel = path.relative(outAbs, path.join(ROOT, "static", "fonts")).split(path.sep).join("/");
  const feitos = [];
  for (const semana of semanas) {
    const sel = selecionar(doc.prazos, semana);
    const html = htmlCartao(sel, { atualizado: doc.atualizado, fontesRel });
    const base = path.join(outAbs, semana);
    fs.writeFileSync(base + ".html", html);
    fs.writeFileSync(base + ".json", JSON.stringify({ semana, intervalo: intervalo(semana), prazos_atualizado: doc.atualizado, verificado: dataVerificacao(sel, doc.atualizado), total_na_semana: sel.total, extra: sel.extra, excluidos: sel.excluidos, itens: sel.itens }, null, 1) + "\n");
    if (png) {
      const fit = medirNoChrome(base + ".html");
      if (fit !== "ok") throw new Error(`Cartão ${semana}: texto não cabe (${fit})`);
      rasterizar(base + ".html", base + ".png");
    }
    feitos.push({ semana, itens: sel.itens.length, extra: sel.extra });
  }
  return feitos;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > -1 ? process.argv[i + 1] : d; };
  const semanas = (arg("semanas", "") || "").split(",").filter(Boolean);
  if (!semanas.length) { console.error("Uso: node cartoes.mjs --semanas AAAA-MM-DD,… --out pasta [--prazos dist/prazos.json] [--sem-png]"); process.exit(2); }
  const feitos = gerar({ prazosPath: path.resolve(arg("prazos", path.join(ROOT, "dist", "prazos.json"))), semanas, out: arg("out", path.join(ROOT, "cartoes")), png: !process.argv.includes("--sem-png") });
  console.log(JSON.stringify(feitos));
}
