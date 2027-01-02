// datalimite.pt — página «Avisos abertos com prazo de candidatura» (Portugal 2030).
// Gerada no build a partir de avisos/avisos.json (ver avisos.mjs e scripts/atualizar-avisos.mjs).
// Publicada (decisão n.º 18, job 2367): escreve-se sempre (AVISOS_ABERTOS=0 desliga), indexável e no sitemap.
// Só lista avisos cujo fecho ainda não passou à data do build (BUILD_DATE), para não mostrar avisos já fechados.
import fs from "node:fs";
import path from "node:path";
import { BENEFICIARIOS } from "./avisos.mjs";

export const CAMINHO = "/avisos-abertos/";

const FUNDOS = {
  "Fundo Europeu de Desenvolvimento Regional": "FEDER",
  "Fundo Social Europeu Mais": "FSE+",
  "Fundo de Coesão": "Fundo de Coesão",
  "Fundo Europeu dos Assuntos Marítimos, das Pescas e da Aquicultura": "FEAMPA",
  "Fundo para uma Transição Justa": "FTJ",
  "Fundo para o Asilo, a Migração e a Integração": "FAMI",
  "Escolas BEI": "BEI",
};

export const euros = (n) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} €`;

export function carregarAvisos(root) {
  const f = path.join(root, "avisos", "avisos.json");
  if (!fs.existsSync(f)) throw new Error("Falta datalimite/avisos/avisos.json (correr scripts/atualizar-avisos.mjs)");
  const dados = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const a of dados.avisos) {
    if (!/^https:\/\/portugal2030\.pt\//.test(a.url_oficial)) throw new Error("Ligação oficial inválida: " + a.codigo);
  }
  return dados;
}

// Filtros em JS; sem JS a lista fica completa e os controlos nem aparecem.
const FILTRO_JS = `
document.addEventListener('DOMContentLoaded',function(){
var f=document.getElementById('filtros');if(!f)return;
var p=document.getElementById('f-prog'),b=document.getElementById('f-benef'),n=document.getElementById('f-n');
var rows=Array.prototype.slice.call(document.querySelectorAll('#avisos-lista > li'));
function run(){var c=0;rows.forEach(function(li){
var okP=!p.value||li.dataset.programas.split('|').indexOf(p.value)>-1;
var okB=!b.value||li.dataset.beneficiarios.split(' ').indexOf(b.value)>-1;
li.classList.toggle('fora',!(okP&&okB));
if(okP&&okB&&!li.hidden)c++;});
n.textContent=c===1?'1 aviso aberto':c+' avisos abertos';}
p.addEventListener('change',run);b.addEventListener('change',run);f.hidden=false;f.addEventListener('submit',function(e){e.preventDefault()});run();
});`;

export function pageAvisos({ dados, layout, esc, fmt, d, diasAte, MESES_CURTOS, signupBox, BASE, SITE }) {
  const avisos = dados.avisos.filter((a) => diasAte(a.fim) >= 0);
  const total = avisos.length;
  const contagem = (fn) => { const m = new Map(); for (const a of avisos) for (const k of fn(a)) m.set(k, (m.get(k) || 0) + 1); return m; };
  const porPrograma = [...contagem((a) => a.programas)].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]));
  const porBenef = contagem((a) => a.beneficiarios);
  const semClassificacao = avisos.filter((a) => !a.beneficiarios.length).length;

  const linha = (a) => {
    const x = d(a.fim);
    const n = diasAte(a.fim);
    const badge = n < 0 ? "terminou" : n === 0 ? "é hoje" : n === 1 ? "amanhã" : `faltam ${n} dias`;
    const cls = n < 0 ? "past" : n <= 7 ? "u1" : n <= 30 ? "u2" : "";
    const fundos = a.fundos.map((f) => FUNDOS[f] || f).join(", ");
    const partes = [a.programas.join(" + "), fundos, a.dotacao > 0 ? "dotação " + euros(a.dotacao) : "dotação não indicada", "aviso " + a.codigo].filter(Boolean);
    return `<li data-programas="${esc(a.programas.join("|"))}" data-beneficiarios="${esc(a.beneficiarios.join(" "))}"><a class="item" href="${esc(a.url_oficial)}" rel="noopener" data-dates="${a.fim}" data-upcoming>
<span class="cal" aria-hidden="true"><span class="m" style="display:block">${MESES_CURTOS[x.getUTCMonth()]}</span><span class="dd" style="display:block">${x.getUTCDate()}</span></span>
<span><strong class="t">${esc(a.titulo)}</strong><p>Fecha a <time datetime="${a.fim}">${esc(fmt(a.fim))}</time> · ${esc(partes.join(" · "))}</p><p>Abre o aviso oficial (PDF) em portugal2030.pt</p></span>
<span class="badge ${cls}">${badge}</span></a></li>`;
  };

  const titulo = "Avisos abertos com prazo de candidatura (Portugal 2030)";
  const canonical = CAMINHO;
  const body = `<style>.filtros{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:end;margin:18px 0}.filtros label{display:grid;gap:4px;font-size:14px;color:var(--muted)}.filtros select{font:inherit;padding:9px 10px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);max-width:100%}.filtros output{font-weight:700;align-self:center}li.fora{display:none}</style>
<p class="crumbs"><a href="/">Início</a> › Avisos abertos</p>
<h1>${titulo}</h1>
<p class="lead">${total} avisos com candidaturas abertas, segundo a lista oficial consultada a ${esc(fmt(dados.atualizado))}, do que fecha primeiro ao que fecha mais tarde. Cada linha abre o aviso oficial.</p>
<p class="src">Fonte: <a href="${esc(dados.fonte.pagina)}">Portugal 2030</a> (${esc(dados.fonte.nome.replace(/^Portugal 2030 — /, ""))}), lista de avisos em estado «Aberto» consultada a ${esc(fmt(dados.atualizado))}. Mostramos só o código, o título, o programa, as datas e a dotação. As condições, a elegibilidade e eventuais prorrogações estão no aviso oficial, que é o que vale. As candidaturas submetem-se no <a href="${esc(dados.fonte.submissao)}">Balcão dos Fundos</a>. Quando um aviso foi prorrogado, a data que mostramos é a data de fecho atual indicada pelo portal; o PDF do aviso pode ainda mostrar a data original.</p>
<form id="filtros" class="filtros" hidden aria-label="Filtrar avisos">
<label>Programa<select id="f-prog"><option value="">Todos os programas</option>${porPrograma.map(([p, n]) => `<option value="${esc(p)}">${esc(p)} (${n})</option>`).join("")}</select></label>
<label>Quem pode candidatar-se<select id="f-benef"><option value="">Todos</option>${Object.entries(BENEFICIARIOS).filter(([k]) => porBenef.has(k)).map(([k, v]) => `<option value="${k}">${esc(v.nome)} (${porBenef.get(k)})</option>`).join("")}</select></label>
<output id="f-n" role="status" aria-live="polite">${total} avisos abertos</output>
</form>
<p class="src">O filtro «Quem pode candidatar-se» usa a classificação do portal oficial para empresas, autarquias, IPSS e ensino superior. ${semClassificacao} dos ${total} avisos não têm essa classificação no portal e só aparecem em «Todos»: os números do filtro são um mínimo, não o total de avisos a que cada tipo de entidade se pode candidatar. Veja sempre a elegibilidade no aviso.</p>
<ul class="list" id="avisos-lista">
${avisos.map(linha).join("\n")}
</ul>
${signupBox(["empresas"], "Receba os próximos prazos", "Alerta semanal gratuito por email. Escolha os temas e confirme a inscrição na sua caixa de correio.", true)}
<script>${FILTRO_JS.replace(/\n/g, "")}</script>`;
  return layout({
    title: `${titulo} | ${SITE}`,
    description: `Avisos do Portugal 2030 abertos a ${fmt(dados.atualizado)}: ${total} candidaturas, pela data de fecho, com ligação ao aviso oficial.`,
    canonical, body, updated: dados.atualizado,
    jsonld: [{ "@context": "https://schema.org", "@type": "WebPage", name: titulo, url: BASE + canonical, inLanguage: "pt-PT", dateModified: dados.atualizado, isBasedOn: dados.fonte.pagina }],
  });
}
