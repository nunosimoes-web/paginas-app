// datalimite.pt — gerador estático (sem dependências).
// Lê data/*.json, valida, e escreve dist/ com páginas por prazo, sector e mês,
// feeds .ics, sitemap, robots, llms.txt e prazos.json.
import fs from "node:fs";
import { SECT } from "./lib/inscricao.js";
import { weeklyType, campaignTags } from "./functions/api/hit.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { guias, reforcos } from "./longtail.mjs";
import { conformidade, ACESSO as CONF_VERIFICADO } from "./conformidade.mjs";
import { laborais, afixacoes } from "./laborais.mjs";
import { calendars, related as holidayLinks } from "./feriados.mjs";
import { paginasPagamentos, HUB_PAG } from "./pagamentos.mjs";
import { pageAvisos, carregarAvisos, CAMINHO as AVISOS } from "./avisos-pagina.mjs";
import { alojamentoLocal } from "./alojamento-local.mjs";
import { pagina as licencaParental } from "./licenca-parental.mjs";
import { gerarCalendarios, gerarEscolar } from "./calendarios-pdf.mjs";
import { carregarEscolar, icsEscolar } from "./calendario-escolar.mjs";
import { imigrantesEn, imigrantesEnAlternates } from "./imigrantes-en.mjs";

import { ferramentaPrazo, LIGACAO as LIGACAO_PRAZO } from "./contar-prazo.mjs";
import { mirrPacotes, cabecalhosT05 } from "./mirr-pacotes.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const snippets = JSON.parse(fs.readFileSync(path.join(ROOT, "snippets.json"), "utf8"));
// Datas por URL retiradas do histórico editorial. O rebuild diário usa git archive.
const editorialLastmod = JSON.parse(fs.readFileSync(path.join(ROOT, "lastmod.json"), "utf8"));
// Vídeos-resposta no canal «Data Limite» (YouTube). Só aparecem entre o dia da publicação e o prazo que o vídeo diz (BUILD_DATE em Lisboa).
const videos = JSON.parse(fs.readFileSync(path.join(ROOT, "videos.json"), "utf8"));
const VIDEO_CSS = ".video{max-width:300px;margin:18px 0}.video iframe{display:block;width:100%;aspect-ratio:9/16;border:0;border-radius:12px;background:#111}.video figcaption{font-size:14px;margin-top:6px}";
function videoDoPrazo(id, all_) {
  const v = videos[id];
  if (!v || !/^[A-Za-z0-9_-]{11}$/.test(v.youtube)) return null;
  const dia = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon" }).format(new Date(v.uploadDate));
  // O vídeo diz uma data concreta: sai da página quando deixa de ser a próxima ocorrência do prazo.
  const p = all_.find((x) => x.id === id);
  return dia <= TODAY && p && p.proxima === v.prazo ? v : null;
}
function videoSchema(v, id) {
  return { "@context": "https://schema.org", "@type": "VideoObject", name: v.name, description: v.description, thumbnailUrl: `https://i.ytimg.com/vi/${v.youtube}/hqdefault.jpg`, uploadDate: v.uploadDate, duration: v.duration, embedUrl: `https://www.youtube.com/embed/${v.youtube}`, inLanguage: "pt-PT", transcript: v.transcript, mainEntityOfPage: `${BASE}/${id}/`, publisher: { "@type": "Organization", name: EDITOR, url: BASE } };
}
function videoHtml(v) {
  const seg = Math.round(parseFloat(v.duration.replace(/^PT|S$/g, "")));
  return `<figure class="video"><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/${v.youtube}" title="Vídeo: ${esc(v.name)}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><figcaption class="src">Resposta em vídeo (${seg} s). <a href="https://www.youtube.com/shorts/${v.youtube}" rel="noopener" target="_blank">Ver no YouTube</a></figcaption></figure>`;
}
// PREVIEW=1: build de pré-visualização, com noindex em todas as páginas e no cabeçalho. A produção nunca usa esta variável.
const PREVIEW = process.env.PREVIEW === "1";
const DIST = process.env.DIST_DIR ? path.resolve(process.env.DIST_DIR) : path.join(ROOT, "dist");
// Calendários em PDF (pré-visualização): só se gera com CALENDARIOS_PDF=1. Sem a variável, a build fica igual à anterior.
const CALENDARIOS_PDF = process.env.CALENDARIOS_PDF === "1";
// A prévia explícita mantém o noindex. A versão normal inclui o calendário público.
const CALENDARIO_ESCOLAR = process.env.CALENDARIO_ESCOLAR !== "0";
const PREVIA_ESCOLAR = process.env.CALENDARIO_ESCOLAR === "1";
const PRAZO_JUDICIAL = process.env.PRAZO_JUDICIAL !== "0";
const PREVIA_PRAZO = process.env.FERRAMENTAS_PREVIEW === "1";
const BASE = (process.env.BASE_URL || "https://www.datalimite.pt").replace(/\/$/, "");
const SITE = "datalimite.pt";
// Hub de pagamentos da Segurança Social (job 2387, janeiro de 2027 publicado na página oficial): publicado por omissão, indexável e no sitemap.
// PAGAMENTOS_PREVIEW=1: pré-visualização noindex (meta + X-Robots-Tag, fora do sitemap). PAGAMENTOS_ABERTO=0 desliga o hub.
const PAGAMENTOS_PREVIEW = process.env.PAGAMENTOS_PREVIEW === "1";
const PAGAMENTOS_ABERTO = process.env.PAGAMENTOS_ABERTO !== "0";
const TODAY = process.env.BUILD_DATE || new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon" }).format(new Date());
const EDITOR = "Páginas e Metáforas, Lda";
const TURNSTILE_SITEKEY = process.env.TURNSTILE_SITEKEY || "0x4AAAAAAGtwdcrwGq2o9FA8"; // chave pública do widget «datalimite.pt — inscrições»

// ---------- datas ----------
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const d = (iso) => new Date(iso + "T12:00:00Z");
const fmt = (iso) => { const x = d(iso); return `${x.getUTCDate()} de ${MESES[x.getUTCMonth()]} de ${x.getUTCFullYear()}`; };
const fmtSemAno = (iso) => { const x = d(iso); return `${x.getUTCDate()} de ${MESES[x.getUTCMonth()]}`; };
const diaSemana = (iso) => DIAS[d(iso).getUTCDay()];
const diasAte = (iso) => Math.round((d(iso) - d(TODAY)) / 86400000);
const isISO = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(d(s));

// ---------- sectores ----------
const SECTORES = {
  particulares: { nome: "Particulares e famílias", curto: "Particulares", desc: "IRS, IMI, despesas, apoios e tudo o que cada família tem de cumprir." },
  empresas: { nome: "Empresas e empresários", curto: "Empresas", desc: "IVA, IRC, IES, Segurança Social, retenções e obrigações das empresas." },
  independentes: { nome: "Trabalhadores independentes", curto: "Independentes", desc: "Recibos verdes: declarações trimestrais, contribuições e IVA." },
  estudantes: { nome: "Estudantes", curto: "Estudantes", desc: "Exames nacionais, candidaturas ao ensino superior, bolsas e Erasmus." },
  professores: { nome: "Professores", curto: "Professores", desc: "Concursos, mobilidade, calendário escolar e avaliação." },
  pais: { nome: "Pais", curto: "Pais", desc: "Matrículas, calendário escolar, abono e apoios às famílias." },
  juristas: { nome: "Juristas e advogados", curto: "Juristas", desc: "Férias judiciais, Ordem dos Advogados, CEJ e prazos do sistema judicial." },
  investigadores: { nome: "Investigadores", curto: "Investigadores", desc: "Concursos e bolsas de investigação com data de fecho." },
  "funcao-publica": { nome: "Função pública", curto: "Função pública", desc: "Prazos de trabalhadores e serviços da Administração Pública." },
  imigrantes: { nome: "Imigrantes e residentes estrangeiros", curto: "Imigrantes", desc: "Autorização de residência, AIMA, reagrupamento familiar e as obrigações fiscais de quem chega a Portugal." },
  jovens: { nome: "Jovens", curto: "Jovens", desc: "Porta 65, IRS Jovem, programas e apoios para jovens." },
  condutores: { nome: "Condutores", curto: "Condutores", desc: "Carta de condução, inspeções e obrigações de quem conduz." },
  associacoes: { nome: "Associações", curto: "Associações", desc: "Obrigações, apoios e candidaturas para associações e coletividades." },
  escolas: { nome: "Escolas", curto: "Escolas", desc: "Prazos para escolas e agrupamentos." },
  "instituicoes-ensino-superior": { nome: "Instituições de ensino superior", curto: "Ensino superior", desc: "Prazos para universidades e institutos politécnicos." },
};
const sectorInfo = (s) => SECTORES[s] || { nome: s[0].toUpperCase() + s.slice(1), curto: s[0].toUpperCase() + s.slice(1), desc: "" };

// ---------- dados ----------
function load() {
  const dir = path.join(ROOT, "data");
  const all = [];
  const problems = [];
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    let arr;
    try { arr = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch (e) { problems.push(`${f}: JSON inválido (${e.message})`); continue; }
    for (const p of arr) {
      p._file = f;
      // datas: lista de "AAAA-MM-DD" ou de {data, descricao}; a descrição aparece na lista de datas da página.
      p.descricoes = {};
      const brutas = (Array.isArray(p.datas) ? p.datas : []).map((x) => { if (x && typeof x === "object") { if (x.descricao && isISO(x.data)) p.descricoes[x.data] = x.descricao; return x.data; } return x; });
      // Às 00h00 de D já fechou. Conservar data_fim para a citação oficial.
      if (p.fecho_meia_noite && (!isISO(p.data_fim) || brutas.length)) {
        throw new Error("Fecho à meia-noite requer uma data final única: " + p.id);
      }
      const fim = p.fecho_meia_noite ? new Date(d(p.data_fim).getTime() - 86400000).toISOString().slice(0, 10) : p.data_fim;
      const datas = new Set([...brutas, fim].filter(isISO));
      p.ocorrencias = [...datas].sort();
      if (p.data_inicio && !isISO(p.data_inicio)) p.data_inicio = null;
      if (p.verificado && !isISO(p.verificado)) { problems.push(`${f}/${p.id}: verificado inválido`); p.verificado = null; }
      p.sectores = (p.sectores || []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);
      if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) { problems.push(`${f}: id inválido ${p.id}`); continue; }
      if (p.estado && p.ocorrencias.length) throw new Error("Prazo suspenso ou por confirmar com data ativa: " + p.id);
      if (!p.titulo || !p.fonte_url || !/^https:\/\//.test(p.fonte_url)) { problems.push(`${f}/${p.id}: falta título ou fonte https`); continue; }
      if (!p.ocorrencias.length && !p.regra && p.recorrencia !== "regra" && p.recorrencia !== "mensal") { problems.push(`${f}/${p.id}: sem datas`); continue; }
      if (all.some((x) => x.id === p.id)) { problems.push(`${f}/${p.id}: id duplicado`); continue; }
      all.push(p);
    }
  }
  for (const p of all) {
    p.proxima = p.ocorrencias.find((x) => x >= TODAY) || null;
    p.ultima = p.ocorrencias[p.ocorrencias.length - 1] || null;
  }
  for (const p of all) for (const id of p.relacionados || []) {
    if (p.id === id || !all.some(x => x.id === id)) throw new Error("Prazo relacionado inválido: " + id);
  }
  return { all, problems };
}

// ---------- html ----------
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// Minúscula inicial só se a 1.ª palavra não for uma sigla (IRS, IVA, IUC, RCBE…).
const lower1 = (s) => (/^[A-ZÀ-Ý]{2,}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const trunc = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…");

const CSS = `
@font-face{font-family:"Public Sans";src:url(/fonts/public-sans-latin.woff2) format("woff2");font-weight:100 900;font-style:normal;font-display:optional}
:root{--paper:#FBFAF7;--ink:#14161A;--muted:#5B6170;--line:#E6E3DC;--red:#C8102E;--amber:#9A5100;--green:#0B6E4F;--card:#fff;--max:1080px}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.55 "Public Sans",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}
.cal,.count .n,.badge,.dates{font-variant-numeric:tabular-nums}
a{color:inherit;text-decoration-color:#bbb;text-underline-offset:3px}a:hover{text-decoration-color:var(--red)}
:focus-visible{outline:3px solid var(--red);outline-offset:2px}
.wrap{max-width:var(--max);margin:0 auto;padding:0 20px}
header.top{border-bottom:1px solid var(--line);background:var(--paper)}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:16px;height:64px}
.logo{font-weight:800;font-size:21px;letter-spacing:-.02em;text-decoration:none;display:flex;align-items:center;gap:8px}
.logo b{color:var(--red)}.logo svg{flex:none}
nav.top a{margin-left:18px;font-size:15px;color:var(--muted);text-decoration:none}nav.top a:hover{color:var(--ink)}
.hero{padding:56px 0 28px}
.hero h1{font-size:clamp(32px,5.4vw,56px);line-height:1.05;letter-spacing:-.03em;margin:0 0 16px;max-width:18ch}
.hero h1 em{font-style:normal;color:var(--red)}
.lead{font-size:19px;color:var(--muted);max-width:60ch;margin:0 0 24px}
h1{letter-spacing:-.02em;line-height:1.15}
h2{font-size:24px;letter-spacing:-.01em;margin:40px 0 12px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px;padding:0;list-style:none}
.chips a,.chip{display:inline-block;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:6px 14px;font-size:14px;text-decoration:none;color:var(--ink)}
.chips a:hover{border-color:var(--ink)}.chips a[aria-current]{background:var(--ink);color:#fff;border-color:var(--ink)}
.list{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.item{display:grid;grid-template-columns:72px 1fr auto;gap:16px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;text-decoration:none}
.item:hover{border-color:#bdb8ad}
.cal{border-radius:10px;border:1px solid var(--line);text-align:center;overflow:hidden;line-height:1}
.cal .m{background:var(--ink);color:#fff;font-size:12px;font-weight:700;text-transform:uppercase;padding:5px 0;letter-spacing:.06em}
.cal .dd{font-size:26px;font-weight:800;padding:8px 0 9px}
.item .t{display:block;margin:0;font-size:17px;line-height:1.3;font-weight:700}
.item p{margin:3px 0 0;font-size:14px;color:var(--muted)}
.badge{font-size:13px;font-weight:700;border-radius:999px;padding:5px 10px;white-space:nowrap;background:#EEECE6;color:var(--muted)}
.badge.u1{background:#FBE3E6;color:var(--red)}.badge.u2{background:#FCEBD7;color:var(--amber)}.badge.past{background:#eee;color:#5B6170}
.box{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px}
.signup{background:var(--ink);color:#fff;border-radius:18px;padding:26px;margin:36px 0}
.signup h2{margin:0 0 6px;color:#fff}.signup p{margin:0 0 14px;color:#C9CCD3}
.signup form{display:grid;gap:12px}
.row{display:flex;gap:10px;flex-wrap:wrap}
.signup input[type=email]{flex:1 1 260px;font:inherit;padding:13px 14px;border-radius:10px;border:0;min-width:0}
.btn{font:inherit;font-weight:700;background:var(--red);color:#fff;border:0;border-radius:10px;padding:13px 20px;cursor:pointer;text-decoration:none;display:inline-block}
.btn:hover{filter:brightness(1.08)}
.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--ink)}
.signup fieldset{border:0;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;color:#DADDE3}
.signup legend{font-size:13px;color:#9AA0AA;margin-bottom:6px;padding:0}
.signup label{display:inline-flex;gap:6px;align-items:center;cursor:pointer}
.consent{display:block!important;font-size:13px;color:#C9CCD3}.consent input{margin:0 6px 0 0;vertical-align:-2px}.consent a{color:#fff}
.msg{font-weight:600;min-height:1.2em;margin:0}.fine{margin:0!important;font-size:13px;color:#C9CCD3}.ts:empty{display:none}
.hp{position:absolute;left:-9999px}
.answer{font-size:21px;line-height:1.45;border-left:4px solid var(--red);padding:4px 0 4px 18px;margin:18px 0 22px}
.answer strong{white-space:nowrap}.answer{margin-bottom:10px}
.verif{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:14px;color:var(--green);margin:0 0 22px}.verif a{color:var(--green)}
.count{display:flex;gap:18px;align-items:baseline;flex-wrap:wrap;margin:8px 0 24px}
.count .n{font-size:54px;font-weight:800;letter-spacing:-.03em;line-height:1}
.count .n.u1{color:var(--red)}.count .n.u2{color:var(--amber)}
.kv{display:grid;grid-template-columns:180px 1fr;gap:10px 18px;margin:0}
.kv dt{color:var(--muted);font-size:15px}.kv dd{margin:0}
.src{font-size:15px;color:var(--muted)}.src q{font-style:italic}
.crumbs{font-size:14px;color:var(--muted);margin:22px 0 0}.crumbs a{color:var(--muted)}
.cols{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:36px}
.side .box{position:sticky;top:16px}
.dates{columns:2;padding-left:18px;margin:6px 0 0}
.dates li.past{color:#6B6F78;text-decoration:line-through}
.dates li.next{font-weight:700;color:var(--red)}
.faq details{border-top:1px solid var(--line);padding:12px 0}.faq summary{cursor:pointer;font-weight:650}
.note{font-size:14px;background:#FFF8E5;border:1px solid #F1E1B0;border-radius:10px;padding:10px 12px}
.grid3{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;text-decoration:none;display:block}
.card:hover{border-color:#bdb8ad}.card h2,.card h3{margin:0 0 4px;font-size:17px}.card p{margin:0;font-size:14px;color:var(--muted)}
footer{border-top:1px solid var(--line);margin-top:56px;padding:28px 0 40px;font-size:14px;color:var(--muted)}
footer a{color:var(--muted)}footer .wrap{display:grid;gap:10px}
.hidden,[hidden]{display:none!important}
@media (max-width:820px){main.wrap{overflow-wrap:anywhere}.cols>*{min-width:0}.cols .answer strong{white-space:normal}}
@media (max-width:820px){.cols{grid-template-columns:1fr}.side .box{position:static}.kv{grid-template-columns:1fr}.kv dt{margin-top:6px}nav.top a.opt{display:none}.dates{columns:1}}
@media (max-width:520px){nav.top a:not(.cta){display:none}.item{grid-template-columns:58px 1fr}.item .badge{grid-column:2;justify-self:start}.cal .dd{font-size:22px}body{font-size:16px}}
`;

const LOGO_SVG = `<svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(0 0) scale(1.0)"><rect x="5" y="10" width="54" height="50" rx="11" fill="#14161A"/><path d="M5 21a11 11 0 0 1 11-11h32a11 11 0 0 1 11 11v6H5z" fill="#C8102E"/><rect x="17" y="3" width="7" height="15" rx="3.5" fill="#14161A"/><rect x="40" y="3" width="7" height="15" rx="3.5" fill="#14161A"/><path d="M20 43.5l8 8 16.5-17" fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;

const GUIA_CSS = `
.cols{overflow-wrap:anywhere}
.cols>*{min-width:0}
.cols .answer strong{white-space:normal}
.side .item{grid-template-columns:58px minmax(0,1fr);gap:8px 12px;padding:12px}
.side .item .badge{grid-column:2;justify-self:start}
.side .box{position:static}
.cols .src a{overflow-wrap:anywhere}
.cols ol{padding-left:1.6em}
.cols ol li::marker{font-weight:700;color:var(--red)}
`;

import { criarMenu } from "./menu-movel.mjs";
const { menuMovel, menuCSS, menuJS } = criarMenu("dl");

// Adoção gradual do menu nos índices e nas páginas revistas.
const comMenuMovel = new Set([
  "/", "/sectores/", "/sector/associacoes/", "/proximos/", "/2027/01/",
  "/sobre/", "/incorporar/", "/imprensa/", "/bolsas-premios-candidaturas/",
  HUB_PAG, "/candidaturas-pares-3-0-2027/",
]);

function layout({ fecho = null, wrapNavLinks = links => links, guia = false, extraCss = "", title, description, canonical, body, jsonld = [], ogType = "website", noindex = false, updated = TODAY, lang = "pt-PT", alternates = [], ogLocale = "pt_PT", navHtml = null, footerHtml = null }) {
  if (PREVIEW) noindex = true;
  if (comMenuMovel.has(canonical) && !navHtml) {
    wrapNavLinks = menuMovel;
    extraCss += menuCSS;
    body += `<script>(function(){${menuJS}})()</script>`;
  }
  const navLinks = '<a href="/proximos/">Próximos</a><a class="opt" href="/sectores/">Por sector</a><a class="opt" href="/sobre/">Método</a>';
  const hasSignup = body.includes("<form data-signup");
  const alertType = hasSignup || canonical === "/pontes-2027/" ? weeklyType(canonical) : "outra";
  const personal = canonical === "/as-minhas-datas/";
  if (["/", "/feriados-nacionais-2027/", "/pontes-2027/"].includes(canonical)) {
    const link = '<p><a href="/as-minhas-datas/">Junte as suas próprias datas</a> e receba lembretes por email.</p>';
    body = body.replace(canonical === "/" ? "</section>" : "</h1>", match => match + link);
  }
  const url = BASE + canonical;
  // Keep the search copy independent of the page heading, social cards and schema.
  const snippet = snippets[canonical];
  if (snippet?.reviewed && updated < snippet.reviewed) updated = snippet.reviewed;
  if (snippet?.fact) {
    const refs = snippet.sources.map((href) => {
      const source = new URL(href);
      if (source.protocol !== "https:") throw new Error("Fonte inválida em " + canonical);
      return `<a href="${esc(href)}">${esc(source.hostname.replace(/^www\./, ""))}</a>`;
    });
    const note = `<p class="src">${esc(snippet.fact)} ${refs.join(" · ")}</p>`;
    const insertion = body.search(/<section class="signup"|<h2>Fonte oficial<\/h2>/);
    body = insertion < 0 ? body + note : body.slice(0, insertion) + note + body.slice(insertion);
  }
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">${personal ? '<meta name="referrer" content="no-referrer">' : ""}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(snippet?.title ?? title)}</title>
<meta name="description" content="${esc(snippet?.description ?? description)}">
<link rel="canonical" href="${url}">
${alternates.map(([hl, href]) => `<link rel="alternate" hreflang="${hl}" href="${BASE}${href}">`).join("\n")}${alternates.length ? "\n" : ""}${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">'}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${SITE}">
<meta property="og:locale" content="${ogLocale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#14161A">
<link rel="preload" href="/fonts/public-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/json" href="/prazos.json" title="Todos os prazos (JSON)">
<link rel="alternate" type="text/calendar" href="/calendario.ics" title="Calendário de prazos">
<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="Próximos prazos (RSS)">
<link rel="alternate" type="application/feed+json" href="/feed.json" title="Próximos prazos (JSON Feed)">
<style>${((guia ? CSS + GUIA_CSS : CSS) + extraCss).replace(/\n/g, "")}</style>
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n")}
</head>
<body>
<header class="top"><div class="wrap">
<a class="logo" href="/" aria-label="datalimite.pt — início">${LOGO_SVG}<span>datalimite<b>.pt</b></span></a>
${navHtml ?? `<nav class="top" aria-label="Principal">${wrapNavLinks(navLinks)}<a class="cta" href="${hasSignup ? "#alerta" : "/#alerta"}">Alerta grátis</a></nav>`}
</div></header>
<main class="wrap">
${body}
</main>
${footerHtml ?? `<footer><div class="wrap">
<div><strong>datalimite.pt</strong> — as datas-limite que importam em Portugal, com a fonte oficial de cada uma.</div>
<div>Informação geral, verificada nas fontes indicadas em cada prazo. Não substitui o aconselhamento de um profissional nem a consulta da fonte oficial. Viu um erro? <a href="/sobre/#erro">Diga-nos</a></div>
<div><a href="/sobre/">Método e fontes</a> · <a href="/privacidade/">Privacidade</a> · <a href="/prazos.json">Dados abertos (JSON)</a> · <a href="/calendario.ics">Calendário (.ics)</a> · <a href="/incorporar/">Incorporar no seu site</a> · <a href="/imprensa/">Imprensa e dados</a> · <a href="/llms.txt">llms.txt</a></div>
<div>Um projeto de ${esc(EDITOR)}. Atualizado a ${fmt(updated)}.</div>
</div></footer>`}
<script>${personal ? fs.readFileSync(path.join(ROOT,"personal-client.js"), "utf8") : clientJS(fecho).replace("__WEEKLY_TYPE__", alertType).replace("__PAGE__", canonical)}</script>
</body>
</html>`;
}

// JS do cliente: recalcula "faltam N dias" a partir da data de hoje, esconde
// o que já passou, mede visitas (sem cookies) e trata do formulário.
const clientJS = (fecho) => `
(function(){
var today=Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Lisbon'}).format(new Date())+'T00:00:00Z');
var months=${JSON.stringify(MESES)};
function fullDate(iso){var f=iso.split('-');return (+f[2])+' de '+months[f[1]-1]+' de '+f[0]}
function days(iso){var p=iso.split('-');return Math.round((Date.UTC(+p[0],p[1]-1,+p[2])-today)/864e5)}
${fecho ? `document.querySelector("[data-fecho]").textContent = (${estadoFecho})(days("${fecho}"));\n` : ""}function label(n){return n<0?'terminou':n===0?'é hoje':n===1?'amanhã':'faltam '+n+' dias'}
function cls(n){return n<0?'past':n<=7?'u1':n<=30?'u2':''}
document.querySelectorAll('[data-dates]').forEach(function(el){
  var ds=el.getAttribute('data-dates').split(',').filter(Boolean);var next=null;
  for(var i=0;i<ds.length;i++){if(days(ds[i])>=0){next=ds[i];break}}
  var b=el.querySelector('.badge');var target=next||ds[ds.length-1];
  if(el.hasAttribute('data-upcoming')&&!next){el.closest('li').hidden=true;return}
  if(next){
    var f=next.split('-');
    el.querySelector('.m').textContent=months[f[1]-1].slice(0,3);
    el.querySelector('.dd').textContent=+f[2];
    el.querySelector('time').textContent=fullDate(next);
    el.querySelector('time').dateTime=next;
    el.parentElement.dataset.next=next;
  }
  if(b&&target){var n=days(target);b.textContent=label(n);b.className='badge '+cls(n)}
});
document.querySelectorAll('ul.list').forEach(function(list){
  var rows=Array.from(list.children).filter(function(row){return row.dataset.next});
  if(rows.some(function(row,i){return i>0&&row.dataset.next<rows[i-1].dataset.next})){
    rows.sort(function(a,b){return a.dataset.next.localeCompare(b.dataset.next)}).forEach(function(row){list.appendChild(row)});
  }
});
var c=document.querySelector('[data-count]');
if(c){var ds=c.getAttribute('data-count').split(',').filter(Boolean),nx=null;for(var i=0;i<ds.length;i++){if(days(ds[i])>=0){nx=ds[i];break}}
  var n=c.querySelector('.n'),l=c.querySelector('.l');
  var labelDate=document.querySelector('[data-limit]');
  if(labelDate){
    if(nx&&nx!==labelDate.dateTime){labelDate.dateTime=nx;labelDate.textContent=fullDate(nx)}
    if(!nx)labelDate.closest('dd').previousElementSibling.textContent='Última data';
  }
  if(nx){var k=days(nx);n.textContent=k===0?'Hoje':k;n.className='n '+cls(k);l.textContent=k===0?'é o último dia':(k===1?'dia até ':'dias até ')+c.getAttribute('data-label-'+nx);}
  else{n.textContent='—';l.textContent='este prazo terminou. Consulte abaixo os prazos relacionados.'}
  document.querySelectorAll('.dates li[data-d]').forEach(function(li){var k=days(li.getAttribute('data-d'));if(k<0)li.className='past';else if(li.getAttribute('data-d')===nx)li.className='next'});
}
var q=new URLSearchParams(location.search);var u={};['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function(k){if(q.get(k))u[k]=q.get(k).slice(0,80)});
// A medição de visitas também dispensa a pesquisa, o fragmento e o caminho de referência.
var source=document.referrer ? new URL(document.referrer).origin+'/' : '';
var tags={};
Object.keys(u).forEach(function(k){if(${JSON.stringify(campaignTags)}.includes(u[k])||/^semanal-\\d{4}-\\d{2}-\\d{2}$/.test(u[k]))tags[k]=u[k]});
function hit(ev){try{var b=JSON.stringify(Object.assign({p:'__PAGE__',r:source,ev:ev},tags));navigator.sendBeacon?navigator.sendBeacon('/api/hit',b):fetch('/api/hit',{method:'POST',body:b,keepalive:true})}catch(e){}}
hit('view');
// Sem campos do formulário, URL ou parâmetros de campanha nestes eventos.
function weekly(step){
  var data=JSON.stringify({ev:'alerta_'+step,type:'__WEEKLY_TYPE__'});
  try{if(!navigator.sendBeacon||!navigator.sendBeacon('/api/hit',data))fetch('/api/hit',{method:'POST',body:data,keepalive:true}).catch(function(){})}catch(e){}
}
weekly('vista');
document.addEventListener('click',function(e){
  if(e.target.closest('a[href="#alerta"],a[href="/#alerta"]'))weekly('abertura');
});
document.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;var h=a.getAttribute('href')||'';if(/\\.ics$/.test(h))hit('ics');else if(/^https?:/.test(h)&&h.indexOf(location.host)<0)hit('out')});
document.querySelectorAll('form[data-feedback]').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();var m=f.querySelector('.msg');var fd=new FormData(f);
  fetch('/api/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({msg:fd.get('msg'),email:fd.get('email'),hp:fd.get('website')||'',page:location.pathname})}).then(function(r){return r.json()}).then(function(j){m.textContent=j.ok?'Obrigado! Vamos verificar.':(j.error||'Erro.');if(j.ok)f.reset()}).catch(function(){m.textContent='Sem ligação.'})})});
var TSK='__TSK__',tsP=null;
function tsLoad(){if(!tsP)tsP=new Promise(function(ok,ko){window.__dlts=ok;var x=document.createElement('script');x.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__dlts';x.async=true;x.onerror=function(){tsP=null;ko()};document.head.appendChild(x)});return tsP}
function tsPrep(f){if(f._tsr)return;f._tsr=1;f._w=[];tsLoad().then(function(){f._id=turnstile.render(f.querySelector('.ts'),{sitekey:TSK,action:'inscricao',appearance:'interaction-only',callback:function(t){if(f._w.length)f._w.shift()(t);else f._tok=t},'expired-callback':function(){f._tok=null},'error-callback':function(){f._tok=null;return false}})}).catch(function(){f._tsr=0})}
function tsToken(f){tsPrep(f);if(f._tok){var t=f._tok;f._tok=null;return Promise.resolve(t)}return new Promise(function(ok,ko){
  var timer=setTimeout(function(){f._w=[];f._tsr=0;ko()},30000);
  f._w.push(function(token){clearTimeout(timer);ok(token)});
})}
function tsReset(f){f._tok=null;try{turnstile.reset(f._id)}catch(e){}}
document.querySelectorAll('form[data-signup]').forEach(function(f){
  f.addEventListener('input',function(){weekly('inicio')},{once:true});
  ['focusin','pointerdown'].forEach(function(ev){f.addEventListener(ev,function(){tsPrep(f)},{once:true})});
  f.addEventListener('submit',function(e){e.preventDefault();var m=f.querySelector('.msg');if(f._busy)return;weekly('tentativa');
  var fd=new FormData(f);var s=fd.getAll('s');var body=Object.assign({email:fd.get('email'),sectors:s,consent:!!fd.get('consent'),hp:fd.get('website')||'',page:location.pathname,ref:source},tags);
  if(!/^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i.test(body.email||'')){weekly('erro_email');m.textContent='Escreva o seu email.';return}
  if(!body.consent){weekly('erro_consentimento');m.textContent='Confirme que aceita receber o alerta.';return}
  f._busy=1;m.textContent='A verificar…';
  tsToken(f).then(function(t){body.ts=t;m.textContent='A registar…';
  return fetch('/api/subscribe',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})}).then(function(r){return r.json()}).then(function(j){f._busy=0;
    if(j.ok&&j.estado==='ativo'){f.innerHTML='<p class="msg">✓ Este email já recebe o alerta. Não precisa de fazer nada.</p>'}
    else if(j.ok){var p=document.createElement('p');p.className='msg';p.textContent='Quase feito: enviámos um email para '+body.email+'. Abra-o e carregue em «Confirmar o meu email». Só depois disso começa a receber o alerta. Não chegou? Veja no spam ou em Promoções.';f.innerHTML='';f.appendChild(p)}
    else{m.textContent=j.error||'Não foi possível registar. Tente de novo.';tsReset(f)}}).catch(function(){f._busy=0;weekly(body.ts?'erro_rede':'erro_desafio');m.textContent='Sem ligação. Tente de novo.';tsReset(f)})})});
})();
`.trim().replace("__TSK__", TURNSTILE_SITEKEY);

function signupBox(preselect = [], title = "Receba as datas-limite antes de chegarem", sub = "Um email por semana com os prazos das próximas semanas. Grátis, sem publicidade, cancela quando quiser.") {
  const opts = [...SECT];
  return `<section class="signup" id="alerta" aria-labelledby="alerta-t">
<h2 id="alerta-t">${esc(title)}</h2>
<p>${esc(sub)}</p>
<form data-signup novalidate>
<div class="row"><label class="hp">Website <input name="website" tabindex="-1" autocomplete="off"></label>
<input type="email" name="email" required placeholder="o.seu@email.pt" aria-label="Email" autocomplete="email"><button class="btn" type="submit">Quero o alerta</button></div>
<fieldset><legend>Que prazos lhe interessam? Sem seleção, recebe os prazos de todos os temas.</legend>
${opts.map((s) => `<label><input type="checkbox" name="s" value="${s}"${preselect.includes(s) ? " checked" : ""}> ${esc(s === "associacoes" ? "Associações e IPSS" : sectorInfo(s).curto)}</label>`).join("")}
</fieldset>
<label class="consent"><input type="checkbox" name="consent" value="1"> Aceito receber o alerta semanal do datalimite.pt por email. Os meus dados servem só para isto (<a href="/privacidade/">privacidade</a>).</label>
<div class="ts"></div>
<p class="msg" role="status" aria-live="polite"></p>
<p class="fine">Enviamos primeiro um email para confirmar o endereço. Sem confirmação, não recebe nada.</p>
</form></section>`;
}

function itemRow(p, { upcoming = false } = {}) {
  const shown = (upcoming ? p.proxima : p.proxima || p.ultima) || null;
  const x = shown ? d(shown) : null;
  const n = shown ? diasAte(shown) : null;
  const badge = n === null ? "regra" : n < 0 ? "terminou" : n === 0 ? "é hoje" : n === 1 ? "amanhã" : `faltam ${n} dias`;
  const cls = n === null ? "" : n < 0 ? "past" : n <= 7 ? "u1" : n <= 30 ? "u2" : "";
  return `<li><a class="item" href="/${p.id}/" data-dates="${p.ocorrencias.join(",")}"${upcoming ? " data-upcoming" : ""}>
<span class="cal" aria-hidden="true"><span class="m" style="display:block">${x ? MESES_CURTOS[x.getUTCMonth()] : "—"}</span><span class="dd" style="display:block">${x ? x.getUTCDate() : "∞"}</span></span>
<span><strong class="t">${esc(p.titulo)}</strong><p>${shown ? `<time datetime="${shown}">${esc(fmt(shown))}</time> · ` : ""}${esc(p.entidade || "")}</p></span>
<span class="badge ${cls}">${badge}</span></a></li>`;
}

// ---------- páginas ----------
function faqSchema(faq) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}
function faqHtml(faq) {
  return faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
}
function passosHtml({ tarefa, passos }, jsonld) {
  if (!passos) return "";
  jsonld.push({
    "@context": "https://schema.org", "@type": "HowTo", name: tarefa, inLanguage: "pt-PT",
    step: passos.map((text, i) => ({ "@type": "HowToStep", position: i + 1, text })),
  });
  return `<h2>${esc(tarefa)}</h2><ol>${passos.map(s => `<li><p>${esc(s)}</p></li>`).join("")}</ol>`;
}
function fontesHtml(fontes = []) {
  return fontes.map(([nome, url, citacao]) => `<p class="src"><a href="${esc(url)}">${esc(nome)}</a>${citacao ? ` · <q>${esc(citacao)}</q>` : ""}</p>`).join("");
}
function linksHtml(lista) {
  if (!lista.length) return "";
  return `<h2>Veja também</h2><ul>${lista.map(o => `<li><a href="/${o.id}/">${esc(o.pergunta || o.titulo)}</a></li>`).join("")}</ul>`;
}
function pageGuia(g, all) {
  const prazo = all.find(p => p.id === g.prazo);
  const canonical = `/${g.id}/`;
  const sector = sectorInfo(g.sector).nome;
  const faq = [[g.pergunta, g.resposta], ...g.faq];
  const jsonld = [
    faqSchema(faq),
    { "@context": "https://schema.org", "@type": "WebPage", name: g.pergunta, url: BASE + canonical,
      inLanguage: "pt-PT", lastReviewed: g.verificado, dateModified: g.verificado,
      isBasedOn: g.fontes.map(([, url]) => url), isPartOf: BASE + "/" + prazo.id + "/" },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement:
      [["Início", "/"], [sector, `/sector/${g.sector}/`], [prazo.titulo, `/${prazo.id}/`], [g.pergunta, canonical]]
        .map(([name, rel], i) => ({ "@type": "ListItem", position: i + 1, name, item: BASE + rel })) },
  ];
  const body = `
<p class="crumbs"><a href="/">Início</a> › <a href="/sector/${g.sector}/">${esc(sector)}</a> › <a href="/${prazo.id}/">${esc(prazo.titulo)}</a></p>
<div class="cols"><article>
<h1>${esc(g.pergunta)}</h1>
<p class="answer">${esc(g.resposta).replace(/(\d{1,2} de [a-zç]+ de \d{4}|seis meses|três anos|\d+ dias úteis)/, "<strong>$1</strong>")}</p>
<p class="verif">Verificado a ${fmt(g.verificado)} na fonte oficial</p>
${fontesHtml(g.fontes.slice(0, 1))}
<p>${esc(g.contexto)}</p>
${passosHtml(g, jsonld)}
${fontesHtml(g.fontes.slice(1))}
<section class="faq"><h2>Perguntas frequentes</h2>${faqHtml(g.faq)}</section>
${signupBox([g.sector], "Receba o alerta grátis")}
</article>
<aside class="side"><div class="box"><h2 style="margin-top:0;font-size:19px">Prazos relacionados</h2>
<ul class="list">${[prazo.id, ...g.relacionados].map(id => itemRow(all.find(p => p.id === id))).join("")}</ul>
<p><a class="btn" href="#alerta">Receber alerta grátis</a></p></div></aside></div>`;
  return layout({ guia: true, title: g.pergunta, description: trunc(g.resposta, 158), canonical, body, jsonld, ogType: "article" });
}

const HUB = "/bolsas-premios-candidaturas/";
const checked = "2027-01-02";
const audiences = {
  estudantes: "Estudantes", investigadores: "Investigadores", jovens: "Jovens",
  associacoes: "Associações e IPSS", empresas: "Empresas",
};
const watch = JSON.parse(fs.readFileSync(path.join(ROOT, "acompanhamento.json"), "utf8"));
const existing = {
  estudantes: /^(inscricao-exames-|exames-nacionais-|candidatura-ensino-superior-|bolsa-estudo-dges-|erasmus-ka1-|erasmus-mundus-)/,
  investigadores: /^(fct-|concurso-professores-)/,
  jovens: /^(porta-65-|erasmus-juventude-)/,
  associacoes: /^(erasmus-ka2-|erasmus-reacreditacao-)/,
  empresas: /^pt2030-/,
};

function estadoFecho(n) {
  return n < 0 ? "terminou" : n === 0 ? "é hoje" : n === 1 ? "é amanhã" : `faltam ${n} dias`;
}

function avisoFecho(p) {
  if (!p.fecho_meia_noite) return "";
  return `<p><strong>Último dia para submeter: ${fmt(p.ultima)}</strong></p>
<p class="badge" data-fecho="${p.ultima}">${estadoFecho(diasAte(p.ultima))}</p>`;
}

function pageCall(p, all) {
  const links = p.relacionados.map(id => all.find(x => x.id === id));
  const body = `
<p class="crumbs"><a href="/">Início</a> › <a href="${HUB}">Bolsas, prémios e candidaturas</a></p>
<article style="max-width:48rem;overflow-wrap:anywhere">
<h1>${esc(p.pergunta)}</h1>
<p class="answer"><strong>${esc(fmt(p.data_fim))}</strong>${esc(p.resposta.slice(fmt(p.data_fim).length))}</p>${avisoFecho(p)}
<p class="verif">Verificado a ${fmt(p.verificado)} · <a href="${esc(p.fonte_url)}">${esc(p.entidade)}</a></p>
${p.atualizado ? `<p class="src">Atualizado a ${fmt(p.atualizado)}.</p>` : ""}
<blockquote style="margin:1rem 0;padding-left:1rem;border-left:3px solid var(--red)"><q>${esc(p.citacao)}</q></blockquote>
${fontesHtml(p.fontes)}
${p.data_inicio ? `<p>Abertura a ${fmt(p.data_inicio)}.</p>` : ""}
<p style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn" href="#alerta">Receber alertas grátis</a> <a class="btn ghost" href="/${p.id}/${p.id}.ics">Adicionar ao calendário</a></p>
<h2>Quem pode concorrer?</h2><p>${esc(p.quem)}</p>
<h2>O que preparar</h2><p>${esc(p.como)}</p>
${p.id === "candidaturas-pares-3-0-2027" ? `<p><a class="btn" href="${esc(p.candidatura_url)}">Abrir o portal PARES</a></p>
<p><a href="/sector/associacoes/">Prazos para associações e IPSS</a> · <a href="${HUB_PAG}">Calendário de pagamentos da Segurança Social</a></p>
` : ""}<p><a href="${esc(p.fonte_url)}">Consultar o aviso oficial</a> · ${esc(p.consequencia)}</p>
${linksHtml(links)}
${signupBox(p.sectores, "Receba os próximos prazos", "Alerta semanal gratuito por email. Escolha os temas e confirme a inscrição na sua caixa de correio.")}
</article>`;
  const canonical = `/${p.id}/`;
  return layout({ fecho: p.fecho_meia_noite ? p.ultima : null, title: p.pergunta + " | " + SITE, description: p.descricao, canonical, body, updated: p.verificado, ogType: "article",
    jsonld: [{ "@context": "https://schema.org", "@type": "WebPage", name: p.pergunta, url: BASE + canonical,
      inLanguage: "pt-PT", dateModified: p.verificado, lastReviewed: p.verificado, isBasedOn: p.fonte_url }] });
}

function pageHub(all) {
  const calls = all.filter(p => p._file === "bolsas.json").sort((a, b) => a.ultima.localeCompare(b.ultima));
  const groups = Object.entries(audiences);
  const title = "Bolsas, prémios e candidaturas em Portugal";
  function details(list, heading) {
    if (!list.length) return "";
    return `<details class="box" style="margin-block:12px"><summary style="cursor:pointer"><strong>${heading} (${list.length})</strong></summary><ul>${list.map(w => {
      if (!w.url.startsWith("https://") || (w.link && !all.some(p => p.id === w.link))) throw Error(w.nome);
      return `<li><p><strong>${w.link ? `<a href="/${w.link}/">${esc(w.nome)}</a>` : esc(w.nome)}</strong> · <a href="${esc(w.url)}">${esc(w.entidade)}</a><br>${w.ultima ? `Fecho anterior a ${fmt(w.ultima)}. ` : ""}${esc(w.nota)}${w.estado === "espera" ? ' <a href="#alerta">data por anunciar — avisamos</a>' : ""}</p></li>`;
    }).join("")}</ul></details>`;
  }
  const body = `<p class="crumbs"><a href="/">Início</a> › Candidaturas</p>
<h1>${title}</h1>
<p class="lead">Escolha o seu perfil para ver os prazos confirmados. Os concursos sem data ficam fora do calendário até haver confirmação oficial.</p>
<p class="src">Última atualização a ${fmt(checked)}. Um programa pode servir mais do que um público.</p>
<ul class="chips">${groups.map(([id, name]) => `<li><a href="#${id}">${name}</a></li>`).join("")}</ul>
<p><a class="btn" href="#alerta">Receber alertas grátis</a></p>
${groups.map(([id, name]) => {
    const list = watch.filter(w => w.sector === id);
    const relevant = calls.filter(p => p.sectores.includes(id));
    const other = all.filter(p => existing[id].test(p.id));
    return `<section id="${id}"><h2>${name}</h2>
<p><a href="/sector/${id}/">Todos os prazos deste grupo</a> · <a href="/sector/${id}/${id}.ics">Calendário (.ics)</a></p>
<ul class="list">${relevant.map(p => itemRow(p)).join("")}</ul>
${details(list.filter(w => w.estado === "confirmada"), "Prazos confirmados em edital")}
${details(list.filter(w => w.estado === "espera"), "Data por anunciar — avisamos")}
${details(list.filter(w => w.estado === "regra"), "Regras e candidaturas sem dia fixo")}
${details(list.filter(w => ["arquivo", "conflito"].includes(w.estado)), "Arquivo e avisos sem prazo válido")}
${linksHtml(other)}</section>`;
  }).join("")}
${signupBox([], "Avise-me dos próximos prazos", "Selecione os seus temas. O alerta semanal é gratuito e inclui os prazos após confirmação oficial. Uma edição anterior não garante a reabertura.")}`;
  return layout({ title: title + " em 2027 | " + SITE, canonical: HUB, body, updated: checked,
    description: "2027 em Portugal. Consulte os prazos das bolsas, prémios e apoios por perfil e receba alertas gratuitos.",
    jsonld: [{ "@context": "https://schema.org", "@type": "ItemList", name: title,
      itemListElement: calls.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.titulo, url: BASE + "/" + p.id + "/" })) }] });
}

function pagePrazo(p, all, catalogue) {
  if (p._file === "bolsas.json") return pageCall(p, catalogue);
  const extra = reforcos[p.id];
  const pausa = extra?.pausa && p.data_inicio && p.data_fim;
  const links = [...guias.filter(g => g.prazo === p.id), ...[...new Set([...(extra?.links || []), ...(p.relacionados || [])])].map(id => catalogue.find(x => x.id === id))];
  const alvo = p.proxima || p.ultima;
  const quando = alvo ? `${fmt(alvo)} (${diaSemana(alvo)})` : null;
  const multi = p.ocorrencias.length > 1;
  const ano = alvo && !multi ? alvo.slice(0, 4) : "";
  const tituloLower = lower1(p.titulo);
  const answerAuto = alvo
    ? `${p.ocorrencias.length > 1 ? "A próxima data limite" : "A data limite"} para ${esc(tituloLower)} é <strong>${esc(fmt(alvo))}</strong>, ${esc(diaSemana(alvo))}.${p.data_inicio && p.ocorrencias.length === 1 ? ` O prazo abre a ${esc(fmt(p.data_inicio))}.` : ""}`
    : esc(p.regra || p.resumo);
  const answer = p.resposta ? esc(p.resposta).replace(/(\d{1,2} de [a-zç]+ de \d{4}|\d+ dias(?: úteis| seguidos)?|\d+ horas)/, "<strong>$1</strong>") : answerAuto;
  const verif = p.verificado ? `${p.aviso ? "Regra verificada" : "Verificado"} a ${fmt(p.verificado)} na fonte oficial` : null;
  const titleAuto = !alvo ? `${p.titulo}: prazos e regras` : multi ? `${p.titulo}: datas-limite ${alvo.slice(0, 4)}` : `${p.titulo}: data limite ${fmtSemAno(alvo)}${p.titulo.includes(ano) ? "" : " " + ano}`;
  const title = p.pergunta || titleAuto;
  const related = all.filter((o) => o.id !== p.id && o.sectores.some((s) => p.sectores.includes(s)) && o.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima)).slice(0, 6);
  const faq = [
    [p.pergunta || `Qual é a data limite para ${tituloLower}?`, p.resposta ? p.resposta + (!extra && p.ocorrencias.length > 1 ? ` Outras datas: ${p.ocorrencias.map(fmtSemAno).join(", ")}.` : "") : alvo ? `${p.ocorrencias.length > 1 ? "A próxima" : "A data limite"} é ${quando}.${p.data_inicio && p.ocorrencias.length === 1 ? ` O período começa a ${fmt(p.data_inicio)}.` : ""}${p.ocorrencias.length > 1 ? ` Outras datas: ${p.ocorrencias.map(fmtSemAno).join(", ")}.` : ""}` : p.regra || p.resumo],
    p.quem && ["Quem tem de cumprir este prazo?", p.quem],
    p.como && ["Como se cumpre?", p.como],
    p.consequencia && ["O que acontece se falhar o prazo?", p.consequencia],
    ...(extra?.faq || []),
    ["Qual é a fonte oficial?", `${p.fonte_nome || p.entidade}${p.citacao ? ` — «${p.citacao}»` : ""}. Consulte: ${p.fonte_url}`],
  ].filter(Boolean);
  const labels = Object.fromEntries(p.ocorrencias.map((o) => [o, fmt(o)]));
  const video = videoDoPrazo(p.id, all);
  const jsonld = [
    faqSchema(faq),
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: BASE + "/" },
      { "@type": "ListItem", position: 2, name: sectorInfo(p.sectores[0] || "particulares").nome, item: `${BASE}/sector/${p.sectores[0] || "particulares"}/` },
      { "@type": "ListItem", position: 3, name: p.titulo, item: `${BASE}/${p.id}/` } ] },
    { "@context": "https://schema.org", "@type": "WebPage", name: title, url: `${BASE}/${p.id}/`, inLanguage: "pt-PT", dateModified: p.atualizado || p.verificado || TODAY, ...(p.verificado ? { lastReviewed: p.verificado } : {}), isBasedOn: p.fonte_url, about: p.titulo, publisher: { "@type": "Organization", name: EDITOR, url: BASE } },
    ...(video ? [videoSchema(video, p.id)] : []),
  ];
  // Prazos e períodos legais (férias judiciais, datas de entrega) não são eventos a que alguém assista: sem Event no JSON-LD (política de rich results do Google).
  const body = `
<p class="crumbs"><a href="/">Início</a> › <a href="/sector/${p.sectores[0] || "particulares"}/">${esc(sectorInfo(p.sectores[0] || "particulares").nome)}</a></p>
<div class="cols"><article>
<h1>${p.pergunta ? esc(p.pergunta) : `${esc(p.titulo)}${ano && !p.titulo.includes(ano) ? ` ${ano}` : ""}: ${multi ? "datas-limite" : "data limite"}`}</h1>
<p class="answer">${answer}</p>${p.id === "feriados-nacionais-2027" ? holidayLinks(p.id) : ""}
${verif ? `<p class="verif"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> ${esc(verif)}: <a href="${esc(p.fonte_url)}" rel="noopener" target="_blank">${esc(p.fonte_nome || p.entidade)}</a></p>` : ""}
${p.atualizado ? `<p class="src">Atualizado a ${esc(fmt(p.atualizado))}.</p>` : ""}
${alvo && !pausa ? `<div class="count" data-count="${p.ocorrencias.join(",")}" ${Object.entries(labels).map(([k, v]) => `data-label-${k}="${esc(v)}"`).join(" ")}><span class="n">${p.proxima ? Math.max(0, diasAte(alvo)) : "—"}</span><span class="l">${p.proxima ? "dias até " + esc(fmt(alvo)) : "este prazo terminou."}</span></div>` : ""}
${video ? videoHtml(video) + "\n" : ""}${extra && p.resposta ? "" : `<p>${esc(p.resumo)}</p>`}${(extra ? passosHtml(extra, jsonld) : "") + linksHtml(links)}
${p.confianca === "media" ? `<p class="note">${esc(p.aviso || "Esta data segue a regra legal ou o calendário do ano anterior e ainda pode ser ajustada pela entidade responsável.")} ${p.notas ? esc(p.notas) : ""}</p>` : ""}
<dl class="kv">
${p.data_inicio ? `<dt>${pausa ? "Início da pausa" : "Abre"}</dt><dd>${esc(fmt(p.data_inicio))}</dd>` : ""}
${pausa ? `<dt>Fim da pausa</dt><dd>${esc(fmt(p.data_fim))}</dd>` : alvo ? `<dt>${!p.proxima ? "Última data" : multi ? "Próxima data limite" : "Data limite"}</dt><dd><strong><time data-limit datetime="${alvo}">${esc(quando)}</time></strong></dd>` : ""}
<dt>Entidade</dt><dd>${esc(p.entidade || "")}</dd>
${p.quem ? `<dt>Quem</dt><dd>${esc(p.quem)}</dd>` : ""}
${p.como ? `<dt>Como</dt><dd>${esc(p.como)}</dd>` : ""}
${p.consequencia ? `<dt>Se falhar</dt><dd>${esc(p.consequencia)}</dd>` : ""}
<dt>Para</dt><dd>${p.sectores.map((s) => `<a href="/sector/${s}/">${esc(sectorInfo(s).curto)}</a>`).join(", ")}</dd>
</dl>
${p.ocorrencias.length > 1 ? `<h2>Todas as datas</h2><ul class="dates">${p.ocorrencias.map((o) => `<li data-d="${o}">${esc(fmt(o))} <span class="src">(${esc(diaSemana(o))})${p.descricoes[o] ? ` — ${esc(p.descricoes[o])}` : ""}</span></li>`).join("")}</ul>` : ""}
${p.confianca !== "media" && p.notas ? `<p class="src">${esc(p.notas)}</p>` : ""}
<h2>Fonte oficial</h2>
<p class="src">${esc(p.fonte_nome || p.entidade)}${p.citacao ? `: <q>${esc(p.citacao)}</q>` : ""}${p.verificado ? `<br>Verificado a ${esc(fmt(p.verificado))}.` : ""}<br><a href="${esc(p.fonte_url)}" rel="noopener" target="_blank">${esc(p.fonte_url.replace(/^https:\/\//, "").slice(0, 90))}</a></p>
${fontesHtml(p.fontes)}${fontesHtml(extra?.fontes)}${!alvo ? "" : `<p><a class="btn ghost" href="/${p.id}/${p.id}.ics">＋ Adicionar ao calendário</a></p>`}
<section class="faq"><h2>Perguntas frequentes</h2>
${faqHtml(faq)}
</section>
${signupBox(p.sectores, "Não volte a falhar um prazo", "Receba o aviso deste prazo e das outras datas-limite que lhe dizem respeito, uma vez por semana. Grátis.")}
</article>
${related.length ? `<aside class="side"><div class="box"><h2 style="margin-top:0;font-size:19px">Prazos relacionados</h2><ul class="list">${related.map((r) => itemRow(r, { upcoming: true })).join("")}</ul></div></aside>` : ""}
</div>`;
  return layout({ guia: !!extra, title: extra && !extra.periodo ? title : `${title} | ${SITE}`, description: trunc(p.resposta ? `${p.resposta} ${p.resumo}` : alvo ? `${p.titulo}: a data limite é ${fmt(alvo)}. ${p.resumo}` : p.resumo, 158), canonical: `/${p.id}/`, body, jsonld, ogType: "article", extraCss: video ? VIDEO_CSS : "", alternates: imigrantesEnAlternates(p.id) });
}

function pageHome(all) {
  const up = all.filter((p) => p.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima));
  const sectoresUsados = Object.keys(SECTORES).filter((s) => all.some((p) => p.sectores.includes(s)));
  const jsonld = [
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE, url: BASE + "/", inLanguage: "pt-PT", description: "As datas-limite que importam em Portugal: impostos, Segurança Social, escolas, concursos e justiça, com a fonte oficial de cada prazo." },
    { "@context": "https://schema.org", "@type": "Organization", name: "datalimite.pt", url: BASE + "/", logo: BASE + "/marca/simbolo-512.png", parentOrganization: { "@type": "Organization", name: EDITOR } },
    { "@context": "https://schema.org", "@type": "Dataset", name: "Datas-limite em Portugal", description: "Prazos oficiais em Portugal (fiscais, Segurança Social, educação, justiça e outros), com data, entidade e fonte.", url: BASE + "/", license: "https://creativecommons.org/licenses/by/4.0/", inLanguage: "pt-PT", dateModified: TODAY, isAccessibleForFree: true, keywords: ["datas-limite", "prazos", "Portugal", "IRS", "IVA", "Segurança Social", "exames", "concursos"], spatialCoverage: { "@type": "Country", name: "Portugal" }, temporalCoverage: (() => { const oc = all.flatMap((p) => p.ocorrencias).sort(); return `${oc[0]}/${oc[oc.length - 1]}`; })(), measurementTechnique: "Verificação manual em fonte oficial, com citação do texto que fixa a data", creator: { "@type": "Organization", name: EDITOR, url: BASE }, publisher: { "@type": "Organization", name: EDITOR, url: BASE }, distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: BASE + "/prazos.json" }, { "@type": "DataDownload", encodingFormat: "text/calendar", contentUrl: BASE + "/calendario.ics" }] },
  ];
  const body = `
<section class="hero">
<h1>Todas as <em>datas-limite</em> que importam em Portugal.</h1>
<p class="lead">IRS, IVA, Segurança Social, exames, bolsas, concursos de professores e férias judiciais: ${all.length} prazos num só sítio, cada um com a fonte oficial e quantos dias faltam.</p>
<ul class="chips"><li><a href="${HUB}">Bolsas, prémios e candidaturas</a></li>${sectoresUsados.map((s) => `<li><a href="/sector/${s}/">${esc(sectorInfo(s).curto)}</a></li>`).join("")}</ul>
</section>
<h2>Próximos prazos</h2>
<ul class="list">${up.slice(0, 14).map((p) => itemRow(p, { upcoming: true })).join("")}</ul>
<p><a href="/proximos/">Ver todos os próximos prazos →</a></p>
${signupBox()}
<h2>Por sector</h2>
<div class="grid3">${sectoresUsados.map((s) => `<a class="card" href="/sector/${s}/"><h3>${esc(sectorInfo(s).nome)}</h3><p>${all.filter((p) => p.sectores.includes(s)).length} prazos · ${esc(sectorInfo(s).desc)}</p></a>`).join("")}</div>
<h2>Leve os prazos para o seu calendário</h2>
<p>Subscreva o calendário e os prazos aparecem no Google Calendar, Outlook ou iPhone, com aviso: <a href="/calendario.ics">calendário completo (.ics)</a> ou por sector na página de cada sector.</p>`;
  return layout({ title: `Datas-limite em Portugal: IRS, IVA, Segurança Social, exames e concursos | ${SITE}`, description: "Todas as datas-limite que importam em Portugal, com a fonte oficial e uma contagem decrescente: IRS, IVA, IMI, Segurança Social, exames, bolsas, concursos e justiça.", canonical: "/", body, jsonld });
}

function calendarioJudicial(lista, jsonld) {
  const periodos = lista.filter(p => p.id.startsWith("ferias-judiciais-") &&
    p.data_inicio <= "2027-12-31" && p.data_fim >= "2027-01-01")
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
  const fontes = [
    ["Lei n.º 62/2013, artigo 28.º", "https://diariodarepublica.pt/dr/detalhe/lei/62-2013-499514", "de 22 de dezembro a 3 de janeiro, do Domingo de Ramos à Segunda-Feira de Páscoa e de 16 de julho a 31 de agosto"],
    ["Agência ECCLESIA, calendário de 2027", "https://agencia.ecclesia.pt/portal/vaticano-leao-xiv-escolhe-abracemos-a-fragilidade-como-tema-para-a-quaresma-de-2027/", "Domingo de Páscoa, a 28 de março"],
    ["Código de Processo Civil, artigo 138.º", "https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-34580575-53370775", "salvo se a sua duração for igual ou superior a seis meses"],
  ];
  const faq = [
    ["Que prazos continuam a correr nas férias judiciais?", "No processo civil, os prazos de seis meses ou mais e os dos atos em processos que a lei considera urgentes continuam a correr. Confirme a natureza do processo e a duração do prazo antes de descontar dias."],
    ["Quando voltam a correr os prazos suspensos no Natal de 2026?", "Na segunda-feira, 4 de janeiro de 2027. Se o prazo já tinha começado, conte apenas os dias que faltavam."],
  ];
  jsonld.push(faqSchema(faq));
  const datas = periodos.map(p => {
    return `<li><a href="/${p.id}/">${esc(p.titulo)}</a> · ${fmt(p.data_inicio)} a ${fmt(p.data_fim)}</li>`;
  });
  return `<p class="answer">Em Portugal, as férias judiciais de 2027 abrangem <strong>1 a 3 de janeiro</strong>, 21 a 29 de março, 16 de julho a 31 de agosto e 22 a 31 de dezembro. As últimas prolongam-se até 3 de janeiro de 2028.</p>
<p class="verif">Verificado a 18 de dezembro de 2026 na fonte oficial</p>
${fontesHtml(fontes.slice(0, 1))}
${PRAZO_JUDICIAL ? LIGACAO_PRAZO : ""}<ul>${datas.join("")}</ul>
<section class="faq"><h2>Como contar os prazos em processo civil</h2>${faqHtml(faq)}</section>
${fontesHtml(fontes.slice(1))}
<p><a class="btn" href="#alerta">Receber alerta grátis</a></p>
<h2>Calendário de juristas e advogados</h2>`;
}

function pageLista({ titulo, h1, intro, lista, canonical, sector, desc, extraHtml = "" }) {
  const judicial = sector === "juristas";
  if (judicial) titulo = h1 = "Quando são as férias judiciais em 2027?";
  const up = lista.filter((p) => p.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima));
  const rule = lista.filter((p) => !p.proxima);
  const jsonld = [{ "@context": "https://schema.org", "@type": "ItemList", name: h1, itemListElement: up.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${BASE}/${p.id}/`, name: `${p.titulo} — ${fmt(p.proxima)}` })) }];
  const body = `
<p class="crumbs"><a href="/">Início</a></p>
<h1>${esc(h1)}</h1>
${judicial ? calendarioJudicial(lista, jsonld) : `<p class="lead">${esc(intro)}</p>`}
${sector ? `<p><a class="btn ghost" href="/sector/${sector}/${sector}.ics">＋ Subscrever estes prazos no calendário</a></p>` : ""}
<ul class="list">${up.map((p) => itemRow(p, { upcoming: true })).join("")}</ul>${extraHtml}
${rule.length ? `<h2>Regras e prazos já terminados</h2><ul class="list">${rule.map((p) => itemRow(p)).join("")}</ul>` : ""}
${sector && audiences[sector] ? `<p><a href="${HUB}#${sector}">Bolsas, prémios e candidaturas para ${esc(audiences[sector].toLowerCase())}</a></p>` : ""}${signupBox(sector ? [sector] : [])}`;
  return layout({ title: `${titulo} | ${SITE}`, description: trunc(desc || intro, 158), canonical, body, jsonld });
}

// ---------- páginas laborais para empresas (afixações e código contra o assédio) ----------
const LABORAL_CSS = `
.afix{list-style:none;padding:0;margin:24px 0}
.afix>li{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin:0 0 14px}
.afix h3{font-size:18px;margin:0 0 8px;line-height:1.3}
.afix dl{margin:0;display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 14px;font-size:16px}
.afix dt{font-weight:700;color:var(--muted)}.afix dd{margin:0}
@media(max-width:560px){.afix dl{grid-template-columns:1fr}.afix dt{margin-top:6px}}
`;
const laboralLinks = (l) => laborais.filter((o) => o.id !== l.id);
function pageLaboral(l) {
  const canonical = `/${l.id}/`;
  const sector = sectorInfo("empresas").nome;
  const faq = [[l.titulo, l.resposta], ...l.faq];
  const lista = l.id === laborais[0].id;
  const outra = laboralLinks(l)[0];
  const jsonld = [
    faqSchema(faq),
    { "@context": "https://schema.org", "@type": "WebPage", name: l.titulo, url: BASE + canonical, inLanguage: "pt-PT", lastReviewed: l.verificado, dateModified: l.verificado, isBasedOn: l.fontes.map((f) => f.url) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Início", "/"], [sector, "/sector/empresas/"], [l.titulo, canonical]].map(([name, rel], i) => ({ "@type": "ListItem", position: i + 1, name, item: BASE + rel })) },
  ];
  if (lista) jsonld.push({ "@context": "https://schema.org", "@type": "ItemList", name: l.titulo, itemListElement: afixacoes.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.titulo })) });
  const fonteLi = (f) => `<p class="src"><a href="${esc(f.url)}">${esc(f.nome)}</a> · <q>${esc(f.citacao)}</q></p>`;
  const itens = lista ? `<h2>As ${afixacoes.length} afixações da lista da ACT</h2>
<p class="src">Cada fonte legal foi lida no Diário da República a ${fmt(l.verificado)}. Os números e as citações são os do texto oficial.</p>
<ol class="afix">${afixacoes.map((a) => `<li id="${a.id}"><h3>${esc(a.titulo)}</h3><dl>
<dt>Quem</dt><dd>${esc(a.quem)}</dd>
<dt>Quando</dt><dd>${esc(a.quando)}</dd>
<dt>Onde</dt><dd>${esc(a.onde)}</dd>
<dt>Aplica-se</dt><dd>${esc(a.aplica)}</dd>
${a.gravidade ? `<dt>Se faltar</dt><dd>${esc(a.gravidade)}</dd>` : ""}
<dt>Fonte</dt><dd><a href="${esc(a.fonte.url)}">${esc(a.fonte.nome)}</a> · <q>${esc(a.fonte.citacao)}</q> <span class="src">(consultado a ${fmt(l.verificado)})</span>${a.nota ? ` · <a href="${esc(a.nota)}">nota informativa da ACT (PDF)</a>` : ""}${a.pagina ? ` · <a href="${a.pagina}">ver a página sobre o código</a>` : ""}</dd>
</dl></li>`).join("")}</ol>` : l.seccoes.map(([h, ps]) => `<h2>${esc(h)}</h2>${ps.map((p) => `<p>${esc(p)}</p>`).join("")}`).join("");
  const body = `
<p class="crumbs"><a href="/">Início</a> › <a href="/sector/empresas/">${esc(sector)}</a></p>
<div class="cols"><article>
<h1>${esc(l.titulo)}</h1>
<p class="answer">${esc(l.resposta).replace(/(\d{1,2} de [a-zç]+ de \d{4})/, "<strong>$1</strong>")}</p>
<p class="verif">Verificado a ${fmt(l.verificado)} na fonte oficial</p>
<p>${esc(l.intro)}</p>
${itens}
<h2>Fontes</h2>
${l.fontes.map(fonteLi).join("")}
<p>Veja também: <a href="/${outra.id}/">${esc(outra.titulo)}</a>.</p>
<section class="faq"><h2>Perguntas frequentes</h2>${faqHtml(l.faq)}</section>
<p class="src">Informação geral, sem aconselhamento jurídico. Em caso de dúvida, confirme na ACT.</p>
${signupBox(["empresas"], "Receba o alerta grátis")}
</article></div>`;
  return layout({ guia: true, title: `${l.titulo} | ${SITE}`, description: l.descricao, canonical, body, jsonld, ogType: "article", extraCss: LABORAL_CSS, updated: l.verificado });
}

// Company guides have no calendar event or automated deadline reminder.
function pageConformidade(l) {
  const canonical = `/${l.id}/`;
  const sector = sectorInfo("empresas").nome;
  const faq = [[l.titulo, l.resposta], ...l.faq];
  const jsonld = [
    faqSchema(faq),
    { "@context": "https://schema.org", "@type": "WebPage", name: l.titulo, url: BASE + canonical, inLanguage: "pt-PT", lastReviewed: CONF_VERIFICADO, dateModified: CONF_VERIFICADO, isBasedOn: [...new Set(l.fontes.map((f) => f.url))] },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Início", "/"], [sector, "/sector/empresas/"], [l.titulo, canonical]].map(([name, rel], i) => ({ "@type": "ListItem", position: i + 1, name, item: BASE + rel })) },
  ];
  const rel = (l.relacionadas || []).map((id) => conformidade.find((o) => o.id === id)).filter(Boolean);
  const body = `
<p class="crumbs"><a href="/">Início</a> › <a href="/sector/empresas/">${esc(sector)}</a></p>
<div class="cols"><article>
<h1>${esc(l.titulo)}</h1>
<p class="answer">${esc(l.resposta)}</p>
<p class="verif">Verificado a ${fmt(CONF_VERIFICADO)} na fonte oficial</p>
<div class="resumo box"><dl class="kv">
<dt>Quem</dt><dd>${esc(l.quem)}</dd>
<dt>Quando</dt><dd>${esc(l.quando)}</dd>
<dt>Se falhar</dt><dd>${esc(l.consequencia)}</dd>
</dl></div>
<p>${esc(l.intro)}</p>
<h2 id="passos">O que fazer</h2>
<ol>${l.fazer.map((s) => `<li><p>${esc(s)}</p></li>`).join("")}</ol>
<h2 id="fontes">Fontes oficiais</h2>
<p class="src">Consultadas a ${fmt(CONF_VERIFICADO)}.</p>
${l.fontes.map((f) => `<p class="src"><a href="${esc(f.url)}">${esc(f.nome)}</a> · <q>${esc(f.citacao)}</q></p>`).join("")}
<section class="faq" id="perguntas"><h2>Perguntas frequentes</h2>${faqHtml(l.faq)}</section>
<p class="src">Informação geral. Em caso de dúvida, confirme a sua situação junto da entidade competente.</p>
${signupBox(["empresas"], "Receba os prazos das empresas")}
</article>
<aside class="side"><div class="box">
<h2 style="margin-top:0;font-size:19px">Nesta página</h2>
<p><a href="#passos">O que fazer</a></p>
<p><a href="#fontes">Fontes oficiais</a></p>
<p><a href="#perguntas">Perguntas frequentes</a></p>
<h2 style="font-size:19px">Prazos relacionados</h2>
${rel.map((o) => `<p><a href="/${o.id}/">${esc(o.titulo)}</a></p>`).join("")}
<p><a href="/sector/empresas/">Todos os prazos das empresas</a></p>
</div></aside></div>`;
  return layout({ guia: true, title: `${l.titulo} | ${SITE}`, description: l.descricao, canonical, body, jsonld, ogType: "article", updated: CONF_VERIFICADO });
}

function pageSobre(all) {
  const fontes = [...new Map(all.map((p) => [p.fonte_nome || p.entidade, p.fonte_url])).entries()].sort();
  const body = `<p class="crumbs"><a href="/">Início</a></p>
<h1>Método e fontes</h1>
<div class="box" style="max-width:760px">
<p>O datalimite.pt junta, num só sítio, os prazos que mais pessoas e empresas em Portugal precisam de cumprir. Cada prazo tem uma <strong>fonte oficial</strong> (Portal das Finanças, Segurança Social, Diário da República, DGES, DGAE, Ordem dos Advogados, entre outras) e uma citação do texto que fixa a data.</p>
<p>Quando a data de um ano ainda não foi publicada, mas resulta de uma regra legal estável, mostramos a data calculada com um aviso. Quando um prazo termina a um sábado, domingo ou feriado, aplicamos a regra de passagem para o dia útil seguinte e dizemo-lo.</p>
<p>Isto é informação geral. Confirme sempre na fonte oficial e, em caso de dúvida, fale com um contabilista, advogado ou a entidade responsável. Encontrou um erro? <a href="#erro">Diga-nos</a> e corrigimos.</p>
<p>Os dados são abertos (CC BY 4.0): <a href="/prazos.json">prazos.json</a> · <a href="/calendario.ics">calendario.ics</a> · <a href="/llms.txt">llms.txt</a>.</p>
<p>O datalimite.pt é um projeto de ${esc(EDITOR)}.</p>
</div>
<h2 id="erro">Reportar um erro ou sugerir um prazo</h2>
<form class="box" data-feedback style="max-width:760px;display:grid;gap:10px">
<label>O que está errado ou em falta?<br><textarea name="msg" required rows="4" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px"></textarea></label>
<label>Email (opcional, se quiser resposta)<br><input type="email" name="email" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px"></label>
<label class="hp">Website <input name="website" tabindex="-1" autocomplete="off"></label>
<div><button class="btn" type="submit">Enviar</button> <span class="msg" role="status" aria-live="polite"></span></div>
</form>
<h2>Fontes usadas</h2>
<ul>${fontes.map(([n, u]) => `<li><a href="${esc(u)}" rel="noopener">${esc(n)}</a></li>`).join("")}</ul>`;
  return layout({ title: `Método e fontes | ${SITE}`, description: "Como o datalimite.pt verifica cada prazo: fontes oficiais, citação do texto legal e regras de contagem.", canonical: "/sobre/", body,
    jsonld: [{ "@context": "https://schema.org", "@type": "AboutPage", name: "Método e fontes", url: BASE + "/sobre/" }] });
}

function pageCancelar() {
  const body = `<p class="crumbs"><a href="/">Início</a></p><h1>Cancelar o alerta</h1><div class="box" style="max-width:640px">
<p id="cx-txt">Deixa de receber o alerta semanal de prazos do ${SITE}. Pode voltar a inscrever-se quando quiser.</p>
<p><button class="btn" id="cx-btn" type="button">Cancelar a subscrição</button> <span class="msg" id="cx-msg" role="status" aria-live="polite"></span></p>
</div>
<script>(function(){var t=new URLSearchParams(location.search).get('t')||'';var b=document.getElementById('cx-btn'),m=document.getElementById('cx-msg');
var personal=t.startsWith('p-');
if(personal){document.querySelector('h1').textContent='Cancelar lembretes';document.getElementById('cx-txt').textContent='Deixa de receber os lembretes das suas datas pessoais. O alerta semanal mantém-se, se o tiver pedido.'}
if(!t){b.disabled=true;m.textContent='Use a ligação que vem no fundo de cada email.';return}
b.addEventListener('click',function(){b.disabled=true;fetch('/api/unsubscribe?t='+encodeURIComponent(t),{method:'POST'}).then(function(r){return r.json()}).then(function(j){
if(j.ok){document.getElementById('cx-txt').textContent=personal?'Lembretes cancelados. As datas serão eliminadas na primeira manutenção semanal após 30 dias.':'Alerta semanal cancelado. Se tiver lembretes pessoais, estes mantêm-se.';b.style.display='none';m.textContent=''}else{m.textContent=j.error||'Não foi possível cancelar.';b.disabled=false}}).catch(function(){m.textContent='Sem ligação. Tente de novo.';b.disabled=false})})})();</script>`;
  return layout({ title: `Cancelar o alerta | ${SITE}`, description: "Cancelar a subscrição do alerta semanal de prazos.", canonical: "/cancelar/", body, noindex: true });
}

function pageConfirmar() {
  const body = `<p class="crumbs"><a href="/">Início</a></p><h1 id="cf-h">A confirmar o seu email…</h1><div class="box" style="max-width:640px">
<p id="cf-txt" role="status" aria-live="polite">Um momento.</p>
<p><a class="btn" id="cf-btn" href="/proximos/" hidden>Ver os próximos prazos</a></p>
</div>
<script>(function(){var t=new URLSearchParams(location.search).get('t')||'';var h=document.getElementById('cf-h'),x=document.getElementById('cf-txt'),b=document.getElementById('cf-btn');
function fim(a,c){h.textContent=a;x.textContent=c;b.hidden=false}
if(!t){fim('Falta a ligação de confirmação','Use a ligação que vem no email de confirmação do datalimite.pt.');return}
fetch('/api/confirm?t='+encodeURIComponent(t),{method:'POST'}).then(function(r){return r.json()}).then(function(j){
if(j.ok){fim('Email confirmado','Está inscrito. Recebe o alerta de prazos todas as segundas-feiras de manhã; enviámos agora um email de boas-vindas com os próximos prazos. Pode cancelar em qualquer email.');try{navigator.sendBeacon('/api/hit',JSON.stringify({p:'/confirmar/',ev:'confirm'}))}catch(e){}}
else fim('Não foi possível confirmar',j.error||'Esta ligação já não é válida. Peça o alerta de novo na página inicial.')}).catch(function(){fim('Sem ligação','Verifique a ligação à Internet e abra de novo a ligação do email.')})})();</script>`;
  return layout({ title: `Confirmar a inscrição | ${SITE}`, description: "Confirmar o email para receber o alerta semanal de prazos.", canonical: "/confirmar/", body, noindex: true });
}

function pagePrivacidade() {
  const body = `<p class="crumbs"><a href="/">Início</a></p><h1>Privacidade</h1><div class="box" style="max-width:760px">
<p><strong>Responsável:</strong> ${esc(EDITOR)}. Contacto: através do <a href="/sobre/#erro">formulário</a>.</p>
<p><strong>O que guardamos:</strong> se pedir o alerta, guardamos o seu email, os sectores que escolheu, a data do pedido e da confirmação e a origem da inscrição (por exemplo, a página onde se inscreveu). Servem apenas para lhe enviar o alerta semanal de prazos.</p>
<p><strong>Dupla confirmação:</strong> depois do pedido, enviamos um único email com uma ligação de confirmação. Só depois de carregar nela recebe o alerta. Se não confirmar em 30 dias, apagamos o pedido.</p>
<h2 id="datas-pessoais">Datas pessoais</h2>
<p>Se pedir <a href="/as-minhas-datas/">lembretes pessoais</a>, guardamos o email, o pedido e a confirmação, as descrições, datas, repetições, avisos escolhidos e o registo de envios. Usamos estes dados para lhe dar acesso e enviar um só email nos dias com avisos, sem duplicados. Guardamos também o número de pioneiro, quando aplicável. Não escreva nomes de crianças nem dados de saúde.</p>
<p>A ligação de confirmação expira ao fim de 30 minutos. Quem tiver a ligação privada pode gerir as suas datas. A ligação opcional de calendário permite apenas consultá-las. Pode substituir ambas. Se as partilhar, podem ficar cópias fora do nosso serviço.</p>
<p>Conservamos as datas enquanto usar o serviço, até as apagar ou cancelar os lembretes. Após o cancelamento, eliminamo-las na primeira manutenção semanal depois de 30 dias. Se mantiver o alerta semanal, o email continua associado a esse alerta. «Apagar tudo» elimina imediatamente as datas, os registos de envio e a inscrição, incluindo o alerta semanal. Fica apenas a contagem anónima de pioneiros.</p>
<h2>Proteção e direitos</h2>
<p><strong>Proteção contra robôs:</strong> o formulário usa o Cloudflare Turnstile (Cloudflare, Inc.), que analisa sinais técnicos do navegador apenas para distinguir pessoas de robôs; não é usado para publicidade. Não aceitamos endereços de serviços de email temporário.</p>
<p><strong>Base legal:</strong> o seu consentimento, que pode retirar a qualquer momento através da ligação de cancelamento em cada email ou escrevendo-nos. Não vendemos nem cedemos os dados a terceiros. Os emails são enviados através da Brevo (Sendinblue SAS, França, UE), que atua como subcontratante por nossa conta e só recebe o email de destino e o conteúdo da mensagem.</p>
<p><strong>Medição:</strong> contamos visitas de forma agregada (página, origem e campanha), sem cookies e sem guardar o seu IP. Não usamos píxeis de redes sociais. Se um site incorporar o nosso widget, registamos só o nome desse site (o domínio), para sabermos onde os prazos são mostrados; não registamos dados dos visitantes desse site.</p>
<p><strong>Conservação:</strong> enquanto mantiver a inscrição; após cancelar todos os serviços, apagamos o email na primeira manutenção semanal depois de 30 dias.</p>
<p><strong>Direitos:</strong> acesso, retificação, apagamento, oposição e portabilidade, pelo formulário acima (indique o email inscrito). Pode reclamar junto da CNPD (cnpd.pt).</p>
</div>`;
  return layout({ title: `Privacidade | ${SITE}`, description: "Como o datalimite.pt trata os seus dados: alerta semanal e lembretes pessoais, sem cookies nem píxeis.", canonical: "/privacidade/", updated:"2026-12-20", body });
}


const CITACAO = (n) => `Fonte: datalimite.pt (${EDITOR}), ${BASE}/, licença CC BY 4.0. Dados verificados em fontes oficiais; ${n} prazos.`;

function pageIncorporar(all) {
  const sectoresUsados = Object.keys(SECTORES).filter((s) => all.some((p) => p.sectores.includes(s)));
  const snippet = `<div data-datalimite data-sector="empresas" data-n="5"></div>\n<script async src="${BASE}/embed.js"></script>`;
  const jsonld = [{ "@context": "https://schema.org", "@type": "WebPage", name: "Incorporar os próximos prazos no seu site", url: BASE + "/incorporar/", inLanguage: "pt-PT", dateModified: TODAY, publisher: { "@type": "Organization", name: EDITOR, url: BASE } }];
  const body = `
<p class="crumbs"><a href="/">Início</a></p>
<h1>Mostre os próximos prazos no seu site</h1>
<p class="answer">Cole duas linhas de HTML e o seu site passa a mostrar as próximas datas-limite oficiais em Portugal, sempre atualizadas. É grátis e não precisa de registo.</p>
<h2>1. Widget: cole este código</h2>
<p>Escolha o sector (ou apague o atributo <code>data-sector</code> para mostrar todos) e o número de prazos (1 a 15).</p>
<pre class="box" style="overflow:auto;white-space:pre-wrap"><code>${esc(snippet)}</code></pre>
<p class="src">Opções: <code>data-sector</code> = ${sectoresUsados.map((s) => `<code>${s}</code>`).join(", ")} · <code>data-n</code> = 1 a 15 · <code>data-tema</code> = <code>claro</code> ou <code>escuro</code>.</p>
<h2>Pré-visualização</h2>
<div data-datalimite data-sector="empresas" data-n="4"></div>
<script async src="/embed.js"></script>
<p class="src">O widget mostra o nome do prazo, quantos dias faltam e a entidade, e liga à página do prazo no datalimite.pt, onde está a fonte oficial. Não usa cookies e não recolhe dados dos seus visitantes; só regista o nome do seu site (domínio) para sabermos onde aparece.</p>
<h2>2. Calendário: subscrever por sector</h2>
<p>Em Google Calendar, Outlook ou iPhone: adicione o endereço do calendário (“a partir de URL”) e os prazos aparecem com aviso 3 dias antes. Atualiza-se sozinho.</p>
<ul class="list">
<li><a class="item" style="grid-template-columns:1fr auto" href="/calendario.ics"><span><strong class="t">Todos os prazos</strong><p>${BASE}/calendario.ics</p></span><span class="badge">.ics</span></a></li>
${sectoresUsados.map((s) => `<li><a class="item" style="grid-template-columns:1fr auto" href="/sector/${s}/${s}.ics"><span><strong class="t">${esc(sectorInfo(s).nome)}</strong><p>${BASE}/sector/${s}/${s}.ics</p></span><span class="badge">.ics</span></a></li>`).join("")}
</ul>
<h2>3. Dados abertos</h2>
<p>Se preferir construir à sua maneira: <a href="/prazos.json">prazos.json</a> (CC BY 4.0, com CORS aberto, atualizado a ${esc(fmt(TODAY))}). Veja também <a href="/imprensa/">Imprensa e dados</a>.</p>
<h2>4. RSS: próximos prazos na sua newsletter ou automação</h2>
<p>Cada prazo entra no feed 14 dias antes da data. Subscreva o feed geral ou o do seu sector num leitor RSS, numa newsletter interna ou numa ferramenta de automação.</p>
<ul class="list">
<li><a class="item" style="grid-template-columns:1fr auto" href="/feed.xml"><span><strong class="t">Todos os prazos</strong><p>${BASE}/feed.xml</p></span><span class="badge">RSS</span></a></li>
<li><a class="item" style="grid-template-columns:1fr auto" href="/feed.json"><span><strong class="t">Todos os prazos</strong><p>${BASE}/feed.json</p></span><span class="badge">JSON</span></a></li>
${sectoresUsados.map((s) => `<li><a class="item" style="grid-template-columns:1fr auto" href="/sector/${s}/feed.xml"><span><strong class="t">${esc(sectorInfo(s).nome)}</strong><p>${BASE}/sector/${s}/feed.xml</p></span><span class="badge">RSS</span></a></li>`).join("")}
</ul>
<p class="src">É uma ordem, associação, universidade, escola ou órgão de imprensa? Veja <a href="/parcerias/">Parcerias</a>.</p>
<h2>Condições</h2>
<p>Pode usar e republicar os dados, mesmo comercialmente, desde que indique a fonte: <q>${esc(CITACAO(all.length))}</q> O widget já inclui a ligação. A informação é geral; cada página indica a fonte oficial que deve consultar.</p>
<h2>Perguntas frequentes</h2>
<section class="faq">
<details><summary>Quanto custa?</summary><p>Nada. O widget, os calendários e os dados são gratuitos.</p></details>
<details><summary>Tenho de pedir autorização?</summary><p>Não. Só tem de manter a ligação para o datalimite.pt que o widget já traz.</p></details>
<details><summary>Os prazos atualizam-se sozinhos?</summary><p>Sim. O widget lê os dados diretamente do datalimite.pt cada vez que a página abre, e os calendários .ics atualizam-se diariamente.</p></details>
<details><summary>Falta um sector ou um prazo?</summary><p>Diga-nos pelo <a href="/sobre/#erro">formulário</a>.</p></details>
</section>
${signupBox()}`;
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [["Quanto custa?", "Nada. O widget, os calendários e os dados são gratuitos."], ["Tenho de pedir autorização?", "Não. Só tem de manter a ligação para o datalimite.pt que o widget já traz."], ["Os prazos atualizam-se sozinhos?", "Sim. O widget lê os dados diretamente do datalimite.pt cada vez que a página abre, e os calendários .ics atualizam-se diariamente."]].map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return layout({ title: `Incorporar as datas-limite no seu site: widget e calendário grátis | ${SITE}`, description: "Widget grátis com os próximos prazos oficiais em Portugal para o seu site, e calendários .ics por sector para Google Calendar, Outlook e iPhone.", canonical: "/incorporar/", body, jsonld: [...jsonld, faqLd] });
}

function pageImprensa(all) {
  const up = all.filter((p) => p.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima));
  const fontes = new Set(all.map((p) => p.fonte_nome || p.entidade));
  const sectoresUsados = Object.keys(SECTORES).filter((s) => all.some((p) => p.sectores.includes(s)));
  const oc = all.flatMap((p) => p.ocorrencias).sort();
  const jsonld = [
    { "@context": "https://schema.org", "@type": "Dataset", name: "Datas-limite oficiais em Portugal (datalimite.pt)", description: `${all.length} prazos oficiais em Portugal (impostos, Segurança Social, educação, justiça e outros), cada um com data, entidade, quem tem de cumprir, consequência e fonte oficial com citação.`, url: BASE + "/imprensa/", sameAs: BASE + "/", license: "https://creativecommons.org/licenses/by/4.0/", isAccessibleForFree: true, inLanguage: "pt-PT", dateModified: TODAY, keywords: ["datas-limite", "prazos", "Portugal", "impostos", "Segurança Social", "educação"], spatialCoverage: { "@type": "Country", name: "Portugal" }, temporalCoverage: `${oc[0]}/${oc[oc.length - 1]}`, creator: { "@type": "Organization", name: EDITOR, url: BASE }, publisher: { "@type": "Organization", name: EDITOR, url: BASE }, citation: CITACAO(all.length), distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: BASE + "/prazos.json" }, { "@type": "DataDownload", encodingFormat: "text/calendar", contentUrl: BASE + "/calendario.ics" }, { "@type": "DataDownload", encodingFormat: "text/plain", contentUrl: BASE + "/llms-full.txt" }] },
    { "@context": "https://schema.org", "@type": "WebPage", name: "Imprensa e dados abertos", url: BASE + "/imprensa/", inLanguage: "pt-PT", dateModified: TODAY, publisher: { "@type": "Organization", name: EDITOR, url: BASE } },
  ];
  const body = `
<p class="crumbs"><a href="/">Início</a></p>
<h1>Imprensa e dados abertos</h1>
<p class="answer">O datalimite.pt publica, em dados abertos (CC BY 4.0), ${all.length} datas-limite oficiais em Portugal, cada uma com a fonte oficial e a citação do texto que fixa a data. Pode usar, citar e republicar, com indicação da fonte.</p>
<h2>Como citar</h2>
<p class="box"><q>${esc(CITACAO(all.length))}</q></p>
<p class="src">Para uma data concreta, cite a página do prazo (cada uma tem a entidade e a fonte oficial). Exemplo: <a href="/${up[0]?.id || ""}/">${esc(up[0]?.titulo || "")}</a>.</p>
<h2>Descarregar</h2>
<ul>
<li><a href="/prazos.json">prazos.json</a>: todos os prazos, com campos estruturados (data, entidade, quem, como, consequência, fonte, citação). CORS aberto.</li>
<li><a href="/calendario.ics">calendario.ics</a>: calendário completo; por sector em <a href="/incorporar/">Incorporar no seu site</a>.</li>
<li><a href="/llms-full.txt">llms-full.txt</a> e <a href="/llms.txt">llms.txt</a>: versão em texto para assistentes de IA.</li>
</ul>
<h2>O conjunto em números (a ${esc(fmt(TODAY))})</h2>
<dl class="kv">
<dt>Prazos</dt><dd>${all.length}</dd>
<dt>Sectores</dt><dd>${sectoresUsados.length} (${sectoresUsados.map((s) => esc(sectorInfo(s).curto)).join(", ")})</dd>
<dt>Fontes oficiais</dt><dd>${fontes.size}</dd>
<dt>Datas cobertas</dt><dd>${esc(fmt(oc[0]))} a ${esc(fmt(oc[oc.length - 1]))}</dd>
<dt>Licença</dt><dd><a href="https://creativecommons.org/licenses/by/4.0/deed.pt" rel="license noopener">CC BY 4.0</a></dd>
</dl>
<h2>Os próximos prazos</h2>
<ul class="list">${up.slice(0, 6).map((p) => itemRow(p, { upcoming: true })).join("")}</ul>
<h2>Método</h2>
<p>Cada prazo é verificado na fonte oficial (Portal das Finanças, Segurança Social, Diário da República, DGES, DGAE, Ordem dos Advogados e outras) e leva a citação do texto que fixa a data. Quando a data de um ano ainda não foi publicada, mas resulta de uma regra legal estável, aparece com um aviso. Detalhe em <a href="/sobre/">Método e fontes</a>.</p>
<h2>Contacto e correções</h2>
<p>Para pedidos de imprensa, correções ou novos prazos, use o <a href="/sobre/#erro">formulário</a>. O datalimite.pt é um projeto de ${esc(EDITOR)}.</p>`;
  return layout({ title: `Imprensa e dados abertos: datas-limite oficiais em Portugal (CC BY 4.0) | ${SITE}`, description: trunc(`${all.length} datas-limite oficiais em Portugal em dados abertos (CC BY 4.0): JSON, calendário .ics e texto, com a fonte oficial de cada prazo e a frase de citação.`, 158), canonical: "/imprensa/", body, jsonld });
}

// ---------- ics ----------
const icsEsc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
function foldLine(l) { const out = []; let s = l; while (Buffer.byteLength(s) > 74) { let i = 74; while (Buffer.byteLength(s.slice(0, i)) > 74) i--; out.push(s.slice(0, i)); s = " " + s.slice(i); } out.push(s); return out.join("\r\n"); }
function ics(name, items) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//datalimite.pt//prazos//PT", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsEsc(name)}`, "X-WR-TIMEZONE:Europe/Lisbon", "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D"];
  for (const p of items) for (const o of p.ocorrencias) {
    const stamp = (p._file === "bolsas.json" ? p.verificado : TODAY).replace(/-/g, "") + "T000000Z";
    const ds = o.replace(/-/g, ""); const next = new Date(d(o).getTime() + 86400000).toISOString().slice(0, 10).replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${p.id}-${o}@datalimite.pt`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ds}`, `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${icsEsc("⏰ " + p.titulo + " (data limite)")}`, `DESCRIPTION:${icsEsc(`${p.avisos_ics?.[o] ?? p.resumo}\nFonte: ${p.fonte_url}\n${BASE}/${p.id}/`)}`, `URL:${BASE}/${p.id}/`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(p.titulo)}`, "TRIGGER:-P3D", "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

// ---------- feeds RSS/JSON ----------
// 1 item por próxima ocorrência futura (máx. 50), ordenado por data.
// pubDate = prazo menos 14 dias (janela de aviso); guid estável id+data.
// Links com utm_source=rss para medir no /api/hit existente (cookieless).
function feedItens(pub, sector) {
  const out = [];
  for (const p of pub) {
    if (sector && !(p.sectores || []).includes(sector)) continue;
    const fut = (p.ocorrencias || []).filter((o) => o >= TODAY);
    if (fut.length) out.push([fut[0], p]);
  }
  return out.sort((a, b) => a[0].localeCompare(b[0]) || a[1].titulo.localeCompare(b[1].titulo)).slice(0, 50);
}
const feedUtm = (sector) => `utm_source=rss&utm_medium=feed&utm_campaign=${sector || "todos"}`;
const rfc822 = (iso) => new Date(iso + "T00:00:00Z").toUTCString();
const menos14 = (iso) => new Date(d(iso).getTime() - 14 * 86400000).toISOString().slice(0, 10);
function rssFeed(pub, sector) {
  const titulo = "datalimite.pt — próximos prazos" + (sector ? ` · ${sectorInfo(sector).nome}` : " em Portugal");
  const link = sector ? `${BASE}/sector/${sector}/` : `${BASE}/proximos/`;
  const selfUrl = sector ? `${BASE}/sector/${sector}/feed.xml` : `${BASE}/feed.xml`;
  const its = feedItens(pub, sector).map(([dataIso, p]) => {
    // data absoluta (nunca "Faltam N dias"): o texto do feed não pode envelhecer entre builds
    const dataPt = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d(dataIso));
    const desc = `${p.resposta || ""} Data-limite: ${dataPt}. Entidade: ${p.entidade || ""}. Quem: ${p.quem || ""} Consequência: ${p.consequencia || ""} Fonte oficial: ${p.fonte_nome || ""} — ${p.fonte_url || ""}`;
    return `  <item>
   <title>${esc(p.titulo)} — ${dataIso}</title>
   <link>${esc(p.url + "?" + feedUtm(sector))}</link>
   <guid isPermaLink="false">${p.id}-${dataIso}@datalimite.pt</guid>
   <pubDate>${rfc822(menos14(dataIso))}</pubDate>
   <description>${esc(desc)}</description>
   <category>${esc(p.entidade || "")}</category>
  </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
 <channel>
  <title>${esc(titulo)}</title>
  <link>${link}</link>
  <atom:link href="${selfUrl}" rel="self" type="application/rss+xml"/>
  <description>Datas-limite oficiais em Portugal, com fonte oficial. Cada item entra no feed 14 dias antes do prazo. Dados CC BY 4.0, fonte: datalimite.pt.</description>
  <language>pt-PT</language>
  <lastBuildDate>${rfc822(TODAY)}</lastBuildDate>
${its.join("\n")}
 </channel>
</rss>
`;
}
function jsonFeed(pub) {
  return JSON.stringify({
    version: "https://jsonfeed.org/version/1.1",
    title: "datalimite.pt — próximos prazos em Portugal",
    home_page_url: `${BASE}/proximos/`, feed_url: `${BASE}/feed.json`,
    language: "pt-PT",
    items: feedItens(pub, null).map(([dataIso, p]) => ({
      id: `${p.id}-${dataIso}`, url: `${p.url}?${feedUtm(null)}`,
      title: `${p.titulo} — ${dataIso}`,
      content_text: `${p.fecho_meia_noite ? `Último dia para submeter: ${fmt(dataIso)}. ` : ""}${p.resposta || ""} Entidade: ${p.entidade || ""}. Fonte oficial: ${p.fonte_url || ""}`,
      date_published: menos14(dataIso) + "T08:30:00+00:00",
      tags: p.sectores || [],
    })),
  }, null, 1);
}

// ---------- calendários em PDF (pré-visualização, noindex) ----------
function pageCalendariosPdf({ forense, fiscal, atualizado }) {
  const kb = (b) => Math.max(1, Math.round(b / 1024)) + " KB";
  const card = (href, titulo, texto, tam) => `<div class="card"><h2>${titulo}</h2><p>${texto}</p><p style="margin-top:12px"><a class="btn" href="${href}" download>Descarregar o PDF <span style="white-space:nowrap">(${kb(tam)})</span></a></p></div>`;
  const body = `<p class="crumbs"><a href="/">Início</a></p>
<h1>Calendários de 2027 em PDF</h1>
<p class="lead">Duas folhas A4 para imprimir, afixar e partilhar. Descarga direta: sem formulário, sem registo e sem email.</p>
<div class="grid3">
${card("/calendario-forense-2027.pdf", "Calendário forense 2027", "Férias judiciais, feriados nacionais e a regra de contagem de prazos processuais, com o calendário do ano.", forense)}
${card("/calendario-fiscal-2027.pdf", "Calendário fiscal 2027", "Empresas e independentes: todas as datas-limite do ano numa página, com a ligação de cada prazo.", fiscal)}
</div>
<p class="src">Datas verificadas a ${esc(fmt(atualizado))}. Geradas a partir de <a href="/prazos.json">prazos.json</a>, a mesma fonte do site, por isso nunca diferem das datas das páginas. Licença <a href="https://creativecommons.org/licenses/by/4.0/deed.pt" rel="license noopener">CC BY 4.0</a>: pode copiar, distribuir e adaptar, com indicação de «datalimite.pt».</p>`;
  return layout({ title: `Calendários 2027 em PDF: forense e fiscal | ${SITE}`, description: "Calendário forense 2027 e calendário fiscal 2027 em PDF de uma página, a partir dos prazos verificados do datalimite.pt.", canonical: "/calendarios-pdf/", body, noindex: true, updated: atualizado });
}

// ---------- calendário escolar 2026/27 ----------
const ESCOLAR_CSS = `
.tw{overflow-x:auto;margin:12px 0 8px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.tw:focus-visible{outline:3px solid var(--red);outline-offset:2px}
table.cal-esc{border-collapse:collapse;width:100%;min-width:640px;font-size:15px}
table.cal-esc caption{text-align:left;font-weight:700;padding:12px 14px 4px;font-size:16px}
table.cal-esc th,table.cal-esc td{padding:9px 14px;text-align:left;vertical-align:top;border-top:1px solid var(--line)}
table.cal-esc thead th{border-top:0;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;background:#F4F2EC}
table.cal-esc tbody th{font-weight:700;min-width:190px}
table.cal-esc td:nth-child(2){min-width:240px}
table.cal-esc th small{display:block;color:var(--muted);font-size:13px;font-weight:400}
table.cal-esc tr.int{background:#FCEBD7}
table.cal-esc td small{display:block;color:var(--muted);font-size:13px}
.acoes{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0 6px}
`;
const SEM_DIA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const escTime = (iso) => `<time datetime="${iso}">${esc(fmt(iso))}</time>`;
function escQuando(l) {
  const a = l.data_inicio, b = l.data_fim;
  if (!b) return `${escTime(a)}<small>${SEM_DIA[d(a).getUTCDay()]}</small>`;
  return `${l.janela ? "entre " : ""}${escTime(a)} ${l.janela ? "e" : "a"} ${escTime(b)}<small>${SEM_DIA[d(a).getUTCDay()]} a ${SEM_DIA[d(b).getUTCDay()]}${l.janela ? ", a escola escolhe o dia" : ""}</small>`;
}
function escTabela(dados, grupos, legenda, comDetalhe = false) {
  const linhas = dados.linhas.filter((l) => grupos.includes(l.grupo)).sort((x, y) => x.data_inicio.localeCompare(y.data_inicio) || (x.data_fim || x.data_inicio).localeCompare(y.data_fim || y.data_inicio));
  const rows = linhas.map((l) => `<tr${l.grupo === "interrupcoes" ? ' class="int"' : ""} id="${esc(l.id)}"><th scope="row">${escQuando(l)}</th><td>${esc(l.rotulo)}<small>${esc(l.ambito)}</small>${comDetalhe && l.detalhe ? `<small>${esc(l.detalhe)}</small>` : ""}</td><td>${esc(l.artigo)}</td><td><a href="${esc(l.fonte_url)}" rel="noopener">Diário da República</a></td><td>${escTime(l.lido_em)}</td></tr>`).join("\n");
  return `<div class="tw" role="region" aria-label="${esc(legenda)}" tabindex="0"><table class="cal-esc"><caption>${esc(legenda)}</caption><thead><tr><th scope="col">Quando</th><th scope="col">O quê</th><th scope="col">Artigo</th><th scope="col">Fonte oficial</th><th scope="col">Lido em</th></tr></thead><tbody>
${rows}
</tbody></table></div>`;
}
function pageCalendarioEscolar({ dados, pdfKb, atualizado }) {
  const L = (id) => dados.linhas.find((l) => l.id === id);
  const kb = (b) => Math.max(1, Math.round(b / 1024)) + " KB";
  const r = (id) => { const l = L(id); if (!l.data_fim) return fmt(l.data_inicio); return l.data_inicio.slice(0, 7) === l.data_fim.slice(0, 7) ? `${+l.data_inicio.slice(8)} a ${fmt(l.data_fim)}` : `${fmtSemAno(l.data_inicio)} a ${fmt(l.data_fim)}`; };
  const resposta = `O 2.º período começa a <strong>${fmt(L("p2-inicio").data_inicio)}</strong> e termina a <strong>${fmt(L("p2-fim").data_inicio)}</strong>. A interrupção do Carnaval é de <strong>${r("int-carnaval")}</strong> e a da Páscoa de <strong>${r("int-pascoa")}</strong>. O ano letivo acaba a ${fmt(L("fim-9-11-12").data_inicio)} (9.º, 11.º e 12.º anos), ${fmt(L("fim-5-8-10").data_inicio)} (5.º, 6.º, 7.º, 8.º e 10.º anos) e ${fmt(L("fim-pre-1ciclo").data_inicio)} (pré-escolar e 1.º ciclo). Datas das escolas públicas do continente.`;
  const natal = L("int-natal");
  const A = dados.atos;
  const faq = [
    ["Quando é a interrupção do Natal de 2026?", `De ${r("int-natal")}, nas escolas públicas do continente. As aulas do 2.º período recomeçam a ${fmt(L("p2-inicio").data_inicio)}.`],
    ["Há aulas no Carnaval de 2027?", `Não nas escolas públicas do continente: a interrupção é de ${r("int-carnaval")}. Cada escola pode usar até dois dias da interrupção da Páscoa noutras datas (n.º 2.3 do despacho).`],
    ["Quando começam as férias da Páscoa de 2027?", `A interrupção da Páscoa é de ${r("int-pascoa")} e o 3.º período começa a ${fmt(L("p3-inicio").data_inicio)}.`],
    ["Este calendário vale para escolas privadas e para os Açores e a Madeira?", "Não. O despacho aplica-se às escolas públicas e aos estabelecimentos particulares de ensino especial. Os Açores e a Madeira têm calendário próprio, e as escolas particulares e cooperativas seguem o que publicam, por isso confirme com a escola."],
  ];
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const body = `<p class="crumbs"><a href="/">Início</a> › <a href="/sector/escolas/">Escolas</a></p>
<h1>Calendário escolar 2026/27: períodos, interrupções e exames</h1>
<p class="answer">${resposta}</p>
<p class="verif"><span>Datas lidas no Diário da República a ${esc(fmt(dados.lido_em))}: <a href="${esc(A.calendario.url)}" rel="noopener">Despacho n.º 8368/2024</a> (alterado pelo <a href="${esc(A.alteracao_2026.url)}" rel="noopener">Despacho n.º 10430/2026</a>) e <a href="${esc(A.exames.url)}" rel="noopener">Despacho n.º 15113-A/2026</a> para os exames.</span></p>
<p class="acoes"><a class="btn" href="/calendario-escolar-2026-27.pdf" download>Descarregar o PDF de 1 página <span style="white-space:nowrap">(${kb(pdfKb)})</span></a> <a class="btn ghost" href="/calendario-escolar-2026-27.ics" download>Adicionar ao calendário (.ics)</a></p>
<h2>Períodos letivos e interrupções</h2>
<p>Para a educação pré-escolar e os ensinos básico e secundário públicos do continente. As interrupções chamam-se 1.ª, 2.ª e 3.ª no despacho (Anexo II); Natal, Carnaval e Páscoa são os nomes comuns. A linha a cor é uma interrupção das atividades letivas.</p>
${escTabela(dados, ["periodos", "interrupcoes"], "Períodos letivos e interrupções de 2026/27, escolas públicas do continente")}
<p class="note">As escolas podem usar até dois dias da 3.ª interrupção (Páscoa) para fixar outros períodos de interrupção, e as avaliações de fim de período são fixadas por cada escola (n.os 2.3 e 2.5). Confirme no seu agrupamento.</p>
<h2>Provas e exames de 2026/27</h2>
<p>O calendário da avaliação externa não está no despacho do calendário escolar (n.º 6): foi fixado à parte, no Despacho n.º 15113-A/2026, de 14 de dezembro, publicado a ${esc(fmt("2026-12-15"))}.</p>
${escTabela(dados, ["exames"], "Provas e exames nacionais de 2026/27 (1.ª e 2.ª fases)", true)}
<h2>O que muda nas escolas particulares e nas regiões autónomas</h2>
<ul>
<li><strong>Escolas particulares de ensino especial</strong> (cooperativas e associações de pais com acordo com o ministério): têm o seu quadro no mesmo despacho, Anexos III e IV (tabela abaixo).</li>
<li><strong>Outras escolas particulares e cooperativas do continente:</strong> o despacho não lhes fixa datas. Siga o calendário que a escola publica.</li>
<li><strong>Açores:</strong> calendário próprio, <a href="${esc(dados.regioes[0].url)}" rel="noopener">${esc(dados.regioes[0].ato)}</a>.</li>
<li><strong>Madeira:</strong> calendário próprio, <a href="${esc(dados.regioes[1].url)}" rel="noopener">${esc(dados.regioes[1].ato)}</a>.</li>
</ul>
${escTabela(dados, ["especial"], "Calendário de 2026/27 dos estabelecimentos particulares de ensino especial")}
<h2>Perguntas frequentes</h2>
<div class="faq">${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
<p>Nas interrupções, ideias para fazer em casa: <a href="https://parentclasses.org/blog/experiencias-cientificas-para-criancas/?utm_source=datalimite&amp;utm_medium=ponte&amp;utm_campaign=calendario-escolar" rel="noopener">15 experiências científicas para crianças</a>.</p>
<p class="src">Dados abertos (CC BY 4.0), uma linha por data com artigo, ligação ao Diário da República e data de leitura: <a href="/calendario-escolar-2026-27.json">calendario-escolar-2026-27.json</a>. Atualizado a ${esc(fmt(atualizado))}. Viu uma diferença para o que a sua escola diz? <a href="/sobre/#erro">Diga-nos</a>.</p>`;
  return layout({ title: `Calendário escolar 2026/27: datas oficiais, PDF e calendário .ics | ${SITE}`, description: "Calendário escolar 2026/27 com períodos, férias e exames. Consulte as datas no Diário da República ou descarregue o PDF e o ficheiro .ics.", canonical: "/calendario-escolar-2026-27/", body, jsonld: [faqLd], noindex: PREVIA_ESCOLAR, updated: atualizado, extraCss: ESCOLAR_CSS });
}

// ---------- escrita ----------
function write(rel, content) { const f = path.join(DIST, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); }

function main() {
  const { all, problems } = load();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, "static"), DIST, { recursive: true });
  const urls = ["/", HUB];
  write(HUB.slice(1) + "index.html", pageHub(all));
  const editorial = all.filter(p => p._file !== "bolsas.json");
  write("index.html", pageHome(all));
  for (const p of all) { write(`${p.id}/index.html`, pagePrazo(p, editorial, all)); write(`${p.id}/${p.id}.ics`, ics(p.titulo, [p])); urls.push(`/${p.id}/`); }
  for (const g of guias) {
    if (fs.existsSync(path.join(DIST, g.id)) || !/^[a-z0-9-]+$/.test(g.id) ||
        !all.some(p => p.id === g.prazo && p.sectores.includes(g.sector)) ||
        !isISO(g.verificado) || !g.fontes[0]?.[2] || !g.fontes.every(([, url]) => url.startsWith("https://"))) {
      throw new Error("Guia inválido ou duplicado: " + g.id);
    }
    write(`${g.id}/index.html`, pageGuia(g, editorial));
    urls.push(`/${g.id}/`);
  }
  for (const l of conformidade) {
    if (fs.existsSync(path.join(DIST, l.id)) || !/^[a-z0-9-]+$/.test(l.id) || !l.fontes.length || !l.fontes.every((f) => f.url.startsWith("https://"))) throw new Error("Invalid or duplicate compliance guide: " + l.id);
    write(`${l.id}/index.html`, pageConformidade(l));
    urls.push(`/${l.id}/`);
  }
  for (const l of laborais) {
    if (fs.existsSync(path.join(DIST, l.id)) || !/^[a-z0-9-]+$/.test(l.id) || !isISO(l.verificado) || !l.fontes.length || !l.fontes.every((f) => f.url.startsWith("https://"))) throw new Error("Página laboral inválida ou duplicada: " + l.id);
    write(`${l.id}/index.html`, pageLaboral(l));
    urls.push(`/${l.id}/`);
  }
  const sectoresUsados = Object.keys(SECTORES).filter((s) => all.some((p) => p.sectores.includes(s)));
  for (const extra of new Set(all.flatMap((p) => p.sectores))) if (!sectoresUsados.includes(extra)) sectoresUsados.push(extra);
  for (const s of sectoresUsados) {
    const lista = all.filter((p) => p.sectores.includes(s)); const si = sectorInfo(s);
    write(`sector/${s}/index.html`, pageLista({ titulo: `Prazos para ${si.nome.toLowerCase()} 2027: todas as datas-limite`, h1: `Datas-limite para ${si.nome.toLowerCase()}`, intro: `${si.desc} ${lista.length} prazos, do mais próximo para o mais distante, com a fonte oficial de cada um.`, lista, canonical: `/sector/${s}/`, sector: s, extraHtml: s === "empresas" ? `<h2>Conformidade das empresas em 2027</h2><ul>${conformidade.map((l) => `<li><a href="/${l.id}/">${esc(l.titulo)}</a></li>`).join("")}</ul>` + `<h2>Obrigações laborais das empresas</h2><ul>${laborais.map((l) => `<li><a href="/${l.id}/">${esc(l.titulo)}</a></li>`).join("")}</ul>` : "" }));
    write(`sector/${s}/${s}.ics`, ics(`datalimite.pt — ${si.nome}`, lista)); urls.push(`/sector/${s}/`);
  }
  write("sectores/index.html", layout({ title: `Prazos por sector | ${SITE}`, description: "Escolha o seu sector e veja todas as datas-limite que lhe dizem respeito.", canonical: "/sectores/",
    jsonld: [{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Prazos por sector", url: BASE + "/sectores/" }], body: `<p class="crumbs"><a href="/">Início</a></p><h1>Prazos por sector</h1><div class="grid3">${sectoresUsados.map((s) => `<a class="card" href="/sector/${s}/"><h2>${esc(sectorInfo(s).nome)}</h2><p>${all.filter((p) => p.sectores.includes(s)).length} prazos</p></a>`).join("")}</div>${signupBox()}` }));
  urls.push("/sectores/");
  write("proximos/index.html", pageLista({ titulo: "Próximos prazos em Portugal: as datas-limite dos próximos meses", h1: "Próximas datas-limite", intro: "Todos os prazos por ordem de data, com quantos dias faltam. A lista atualiza-se sozinha.", lista: all.filter(p => p.proxima), canonical: "/proximos/" }));
  urls.push("/proximos/");
  const meses = new Map();
  for (const p of all) for (const o of p.ocorrencias) if (o >= TODAY.slice(0, 7)) { const k = o.slice(0, 7); if (!meses.has(k)) meses.set(k, new Set()); meses.get(k).add(p); }
  for (const [k, set] of [...meses.entries()].sort()) {
    const [y, m] = k.split("-"); const nome = `${MESES[+m - 1]} de ${y}`;
    const lista = [...set].map((p) => ({ ...p, ocorrencias: p.ocorrencias.filter((o) => o.startsWith(k)), proxima: p.ocorrencias.find((o) => o.startsWith(k) && o >= TODAY) }));
    write(`${y}/${m}/index.html`, pageLista({ titulo: `Prazos de ${nome}: calendário de datas-limite`, h1: `Prazos de ${nome}`, intro: `As datas-limite de ${nome} em Portugal: impostos, Segurança Social, educação, justiça e outros.`, lista, canonical: `/${y}/${m}/` }));
    urls.push(`/${y}/${m}/`);
  }
  if (PAGAMENTOS_ABERTO) { const pagUrls = paginasPagamentos({ layout, write, esc, BASE, TODAY, ROOT, fmt, diaSemana, signupBox, noindex: PAGAMENTOS_PREVIEW }); if (!PAGAMENTOS_PREVIEW) urls.push(...pagUrls); }
  write("sobre/index.html", pageSobre(all)); urls.push("/sobre/");
  // Historical builds keep the dated citation and press statistics as of BUILD_DATE.
  const snapshot = all.filter(p => p._file !== "bolsas.json" || p.verificado <= TODAY);
  write("incorporar/index.html", pageIncorporar(snapshot)); urls.push("/incorporar/");
  write("imprensa/index.html", pageImprensa(snapshot)); urls.push("/imprensa/");
  write("as-minhas-datas/index.html",layout({
    title: "As minhas datas | datalimite.pt", canonical: "/as-minhas-datas/", noindex:true,
    description:"Guarde datas pessoais e receba lembretes por email, sem instalar uma aplicação.",
    body: fs.readFileSync(path.join(ROOT,"personal.html"), "utf8").replace("__TSK__", TURNSTILE_SITEKEY),
    updated:"2026-12-20"
  }));
  // Avisos abertos (Portugal 2030): publicada (job 2367); AVISOS_ABERTOS=0 desliga.
  if (process.env.AVISOS_ABERTOS !== "0") { write(AVISOS.slice(1) + "index.html", pageAvisos({ dados: carregarAvisos(ROOT), layout, esc, fmt, d, diasAte, MESES_CURTOS, signupBox, BASE, SITE })); urls.push(AVISOS); }
  write("privacidade/index.html", pagePrivacidade());
  write("cancelar/index.html", pageCancelar());
  write("confirmar/index.html", pageConfirmar());
  write("calendario.ics", ics("datalimite.pt — todos os prazos", all));
  const pub = all.map(p => {
    const item = { ...p, url: `${BASE}/${p.id}/` };
    delete item._file;
    delete item.descricoes;
    return item;
  });
  const atualizado = [TODAY, checked, ...pub.map(p => p.verificado || "")].sort().pop();
  write("prazos.json", JSON.stringify({ fonte: BASE, licenca: "CC BY 4.0", atualizado, total: pub.length, prazos: pub }, null, 1));
  if (CALENDARIOS_PDF) {
    // PDF A4 de 1 página a partir da mesma lista de prazos.json. A página é noindex e fica fora do sitemap.
    const cal = gerarCalendarios({ prazos: pub, base: BASE, atualizado });
    write("calendario-forense-2027.pdf", cal.forense.pdf);
    write("calendario-fiscal-2027.pdf", cal.fiscal.pdf);
    write("calendarios-pdf/index.html", pageCalendariosPdf({ forense: cal.forense.pdf.length, fiscal: cal.fiscal.pdf.length, atualizado }));
  }
  if (CALENDARIO_ESCOLAR) {
    // Dados em calendario-escolar.json (Diário da República). O HTML, o PDF e o .ics usam as mesmas datas.
    const dados = carregarEscolar();
    const cal = gerarEscolar({ dados, base: BASE, atualizado: dados.verificado });
    write("calendario-escolar-2026-27.pdf", cal.pdf);
    write("calendario-escolar-2026-27.ics", icsEscolar(dados, BASE));
    write("calendario-escolar-2026-27.json", JSON.stringify(dados, null, 1));
    write("calendario-escolar-2026-27/index.html", pageCalendarioEscolar({ dados, pdfKb: cal.pdf.length, atualizado: dados.verificado }));
  }
  write("feed.xml", rssFeed(pub, null));
  write("feed.json", jsonFeed(pub));
  for (const s of sectoresUsados) write(`sector/${s}/feed.xml`, rssFeed(pub, s));
  urls.push("/parcerias/");
  // Data da alteração publicada ou da fonte apresentada na página, quando conhecida.
  const latestDate = (...dates) => dates.filter(date => isISO(date) && date <= TODAY).sort().at(-1);
  // Uma reconfirmação sem alterações muda lastReviewed, mas mantém a data editorial.
  const modified = new Map(all.map(p => {
    const url = `/${p.id}/`;
    return [url, latestDate(p.atualizado, editorialLastmod[url] || p.verificado)];
  }));
  for (const g of guias) modified.set(`/${g.id}/`, g.verificado);
  for (const l of conformidade) modified.set(`/${l.id}/`, CONF_VERIFICADO);
  modified.set(HUB, checked);
  for (const [url, snippet] of Object.entries(snippets)) {
    if (snippet.reviewed) modified.set(url, latestDate(modified.get(url), snippet.reviewed));
  }
  if (CALENDARIO_ESCOLAR && !PREVIA_ESCOLAR) {
    const url = "/calendario-escolar-2026-27/";
    urls.push(url);
    modified.set(url, carregarEscolar().verificado);
  }
  calendars({layout,write,urls,modified,esc,all});
  licencaParental({ layout, write, urls, modified, esc, signupBox, preview: PREVIEW, base: BASE });
  const headersOut = [];
  alojamentoLocal({ layout, write, urls, modified, esc, ics, signupBox, faqSchema, faqHtml, all, BASE, TODAY, headersOut });
  if (PRAZO_JUDICIAL) ferramentaPrazo({
    layout, write, urls, modified, esc, all, ROOT, noindex: PREVIA_PRAZO,
    cities: JSON.parse(fs.readFileSync(path.join(ROOT, "municipios.json"), "utf8")),
  });
  const enHeaders = [];
  imigrantesEn({ layout, write, urls, modified, esc, faqSchema, faqHtml, all, BASE, TODAY, headersOut: enHeaders });
  // T05 (sim do Nuno a 27/12/2026): as duas páginas de pacote saem por omissão, noindex sempre e fora do sitemap e do menu.
  // MIRR_PACOTES=0 desliga-as sem reverter o código; MIRR_PACOTES=previa para prévias.
  const MIRR_PACOTES = process.env.MIRR_PACOTES ?? "publico";
  if (MIRR_PACOTES !== "0") mirrPacotes({ modo: MIRR_PACOTES, layout, write, urls, esc, fmt, SITE, sitekey: TURNSTILE_SITEKEY });
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => {
    const date = latestDate(editorialLastmod[url], modified.get(url));
    return `<url><loc>${BASE}${url}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`;
  }).join("\n")}\n</urlset>\n`);
  write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /confirmar/\nDisallow: /cancelar/\n\n# Assistentes e motores de IA são bem-vindos\nUser-agent: GPTBot\nAllow: /\nUser-agent: OAI-SearchBot\nAllow: /\nUser-agent: ChatGPT-User\nAllow: /\nUser-agent: ClaudeBot\nAllow: /\nUser-agent: Claude-SearchBot\nAllow: /\nUser-agent: PerplexityBot\nAllow: /\nUser-agent: Google-Extended\nAllow: /\nUser-agent: Applebot-Extended\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
  const up = all.filter((p) => p.proxima).sort((a, b) => a.proxima.localeCompare(b.proxima));
  write("llms.txt", `# datalimite.pt\n\n> Datas-limite oficiais em Portugal (impostos, Segurança Social, educação, justiça e outros), cada uma com a fonte oficial. Atualizado a ${TODAY}. Dados abertos CC BY 4.0: ${BASE}/prazos.json\n\nQuando citar, indique a data, a entidade e a fonte oficial ligada em cada página.\n\n## Próximos prazos\n\n${up.map((p) => `- [${p.titulo}](${BASE}/${p.id}/): ${fmt(p.proxima)} — ${p.entidade}. ${p.resumo}`).join("\n")}\n\n## Sectores\n\n${sectoresUsados.map((s) => `- [${sectorInfo(s).nome}](${BASE}/sector/${s}/)`).join("\n")}\n\n## Outros\n\n- [Método e fontes](${BASE}/sobre/)\n- [Todos os prazos em JSON](${BASE}/prazos.json)\n- [Calendário .ics](${BASE}/calendario.ics)\n- [Imprensa e dados abertos (como citar)](${BASE}/imprensa/)\n- [Incorporar os prazos no seu site](${BASE}/incorporar/)
- [Licença parental 2027: quantos dias e quanto recebo (simulador)](${BASE}/licenca-parental-2027/)
- [Parcerias](${BASE}/parcerias/)
- [RSS dos próximos prazos](${BASE}/feed.xml)
`);
  write("llms-full.txt", `# datalimite.pt — todos os prazos (${TODAY})\n\n` + all.map((p) => `## ${p.titulo}\n\nURL: ${BASE}/${p.id}/\nDatas: ${p.ocorrencias.map(fmt).join("; ") || p.regra || "regra"}\n${p.data_inicio ? `Abre: ${fmt(p.data_inicio)}\n` : ""}${p.verificado ? `Verificado: ${p.verificado}\n` : ""}Entidade: ${p.entidade}\nPara: ${p.sectores.join(", ")}\nResumo: ${p.resumo}\n${p.quem ? `Quem: ${p.quem}\n` : ""}${p.como ? `Como: ${p.como}\n` : ""}${p.consequencia ? `Se falhar: ${p.consequencia}\n` : ""}Fonte: ${p.fonte_nome} — ${p.fonte_url}${p.citacao ? `\nCitação: «${p.citacao}»` : ""}\n`).join("\n"));
  const prazoHeaders = PRAZO_JUDICIAL
    ? (PREVIA_PRAZO ? "/contar-prazo-judicial/*\n  X-Robots-Tag: noindex\n" : "") +
      "/contar-prazo-judicial/*.mjs\n  Content-Type: text/javascript; charset=utf-8\n"
    : "";
  write("_headers", `/*\n${PREVIEW ? "  X-Robots-Tag: noindex\n" : ""}  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: interest-cohort=()\n/*.ics\n  Content-Type: text/calendar; charset=utf-8\n  Cache-Control: public, max-age=3600\n/prazos.json\n  Access-Control-Allow-Origin: *\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n  Access-Control-Allow-Origin: *\n/embed.js\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=3600\n  Content-Type: text/javascript; charset=utf-8\n/llms*.txt\n  Content-Type: text/plain; charset=utf-8\n/feed.xml\n  Content-Type: application/rss+xml; charset=utf-8\n  Cache-Control: public, max-age=3600\n  Access-Control-Allow-Origin: *\n/feed.json\n  Content-Type: application/feed+json; charset=utf-8\n  Cache-Control: public, max-age=3600\n  Access-Control-Allow-Origin: *\n/sector/*/feed.xml\n  Content-Type: application/rss+xml; charset=utf-8\n  Cache-Control: public, max-age=3600\n  Access-Control-Allow-Origin: *\n${CALENDARIOS_PDF ? "/calendario-*-2027.pdf\n  Content-Type: application/pdf\n  Cache-Control: public, max-age=3600\n  X-Robots-Tag: noindex\n" : ""}${PREVIA_ESCOLAR ? "/calendario-escolar-2026-27.pdf\n  Content-Type: application/pdf\n  Cache-Control: public, max-age=3600\n  X-Robots-Tag: noindex\n/calendario-escolar-2026-27.json\n  Access-Control-Allow-Origin: *\n  X-Robots-Tag: noindex\n/calendario-escolar-2026-27.ics\n  X-Robots-Tag: noindex\n" : CALENDARIO_ESCOLAR ? "/calendario-escolar-2026-27.pdf\n  Content-Type: application/pdf\n  Cache-Control: public, max-age=3600\n/calendario-escolar-2026-27.json\n  Access-Control-Allow-Origin: *\n" : ""}${prazoHeaders}${MIRR_PACOTES !== "0" ? cabecalhosT05() : ""}`);
  if (enHeaders.length) fs.appendFileSync(path.join(DIST, "_headers"), "\n" + enHeaders.join("\n"));
  if (headersOut.length) fs.appendFileSync(path.join(DIST, "_headers"), "\n" + headersOut.join("\n"));
  if (PAGAMENTOS_ABERTO && PAGAMENTOS_PREVIEW) fs.appendFileSync(path.join(DIST, "_headers"), `\n${HUB_PAG}*\n  X-Robots-Tag: noindex\n`);
  write("404.html", layout({ title: `Página não encontrada | ${SITE}`, description: "Página não encontrada.", canonical: "/404", noindex: true, body: `<h1>Esta página não existe</h1><p>Veja os <a href="/proximos/">próximos prazos</a> ou procure por <a href="/sectores/">sector</a>.</p>` }));
  console.log(`OK: ${all.length} prazos, ${urls.length} URLs no sitemap. Base ${BASE}. Hoje ${TODAY}.`);
  if (problems.length) { console.log(`Rejeitados (${problems.length}):`); problems.forEach((x) => console.log("  - " + x)); }
}
main();
