// datalimite.pt — testes T06 (limpeza de terrenos) e T11 (Pedido Único). Só existem com PEDIDOS_TESTE definido:
//   PEDIDOS_TESTE=previa   → páginas noindex, fora do sitemap (prévia para o Nuno).
//   PEDIDOS_TESTE=publico  → páginas indexáveis; falha se o preço do T11 não estiver definido (PRECO_T11).
// Sem a variável a build fica byte-a-byte igual à anterior.
// Todas as datas e factos têm fonte oficial aberta a 27/12/2026 (ver fontes.md do job 1855).
export const PAGINAS = { t06: "limpeza-de-terrenos-prazo", t11: "pedido-unico-prazo" };
export const VERIFICADO = "2026-12-27";
// Preço do T11 («ajuda paga»): definido pela direção (job 1859, 27/12: 29 € pagamento único; a direção recomenda correr só o aviso grátis).
// null = espaço marcado, nunca inventar. IVA por confirmar pela direção antes de publicar.
export const PRECO_T11 = "29 €, pagamento único";

const FONTE = {
  govLimpeza: "https://portugal.gov.pt/gc25/comunicacao/noticias/governo-prolonga-prazo-para-limpeza-de-terrenos-ate-30-de-junho",
  dl82: "https://files.diariodarepublica.pt/1s/2021/10/19900/0000200047.pdf",
  dl49: "https://diariodarepublica.pt/dr/detalhe/decreto-lei/49-2022-186307878",
  govPU: "https://portugal.gov.pt/gc25/comunicacao/noticias/candidaturas-ao-pedido-unico-2026-aceites-ate-1-de-junho-sem-penalizacao",
  ifapPU: "https://www.ifap.pt/portal/pedido-unico-enquadramento",
};

const CSS = `
.pt-box{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;margin:18px 0}
.pt-box h2{margin-top:0}
.pt-nd{font-size:22px;font-weight:800;color:var(--amber);margin:4px 0}
.pt-t{width:100%;border-collapse:collapse;margin:10px 0;font-size:16px}.pt-t th,.pt-t td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left}.pt-t th{color:var(--muted);font-weight:600;font-size:14px}
.pt-form label{display:block;font-weight:600;margin:12px 0 4px}
.pt-form input[type=email],.pt-form input[type=text],.pt-form select,.pt-form textarea{width:100%;max-width:520px;font:inherit;padding:10px 12px;border:1px solid #8b8f99;border-radius:10px;background:#fff;color:var(--ink)}
.pt-form textarea{min-height:84px}
.pt-form .opt{display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:8px 0}.pt-form .opt input{margin-top:5px}
.pt-form .consent{display:flex!important;gap:8px;align-items:flex-start;font-size:15px;color:var(--ink);font-weight:400;margin-top:14px}.pt-form .consent a{color:inherit}.pt-form .consent input{margin-top:4px}
.pt-form .hp{position:absolute;left:-9999px}
.pt-slot{background:#FFF8E5;border:1px dashed #9A5100;border-radius:10px;padding:10px 12px;margin:10px 0;font-weight:600}
.pt-form .msg{margin-top:12px}
ul.src li{margin:0}ul.src li a{display:inline-block;padding:6px 0;min-height:24px}
.answer strong{white-space:normal}main.wrap{overflow-wrap:anywhere}
.pt-cite{background:#F1F0EB;border-radius:12px;padding:14px 16px;font-size:15px}
`;

const campo = (id, label, extra = "") => `<label for="${id}">${label}</label>${extra}`;

function formulario({ kind, esc, botao, extra = "", aviso }) {
  return `<form class="pt-form" data-pedido="${kind}" novalidate>
<label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
${extra}
${campo(`${kind}-email`, "O seu email", `<input id="${kind}-email" type="email" name="email" required autocomplete="email" placeholder="o.seu@email.pt">`)}
<label class="consent"><input type="checkbox" name="consent" value="1"> <span>Aceito que o datalimite.pt me contacte por email sobre este pedido. Guardamos só o que escrever aqui e não passamos o contacto a ninguém (<a href="/privacidade/">privacidade</a>).</span></label>
<div class="ts"></div>
<p><button class="btn" type="submit">${esc(botao)}</button></p>
<p class="msg" role="status" aria-live="polite"></p>
<p class="fine" style="color:var(--muted)">${aviso}</p>
</form>`;
}

const CLIENT = (sitekey) => `
(function(){
var TSK=${JSON.stringify(sitekey)},tsP=null;
var q=new URLSearchParams(location.search),u={};['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function(k){if(q.get(k))u[k]=q.get(k).slice(0,80)});
function tsLoad(){if(!tsP)tsP=new Promise(function(ok,ko){window.__dlpt=ok;var x=document.createElement('script');x.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__dlpt';x.async=true;x.onerror=function(){tsP=null;ko()};document.head.appendChild(x)});return tsP}
function tsPrep(f){if(f._tsr)return;f._tsr=1;f._w=[];tsLoad().then(function(){f._id=turnstile.render(f.querySelector('.ts'),{sitekey:TSK,action:'pedido',appearance:'interaction-only',callback:function(t){if(f._w.length)f._w.shift()(t);else f._tok=t},'expired-callback':function(){f._tok=null},'error-callback':function(){f._tok=null;return false}})}).catch(function(){f._tsr=0})}
function tsToken(f){tsPrep(f);if(f._tok){var t=f._tok;f._tok=null;return Promise.resolve(t)}return new Promise(function(ok){f._w.push(ok)})}
function tsReset(f){f._tok=null;try{turnstile.reset(f._id)}catch(e){}}
function hit(ev){try{var b=JSON.stringify(Object.assign({p:location.pathname,r:document.referrer.slice(0,200),ev:ev},u));navigator.sendBeacon?navigator.sendBeacon('/api/hit',b):fetch('/api/hit',{method:'POST',body:b,keepalive:true})}catch(e){}}
document.querySelectorAll('form[data-pedido]').forEach(function(f){
  ['focusin','pointerdown'].forEach(function(ev){f.addEventListener(ev,function(){tsPrep(f)},{once:true})});
  f.addEventListener('submit',function(e){e.preventDefault();if(f._busy)return;var m=f.querySelector('.msg'),fd=new FormData(f);
    var kind=f.getAttribute('data-pedido');if(kind==='lembrete_pu'&&fd.get('quero')==='ajuda_paga_pu')kind='ajuda_paga_pu';
    var body=Object.assign({kind:kind,email:fd.get('email'),concelho:fd.get('concelho')||'',area:fd.get('area')||'',msg:fd.get('msg')||'',consent:!!fd.get('consent'),hp:fd.get('website')||'',page:location.pathname,ref:document.referrer.slice(0,200),preco:f.getAttribute('data-preco')||''},u);
    if(!/^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i.test(body.email||'')){m.textContent='Escreva o seu email.';return}
    if(!body.consent){m.textContent='Confirme que aceita ser contactado sobre este pedido.';return}
    f._busy=1;m.textContent='A verificar…';
    tsToken(f).then(function(t){body.ts=t;m.textContent='A registar…';return fetch('/api/pedido',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})}).then(function(r){return r.json()}).then(function(j){f._busy=0;
      if(j.ok){var p=document.createElement('p');p.className='msg';p.setAttribute('role','status');p.textContent=j.estado==='ja-recebido'?'Já tínhamos o seu pedido. Obrigado.':'Pedido recebido. Obrigado: não cobrámos nada.';f.innerHTML='';f.appendChild(p);hit('signup')}
      else{m.textContent=j.error||'Não foi possível registar. Tente de novo.';tsReset(f)}}).catch(function(){f._busy=0;m.textContent='Sem ligação. Tente de novo.';tsReset(f)})})});
})();`.trim();

export function pedidosTeste({ modo, layout, write, urls, modified, esc, fmt, BASE, SITE, sitekey }) {
  const publico = modo === "publico";
  if (!["previa", "publico"].includes(modo)) throw new Error("PEDIDOS_TESTE tem de ser «previa» ou «publico»");
  if (publico && !PRECO_T11) throw new Error("T11: preço da ajuda paga por definir (PRECO_T11); não há publicação sem preço.");
  if (publico && process.env.PEDIDOS_APROVADO_NUNO !== "1") throw new Error("Publicação bloqueada: o Nuno ainda não aprovou estes textos (PEDIDOS_APROVADO_NUNO=1 só depois do sim dele).");
  const noindex = !publico;
  const precoTxt = PRECO_T11 ? `${PRECO_T11}` : "";
  const slotPreco = PRECO_T11
    ? `<p><strong>Ajuda paga:</strong> lista dos documentos e revisão do pedido antes de o entregar. <strong>Preço: ${esc(PRECO_T11)}.</strong> Só paga se aceitar depois de falarmos; este botão não cobra nada.</p>`
    : `<p class="pt-slot">[PREÇO POR DEFINIR — direção, job 1859. Espaço marcado: nada é mostrado como preço até haver valor.]</p>`;
  const verif = fmt(VERIFICADO);

  const cita = (pagina, titulo) => `<section class="pt-box" aria-labelledby="cita-${pagina}"><h2 id="cita-${pagina}">Câmaras, juntas, associações e imprensa: usem esta página</h2>
<p>Pode ligar a esta página ou citá-la. É grátis, não pede registo e a data é atualizada no próprio dia em que sair a decisão oficial.</p>
<p class="pt-cite"><strong>Citação sugerida:</strong> ${esc(titulo)}. Fonte: datalimite.pt, ${BASE}/${pagina}/, verificado a ${esc(verif)} nas fontes oficiais indicadas.</p>
<p>Prefere mostrar os próximos prazos no seu site? Use o <a href="/incorporar/">widget grátis</a> (duas linhas de HTML).</p></section>`;

  const fonteLi = (href, nome) => `<li><a href="${esc(href)}">${esc(nome)}</a></li>`;

  // ---------------- T06 ----------------
  const p6 = PAGINAS.t06, c6 = `/${p6}/`;
  const faq6 = [
    ["Até quando tenho de limpar o terreno em 2027?", "O prazo de 2027 ainda não foi publicado. A lei não fixa o dia: é definido por despacho do Governo todos os anos. Em 2026 foi até 30 de junho, em todo o território."],
    ["Quem tem de limpar?", "Os proprietários, arrendatários, usufrutuários ou quem tenha o terreno a qualquer título, quando o terreno está a menos de 50 metros de uma casa ou de um edifício de atividade económica, ou na envolvente de aglomerados junto a floresta."],
    ["Que largura tem de ter a faixa?", "Em redor de edifícios: 50 metros se o terreno for floresta e 10 metros se for terreno agrícola, medidos a partir da parede do edifício. Na envolvente de áreas edificadas junto a floresta: 100 metros. Os pormenores técnicos estão no regulamento do ICNF."],
    ["Quanto custa a coima?", "Para pessoas singulares, de 150 a 1 500 euros (faixa em redor de edifícios) ou de 500 a 5 000 euros (outras faixas), segundo o texto do Decreto-Lei n.º 82/2021 com a alteração de 2022. Confirme sempre a versão em vigor no Diário da República."],
    ["E se eu não limpar?", "A câmara municipal pode fazer a limpeza no seu lugar e cobrar-lhe a despesa."],
  ];
  const body6 = `
<p class="crumbs"><a href="/">Início</a> › Limpeza de terrenos</p>
<h1>Até quando tenho de limpar o meu terreno?</h1>
<p class="answer">Em 2026 o prazo da limpeza de terrenos (gestão de combustível) foi <strong>até 30 de junho</strong>, em todo o território. <strong>O prazo de 2027 ainda não foi publicado</strong>: esta página muda no dia em que sair.</p>
<section class="pt-box" aria-labelledby="pt6-prazo">
<h2 id="pt6-prazo">O prazo</h2>
<p class="pt-nd">2027: ainda não publicado</p>
<p>Verificado a ${esc(verif)}. Não encontrámos nenhuma decisão para 2027. Não adivinhamos datas.</p>
<table class="pt-t"><caption class="src">Último prazo conhecido</caption><thead><tr><th scope="col">Ano</th><th scope="col">Prazo</th><th scope="col">Fonte</th></tr></thead>
<tbody><tr><td>2026</td><td>30 de junho de 2026 (prolongado em todo o território, anúncio de 28 de maio de 2026)</td><td><a href="${FONTE.govLimpeza}">portugal.gov.pt</a></td></tr></tbody></table>
<p>A lei não escreve o dia: o prazo é definido por despacho do Governo (artigo 49.º, n.º 12, do <a href="${FONTE.dl82}">Decreto-Lei n.º 82/2021</a>) e pode variar por região.</p>
</section>
<h2>Quem tem de limpar e que faixa</h2>
<ul>
<li><strong>Terreno a menos de 50 metros de uma casa</strong> ou de um edifício de atividade económica: faixa de <strong>50 metros</strong> se for floresta, de <strong>10 metros</strong> se for terreno agrícola, a partir da parede do edifício (artigo 49.º, n.º 7).</li>
<li><strong>Junto a aglomerados e áreas edificadas</strong> que confinam com floresta: faixa de <strong>100 metros</strong> (n.º 6).</li>
<li>A obrigação é de quem tem o terreno: proprietários, arrendatários, usufrutuários ou outros. Edifícios anexos e obras de escassa relevância não contam (n.º 8).</li>
<li>As regras técnicas (o que é «limpar») estão no regulamento do ICNF.</li>
</ul>
<h2>E se não limpar?</h2>
<ul>
<li><strong>Coima</strong> (pessoa singular): de 150 a 1 500 euros pela faixa em redor de edifícios; de 500 a 5 000 euros nas outras faixas (artigo 72.º, com a alteração do <a href="${FONTE.dl49}">Decreto-Lei n.º 49/2022</a>, que não mexeu nos valores). As empresas pagam mais. Confirme a versão em vigor no Diário da República.</li>
<li><strong>A câmara limpa no seu lugar</strong> e cobra-lhe a despesa (artigo 49.º, n.º 10).</li>
</ul>
<section class="pt-box" aria-labelledby="pt6-form"><h2 id="pt6-form">Precisa de quem limpe?</h2>
<p>Estamos a ver se conseguimos ligar donos de terrenos a empresas de limpeza. <strong>Hoje não prometemos orçamento.</strong> Se deixar o pedido, avisamo-lo por email se houver empresas na sua zona. Não passamos o seu contacto a ninguém sem lhe perguntar. Este pedido não custa nada.</p>
${formulario({ kind: "orcamento_limpeza", esc, botao: "Quero um orçamento de limpeza", aviso: "Um clique para pedir, sem pagamento nem compromisso.",
  extra: `${campo("orc-concelho", "Concelho e freguesia do terreno", '<input id="orc-concelho" type="text" name="concelho" autocomplete="off" maxlength="80">')}
${campo("orc-area", "Tamanho aproximado", '<select id="orc-area" name="area"><option value="">Prefiro não dizer</option><option value="ate-05">Menos de 0,5 hectares</option><option value="05-2">0,5 a 2 hectares</option><option value="2-10">2 a 10 hectares</option><option value="mais-10">Mais de 10 hectares</option><option value="nao-sei">Não sei</option></select>')}` })}
</section>
${cita(p6, "Prazo para limpar terrenos (gestão de combustível): até quando e quem tem de limpar")}
<h2>Perguntas frequentes</h2>
<section class="faq">${faq6.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<h2>Fontes oficiais</h2>
<ul class="src">${fonteLi(FONTE.govLimpeza, "Governo, 28/05/2026: prazo prolongado até 30 de junho")}${fonteLi(FONTE.dl82, "Decreto-Lei n.º 82/2021, de 13 de outubro (Diário da República), artigos 49.º e 72.º")}${fonteLi(FONTE.dl49, "Decreto-Lei n.º 49/2022, de 19 de julho (alteração)")}</ul>
<p class="src">Informação geral, verificada a ${esc(verif)}. Não substitui a consulta da fonte oficial nem o aconselhamento da sua câmara municipal.</p>`;

  // ---------------- T11 ----------------
  const p11 = PAGINAS.t11, c11 = `/${p11}/`;
  const faq11 = [
    ["Até quando posso entregar o Pedido Único em 2027?", "As datas de 2027 ainda não foram publicadas pelo IFAP. Em 2026 o prazo habitual era 15 de maio e o Governo aceitou candidaturas até 1 de junho sem penalização."],
    ["Qual é a penalização por entregar tarde?", "O Governo refere uma penalização de 1 % por dia útil sobre o prazo habitual. Em 2026 foi afastada para quem entregou até 1 de junho; depois dessa data já não eram aceites candidaturas."],
    ["Onde entrego o Pedido Único?", "Na Área Reservada do Portal do IFAP, ou numa das salas de atendimento das entidades reconhecidas."],
    ["Posso corrigir o pedido depois?", "Em 2026 houve um período para alterações e correções, de 27 de agosto a 11 de setembro, e outro para correções SVS e fotografias, de 28 de julho a 30 de setembro."],
  ];
  const body11 = `
<p class="crumbs"><a href="/">Início</a> › Pedido Único</p>
<h1>Até quando posso entregar o Pedido Único?</h1>
<p class="answer">Em 2026 o Pedido Único (IFAP) abriu a 16 de fevereiro. O prazo habitual era 15 de maio e o Governo aceitou candidaturas <strong>até 1 de junho, sem penalização</strong>. <strong>As datas de 2027 ainda não foram publicadas</strong>: esta página muda no dia em que o IFAP as publicar.</p>
<section class="pt-box" aria-labelledby="pt11-prazo">
<h2 id="pt11-prazo">As datas</h2>
<p class="pt-nd">2027: ainda não publicadas</p>
<p>Verificado a ${esc(verif)} no portal do IFAP, que só mostra o calendário de 2026. Não adivinhamos datas.</p>
<table class="pt-t"><caption class="src">Calendário de 2026 (IFAP, atualizado a 29/07/2026)</caption><thead><tr><th scope="col">Formulário</th><th scope="col">Início</th><th scope="col">Fim</th></tr></thead><tbody>
<tr><td>Pedido Único sem penalização</td><td>16/02/2026</td><td>01/06/2026</td></tr>
<tr><td>Transferências de Compromissos</td><td>16/02/2026</td><td>01/06/2026</td></tr>
<tr><td>Alterações e correções por SVS/CAD</td><td>27/08/2026</td><td>11/09/2026</td></tr>
<tr><td>Correções SVS: formulário e fotografias</td><td>28/07/2026</td><td>30/09/2026</td></tr></tbody></table>
<p>O prazo habitual de 15 de maio foi alargado a 1 de junho de 2026 (31 de maio era domingo), por causa dos pedidos excecionais da tempestade Kristin.</p>
</section>
<h2>Onde se entrega</h2>
<p>Na <a href="${FONTE.ifapPU}">Área Reservada do Portal do IFAP</a>, ou numa das salas de atendimento das entidades reconhecidas. As parcelas têm de estar à sua disposição à data de 31 de maio.</p>
<section class="pt-box" aria-labelledby="pt11-form"><h2 id="pt11-form">Quer um aviso, ou ajuda?</h2>
<p>Escolha uma das duas. Nenhuma custa nada agora.</p>
${slotPreco}
${formulario({ kind: "lembrete_pu", esc, botao: "Enviar o pedido", aviso: "Este botão não cobra nada. Se pedir ajuda paga, falamos consigo antes de qualquer pagamento.",
  extra: `<fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600">O que pretende?</legend>
<label class="opt"><input type="radio" name="quero" value="lembrete_pu" checked> <span>Só quero o aviso grátis por email quando o IFAP publicar as datas de 2027.</span></label>
<label class="opt"><input type="radio" name="quero" value="ajuda_paga_pu"> <span>Quero ajuda paga (lista dos documentos e revisão do pedido antes de o entregar).</span></label></fieldset>
${campo("pu-concelho", "Concelho (opcional)", '<input id="pu-concelho" type="text" name="concelho" autocomplete="off" maxlength="80">')}` }).replace("<form ", `<form data-preco="${esc(precoTxt ? "29 EUR" : "por-definir")}" `)}
</section>
${cita(p11, "Pedido Único 2027: datas e penalização por entrega tardia")}
<h2>Perguntas frequentes</h2>
<section class="faq">${faq11.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<h2>Fontes oficiais</h2>
<ul class="src">${fonteLi(FONTE.ifapPU, "IFAP: Pedido Único, enquadramento e calendário (atualizado a 29/07/2026)")}${fonteLi(FONTE.govPU, "Governo, 08/05/2026: candidaturas aceites até 1 de junho sem penalização")}</ul>
<p class="src">Informação geral, verificada a ${esc(verif)}. Não substitui a consulta do IFAP.</p>`;

  const ld = (name, canonical, faq) => [
    { "@context": "https://schema.org", "@type": "WebPage", name, url: BASE + canonical, inLanguage: "pt-PT", dateModified: VERIFICADO, publisher: { "@type": "Organization", name: "Páginas e Metáforas, Lda", url: BASE } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
  const script = `<script>${CLIENT(sitekey)}</script>`;
  const defs = [
    { pagina: p6, canonical: c6, body: body6 + script, title: `Limpeza de terrenos: até quando é o prazo? | ${SITE}`, description: "Prazo da limpeza de terrenos (gestão de combustível): 2026 foi até 30 de junho. O de 2027 ainda não saiu. Quem tem de limpar, que faixa e que coima, com fontes oficiais.", jsonld: ld("Limpeza de terrenos: prazo, faixas e coimas", c6, faq6) },
    { pagina: p11, canonical: c11, body: body11 + script, title: `Pedido Único: até quando se entrega? | ${SITE}`, description: "Pedido Único (IFAP): em 2026 entregou-se até 1 de junho sem penalização. As datas de 2027 ainda não saíram. Calendário, penalização e onde entregar, com fontes oficiais.", jsonld: ld("Pedido Único: datas e penalização", c11, faq11) },
  ];
  for (const x of defs) {
    if (urls.includes(x.canonical)) throw new Error("Página duplicada: " + x.canonical);
    write(`${x.pagina}/index.html`, layout({ title: x.title, description: x.description, canonical: x.canonical, body: x.body, jsonld: x.jsonld, noindex, updated: VERIFICADO, extraCss: CSS }));
    if (publico) { urls.push(x.canonical); modified.set(x.canonical, VERIFICADO); }
  }
}
