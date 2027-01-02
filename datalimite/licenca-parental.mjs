// «Licença parental 2027: quantos dias e quanto recebo» — página e simulador do datalimite.pt.
// As regras vêm de lib/parental.js (o mesmo código corre no navegador e nos testes).
import fs from "node:fs";
import { ESTADO, OPCOES, percentagem } from "./lib/parental.mjs";

export const ID = "licenca-parental-2027";
const CANONICAL = `/${ID}/`;
const VERIFICADO = ESTADO.verificadoDR;

const FONTES = {
  texto: "https://www.parlamento.pt/ActividadeParlamentar/Paginas/DetalheIniciativa.aspx?BID=315518",
  promulgacao: "https://www.presidencia.pt/atualidade/toda-a-atualidade/2026/12/presidente-da-republica-promulga-dois-decretos-da-assembleia-da-republica-224134/",
  lei: ESTADO.diplomaUrl,
  oe: "https://diariodarepublica.pt/dr/detalhe/lei/71-d-2026-1208661855",
  dl91: "https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2009-70157403",
  gov: "https://www.gov.pt/guias/licencas-de-parentalidade",
  observador: "https://observador.pt/2026/10/16/parlamento-aprova-alargamento-da-licenca-parental-na-votacao-final-global-por-unanimidade/",
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const fmt = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; };
const PARTILHA_TXT = { nao: "sem partilha", sim: "partilha (cada um, 30 dias seguidos ou 2 × 15)", pai60: "partilha com o pai a gozar 60 dias seguidos (ou 2 × 30)" };

const CSS = `
.pl-estado{border:2px solid var(--amber);background:#FCEBD7;border-radius:12px;padding:14px 18px;margin:0 0 22px;font-size:16px}
.pl-estado strong{display:block;font-size:18px;margin-bottom:4px}
.pl-form{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));align-items:end}
.pl-form label{display:grid;gap:6px;font-weight:600;font-size:15px}
.pl-form input,.pl-form select{font:inherit;padding:11px 12px;border:1px solid #9aa0aa;border-radius:10px;background:#fff;color:var(--ink);min-width:0}
.pl-form small{font-weight:400;color:var(--muted);font-size:13px}
.pl-res{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));margin:18px 0 8px}
.pl-card{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:16px 18px}
.pl-card.on{border:2px solid var(--ink)}
.pl-card h3{margin:0 0 6px;font-size:18px}
.pl-card .tag{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;background:#EEECE6;color:var(--muted);margin-bottom:8px}
.pl-card.on .tag{background:var(--ink);color:#fff}
.pl-card dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:15px}.pl-card dt{color:var(--muted)}.pl-card dd{margin:0;font-weight:600}
.pl-resumo{font-size:19px;border-left:4px solid var(--red);padding:2px 0 2px 16px;margin:18px 0 6px}
.pl-dica{background:#EEF6F2;border-radius:10px;padding:10px 14px;font-size:15px}
.pl-nota{font-size:14px;color:var(--muted);margin:8px 0}
.pl-erro{color:var(--red);font-weight:600}
table.pl-t{width:100%;border-collapse:collapse;font-size:15px;margin:12px 0 20px}
.pl-t th,.pl-t td{border-bottom:1px solid var(--line);padding:9px 10px;text-align:left;vertical-align:top}
.pl-t thead th{background:var(--ink);color:#fff}
@media(max-width:600px){table.pl-t{font-size:14px}.pl-t th,.pl-t td{padding:7px 5px}}
`;

function tabela() {
  const linhas = [];
  for (const dias of OPCOES) {
    for (const partilha of ["nao", "sim", "pai60"]) {
      if (dias === 150 && partilha === "pai60") continue;
      const a = percentagem("atual", dias, partilha);
      const n = percentagem("novo", dias, partilha);
      if (!a.disponivel && !n.disponivel) continue;
      linhas.push(`<tr><th scope="row">${dias} dias, ${PARTILHA_TXT[partilha]}</th><td>${a.disponivel ? `${a.pct} %` : "não existe"}</td><td>${n.disponivel ? `${n.pct} %` : "não existe"}</td></tr>`);
    }
  }
  return `<table class="pl-t"><caption class="sr">Percentagem da remuneração de referência, por duração e partilha</caption><thead><tr><th scope="col">Duração e partilha</th><th scope="col">Regime atual</th><th scope="col">Regime novo (licenças a partir de 1/01/2027)</th></tr></thead><tbody>${linhas.join("")}</tbody></table>`;
}

function banner() {
  return `<aside class="pl-estado" data-estado="publicada" role="note"><strong>Lei publicada: <a href="${FONTES.lei}">${ESTADO.diploma}</a>.</strong> ${ESTADO.publicacao}. Aplica-se às licenças parentais iniciais e às licenças parentais exclusivas do pai que comecem a partir de 1 de janeiro de 2027 (artigo 8.º). Entra em vigor com a lei do Orçamento do Estado subsequente (artigo 9.º), a <a href="${FONTES.oe}">${ESTADO.orcamento}</a>. Texto lido no Diário da República a ${fmt(ESTADO.verificadoDR)}.</aside>`;
}

const FAQ = [
  ["Quantos dias dura a licença parental em 2027?", "Pela Lei n.º 71-C/2026, de 30 de dezembro, a licença parental inicial passa a ser de 150, 180 ou 210 dias seguidos, para licenças que comecem a partir de 1 de janeiro de 2027. As licenças que comecem antes dessa data mantêm o regime atual, de 120 ou 150 dias, mais 30 se houver partilha."],
  ["Quanto se recebe de licença parental em 2027?", "Pela Lei n.º 71-C/2026: 150 dias a 100 % da remuneração de referência; 180 dias a 83 %, ou a 100 % se cada progenitor gozar 30 dias seguidos sozinho (ou 2 períodos de 15); 210 dias a 86 % se cada progenitor gozar 30 dias seguidos sozinho (ou 2 períodos de 15), ou a 90 % se o pai gozar 60 dias seguidos sozinho (ou 2 períodos de 30). No regime atual, 120 dias pagam 100 %, 150 dias pagam 80 % (100 % com partilha) e 180 dias pagam 83 % (90 % com 60 dias do pai)."],
  ["Que regime se aplica se a licença começar em dezembro de 2026?", "O regime atual. A lei aplica-se às licenças parentais iniciais e às licenças exclusivas do pai cujo gozo se inicie a partir de 1 de janeiro de 2027. A mãe pode começar a licença até 30 dias antes do parto, por isso um bebé previsto para janeiro pode ficar com as regras atuais se a licença começar em dezembro. A proposta para abranger as licenças já em curso foi rejeitada."],
];

export function pagina({ layout, write, urls, modified, esc, signupBox, preview, base }) {
  const canonical = CANONICAL;
  if (urls.includes(canonical)) throw new Error("Página duplicada: " + canonical);
  urls.push(canonical);
  modified.set(canonical, VERIFICADO);

  const motor = fs.readFileSync(new URL("./lib/parental.mjs", import.meta.url), "utf8").replace(/^export /gm, "");
  const cliente = `(function(){${motor}
var M=${JSON.stringify(MESES)};
function fmt(i){var p=i.split('-');return (+p[2])+' de '+M[p[1]-1]+' de '+p[0]}
var f=document.getElementById('pl-form'),out=document.getElementById('pl-out');if(!f||!out)return;
function e(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function card(nome,r,on,tag){
 var h='<div class="pl-card'+(on?' on':'')+'"><span class="tag">'+e(tag)+'</span><h3>'+nome+'</h3>';
 if(!r.disponivel)return h+'<p>'+e(r.motivo)+'</p></div>';
 return h+'<dl><dt>Período</dt><dd>'+fmt(r.inicio)+' a '+fmt(r.fim)+'</dd><dt>Duração</dt><dd>'+r.dias+' dias seguidos</dd><dt>Subsídio</dt><dd>'+r.pct+' % da remuneração de referência</dd><dt>Mãe, obrigatório até</dt><dd>'+fmt(r.maeObrigatorioAte)+'</dd><dt>Partilha, a partir de</dt><dd>'+fmt(r.partilhaDesde)+'</dd></dl><p class="pl-nota">'+e(r.regra)+'</p></div>';
}
function render(){
 function v(n){return f.elements[n].value}
 var r=calcular({parto:v('parto'),inicio:v('inicio')||undefined,partilha:v('partilha'),opcao:v('opcao')});
 if(!r.ok){out.innerHTML='<p class="pl-erro">'+e(r.erro)+'</p>';return}
 var tagN='Lei 71-C/2026, a partir de 1/01/2027';
 var s='Começando a '+fmt(r.inicio)+', aplica-se o regime '+(r.aplica==='novo'?'novo':'atual')+'.';
 out.innerHTML='<p class="pl-resumo">'+s+'</p><div class="pl-res">'+card('Regime atual',r.regimes.atual,r.aplica==='atual','Até 31/12/2026')+card('Regime novo',r.regimes.novo,r.aplica==='novo',tagN)+'</div>'+(r.dica?'<p class="pl-dica">'+e(r.dica)+'</p>':'');
}
f.addEventListener('submit',function(ev){ev.preventDefault();render()});
f.addEventListener('change',render);
})();`;

  const respostas = FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("");
  const body = `<style>${CSS.replace(/\n/g, "")}.sr{position:absolute;left:-9999px}</style>
<p class="crumbs"><a href="/">Início</a> › Licença parental 2027</p>
<article>
<h1>Licença parental 2027: quantos dias e quanto recebo</h1>
${banner()}
<p class="answer">Pela Lei n.º 71-C/2026, as licenças que comecem a partir de <strong>1 de janeiro de 2027</strong> passam a ter 150, 180 ou 210 dias: 150 dias a 100 %, 180 dias a 83 % (100 % com partilha) e 210 dias a 86 % ou 90 %. A regra que vale é a da data em que a licença <em>começa</em>, não a do parto.</p>
<h2>Simulador: datas e percentagem nos dois regimes</h2>
<div class="box">
<form id="pl-form" class="pl-form" novalidate>
<label>Data prevista do parto<input type="date" name="parto" required min="2026-01-01" max="2028-12-31" value="2027-01-15"></label>
<label>Duração da licença<select name="opcao">${OPCOES.map((o) => `<option value="${o}"${o === 150 ? " selected" : ""}>${o} dias</option>`).join("")}</select></label>
<label>Partilha entre os dois<select name="partilha"><option value="nao">Não partilham</option><option value="sim">Sim: cada um fica 30 dias seguidos sozinho (ou 2 × 15)</option><option value="pai60">Sim: o pai fica 60 dias seguidos sozinho (ou 2 × 30)</option></select></label>
<label>Início da licença <small>opcional; até 30 dias antes do parto. Se vazio, é o dia do parto</small><input type="date" name="inicio"></label>
<button class="btn" type="submit">Calcular</button>
</form>
<div id="pl-out" aria-live="polite"><noscript><p>Ative o JavaScript para usar o simulador. A tabela abaixo tem todas as combinações.</p></noscript></div>
</div>
<p class="pl-nota">Simulação de informação geral, em percentagem da remuneração de referência: não calcula o valor em euros nem os casos especiais (gémeos, internamento da criança, prematuridade, família monoparental). Confirme na Segurança Social e com o empregador.</p>

<h2>Regime atual e regime novo, lado a lado</h2>
${tabela()}
<p>Percentagens do artigo 30.º do <a href="${FONTES.dl91}">Decreto-Lei n.º 91/2009</a> (regime atual) e da <a href="${FONTES.lei}">Lei n.º 71-C/2026</a>, artigos 4.º e 5.º (regime novo).</p>

<h2>Que regime se aplica?</h2>
<p>A <a href="${FONTES.lei}">Lei n.º 71-C/2026</a> diz que «aplica-se às licenças parentais iniciais e licenças parentais exclusivas do pai cujo gozo se inicie a partir do dia 1 de janeiro de 2027» (artigo 8.º) e que «entra em vigor com a lei do Orçamento do Estado subsequente à sua publicação» (artigo 9.º). Essa lei é a <a href="${FONTES.oe}">Lei n.º 71-D/2026, de 31 de dezembro</a>, que entra em vigor a 1 de janeiro de 2027. A lei não prevê regra de transição: quem já está de licença a 1 de janeiro fica com o regime atual.</p>

<h2>O que mais muda para o pai</h2>
<p>Pelo artigo 43.º do Código do Trabalho, na redação desta lei, a licença obrigatória do pai é de 28 dias, seguidos ou interpolados, nos 42 dias seguintes ao nascimento, 14 dos quais seguidos, logo a seguir ao parto. Depois disso, o pai tem ainda direito a 14 dias, seguidos ou interpolados, desde que gozados ao mesmo tempo que a mãe está de licença parental inicial.</p>

<h2>Perguntas frequentes</h2>
${respostas}

<h2>Fontes e verificação</h2>
<ul>
<li><a href="${FONTES.lei}">Lei n.º 71-C/2026, de 30 de dezembro, Diário da República</a> (${ESTADO.publicacao}): artigos 2.º a 5.º, 8.º e 9.º. Aprovada a 16/10/2026, promulgada a 21/12/2026, referendada a 22/12/2026.</li>
<li><a href="${FONTES.oe}">Lei n.º 71-D/2026, de 31 de dezembro (Orçamento do Estado para 2027)</a>: entra em vigor a 1 de janeiro de 2027.</li>
<li><a href="${FONTES.texto}">Projeto de Lei 176/XVII/1.ª (Cidadãos), Assembleia da República</a>: tramitação.</li>
<li><a href="${FONTES.promulgacao}">Presidência da República, 21/12/2026</a>: promulgação.</li>
<li><a href="${FONTES.dl91}">Decreto-Lei n.º 91/2009, versão consolidada</a>: regime atual.</li>
<li><a href="${FONTES.gov}">gov.pt, Licenças de parentalidade</a>: regras atuais. <a href="${FONTES.observador}">Observador, 16/10/2026</a>: rejeição da norma transitória.</li>
</ul>
<p>Verificado a ${fmt(VERIFICADO)}, no texto publicado em Diário da República.</p>
</article>
${signupBox(["pais"], "Avise-me dos prazos que interessam aos pais", "Um email por semana com os prazos que interessam aos pais. Grátis, sem publicidade, cancela quando quiser.")}
<script>${cliente}</script>`;

  const description = "Licença parental em 2027: 150, 180 ou 210 dias e quanto se recebe. Simulador nos dois regimes, pela Lei n.º 71-C/2026.";
  write(`${ID}/index.html`, layout({
    canonical,
    title: "Licença parental 2027: quantos dias e quanto recebo | datalimite.pt",
    description,
    updated: VERIFICADO,
    noindex: !!preview,
    jsonld: [
      { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: base + "/" }, { "@type": "ListItem", position: 2, name: "Licença parental 2027", item: base + canonical }] },
    ],
    body,
  }));
}
