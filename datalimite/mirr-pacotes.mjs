// datalimite.pt — teste T05 (mapa de resíduos, MIRR): duas páginas de campanha, uma por pacote.
//   publico (omissão da build desde 28/12/2026) → as duas páginas no site. O Nuno aprovou a 27/12/2026 (APROVADO_NUNO_T05).
//   MIRR_PACOTES=previa → as mesmas páginas, para prévias.   MIRR_PACOTES=0 → nenhuma (desligar sem reverter o código).
// Em QUALQUER modo: noindex (meta + X-Robots-Tag), fora do sitemap, sem ligação do menu nem de uma página para a outra.
// Factos e fontes: APA e Apoio SILiAmb, lidos a 27/12/2026 (t05-residuos/fontes/apa-mirr-2026-12-27.md). Sem parecer jurídico.
import { KIND_T05, PACOTES_T05, TESTE_T05 } from "./lib/pacotes-t05.js";

export const VERIFICADO_T05 = "2026-12-27";
// «Sim» do Nuno às páginas, textos e preços do T05 (testes-pequenos/t05-residuos/aprovado-nuno-t05.txt). Mudar preço, oferta ou público pede novo sim.
export const APROVADO_NUNO_T05 = "2026-12-27";
export const PAGINAS_T05 = { A: PACOTES_T05.A.pagina, B: PACOTES_T05.B.pagina };

const FONTE = {
  apa: "https://apambiente.pt/residuos/mapa-integrado-de-registo-de-residuos-mirr",
  siliamb: "https://apoiosiliamb.apambiente.pt/content/obrigatoriedade-de-registo-de-dados?language=pt-pt",
};

function menuMovel(links) {
  return `<button type="button" class="m5-toggle" aria-label="Menu principal" aria-expanded="false" aria-controls="m5-links">☰</button><span id="m5-links">${links}</span>`;
}

const CSS = `
.m5-toggle{display:none}
@media (max-width:820px){
  nav.top{position:relative;display:flex;align-items:center;gap:8px;white-space:nowrap}
  nav.top .cta{margin:0}
  .m5-toggle{display:block;width:44px;height:44px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:22px/1 system-ui;cursor:pointer}
  #m5-links{display:none;position:absolute;z-index:1;right:0;top:calc(100% + 6px);min-width:12rem;padding:6px;border:1px solid var(--line);border-radius:12px;background:var(--card);box-shadow:0 6px 16px #14161a14}
  .m5-toggle[aria-expanded="true"] + #m5-links{display:block}
  #m5-links a{display:block;margin:0;padding:11px 14px;color:var(--ink)}
  #m5-links a:hover{background:var(--paper)}
}
@media (max-width:380px){
  header.top .wrap{gap:6px;padding:0 10px}
  .logo{font-size:17px;gap:4px}
  .logo svg{width:24px}
}
.m5-box{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px;margin:18px 0}
.m5-box h2{margin-top:0}
.m5-preco{border:2px solid var(--ink);border-radius:16px;padding:18px 20px;margin:18px 0;background:#fff}
.m5-preco .v{font-size:26px;font-weight:800;margin:2px 0}
.m5-t{width:100%;border-collapse:collapse;margin:10px 0;font-size:16px}.m5-t th,.m5-t td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top}.m5-t th{color:var(--muted);font-weight:600;font-size:14px}
.m5-passos{counter-reset:p;list-style:none;padding:0}.m5-passos li{counter-increment:p;position:relative;padding:0 0 12px 44px}.m5-passos li::before{content:counter(p);position:absolute;left:0;top:0;width:30px;height:30px;border-radius:50%;background:var(--ink);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center}
.m5-cita{background:#F1F0EB;border-radius:12px;padding:14px 16px;font-size:15px;margin:10px 0}
.m5-lembrete{border:1px dashed #8b8f99;border-radius:12px;padding:14px 16px;background:#fff;font-size:15px}
.m5-form label{display:block;font-weight:600;margin:12px 0 4px}
.m5-form input[type=email],.m5-form input[type=text],.m5-form textarea{width:100%;max-width:520px;font:inherit;padding:10px 12px;border:1px solid #8b8f99;border-radius:10px;background:#fff;color:var(--ink)}
.m5-form textarea{min-height:84px}
.m5-form .consent{display:flex!important;gap:8px;align-items:flex-start;font-size:15px;color:var(--ink);font-weight:400;margin-top:14px}.m5-form .consent a{color:inherit}.m5-form .consent input{margin-top:4px}
.m5-form .hp{position:absolute;left:-9999px}
.m5-form .msg{margin-top:12px}
ul.src li{margin:0}ul.src li a{display:inline-block;padding:6px 0;min-height:24px}
.answer strong{white-space:normal}main.wrap{overflow-wrap:anywhere}
`;

const CSS_TABELA = `
  .m5-calendario .rotulo-coluna { display: none; }
  @media (width < 640px) {
    .m5-calendario, .m5-calendario tbody, .m5-calendario td { display: block; }
    .m5-calendario caption { display: block; text-align: center; overflow-wrap: normal; }
    .m5-calendario thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .m5-calendario tbody tr {
      display: block;
      padding: .5rem .75rem;
      margin-block: .75rem;
      border: 1px solid var(--line);
      border-radius: .5rem;
    }
    .m5-calendario td { padding: .375rem 0; border: 0; overflow-wrap: normal; }
    .m5-calendario .rotulo-coluna { display: block; font-weight: 700; }
  }
`;

// A lista pública (pagina/mapa-de-residuos-mirr.md): os mesmos factos e fontes no topo das duas páginas.
function lista(esc, verif) {
  return `<section class="m5-box" aria-labelledby="m5-lista">
<h2 id="m5-lista">A lista: quem está obrigado e até quando</h2>
<p><strong>Resposta curta:</strong> o Mapa Integrado de Registo de Resíduos (MIRR) com os dados de 2026 entrega-se entre 1 de janeiro e 31 de março de 2027, na plataforma SILiAmb da Agência Portuguesa do Ambiente (APA).</p>
<p class="m5-cita">APA: «A submissão dos dados relativamente aos resíduos produzidos e geridos é feita durante a campanha anual de reporte que decorre de 1 de janeiro a 31 de março.»</p>
<h3>1. A empresa está obrigada?</h3>
<p>Segundo a APA, o reporte anual é obrigatório para:</p>
<ul>
<li>organizações que empreguem <strong>mais de 10 trabalhadores</strong> e produzam resíduos não incluídos na responsabilidade dos sistemas municipais ou multimunicipais (resíduos não urbanos);</li>
<li>estabelecimentos que produzam <strong>resíduos perigosos</strong> não incluídos nesses sistemas, seja qual for o número de trabalhadores;</li>
<li>estabelecimentos que produzam resíduos com poluentes orgânicos persistentes;</li>
<li>quem trata resíduos a título profissional;</li>
<li>quem recolhe ou transporta resíduos perigosos a título profissional;</li>
<li>comerciantes e corretores de resíduos perigosos.</li>
</ul>
<p>O apoio SILiAmb acrescenta os casos de resíduos urbanos com produção média igual ou superior a 1100 litros por dia por estabelecimento e diz: «Não havendo produção de resíduos perigosos e não tendo a organização mais de 10 trabalhadores (e não estando abrangida por nenhum outro dos critérios…), não há lugar ao preenchimento e posterior submissão do MIRR.» Base legal: artigo 98.º do Decreto-Lei n.º 102-D/2020, de 10 de dezembro.</p>
<h3>2. O que juntar</h3>
<p>Sugestão prática nossa; só os pontos marcados «APA» vêm da APA.</p>
<ul>
<li>A inscrição no SIRER, o sistema de registo de resíduos da APA, e o acesso ao SILiAmb, a plataforma onde se entrega o mapa (APA: quem está obrigado fica sujeito a inscrição no SIRER).</li>
<li>A lista de estabelecimentos: <strong>o registo é feito por cada estabelecimento</strong> (APA).</li>
<li>Os resíduos produzidos em 2026 em cada estabelecimento e as quantidades.</li>
<li>Os comprovativos de recolha dos resíduos e quem os recolheu.</li>
<li>Se houve resíduos que ficaram armazenados e não foram recolhidos no ano, as quantidades no início e no fim do ano (APA: o apoio SILiAmb explica como registá-los).</li>
</ul>
<h3>3. Até quando</h3>
<table class="m5-t"><caption class="src">Campanha do MIRR com os dados de 2026</caption><thead><tr><th scope="col">O quê</th><th scope="col">Data</th></tr></thead>
<tbody><tr><td>Abre a campanha de reporte</td><td>1 de janeiro de 2027</td></tr><tr><td>Último dia para entregar</td><td>31 de março de 2027 (quarta-feira)</td></tr></tbody></table>
<p class="src">As datas vêm da regra anual da APA (1 de janeiro a 31 de março). Verificado a ${esc(verif)}; voltamos a confirmar na primeira semana de janeiro de 2027. Em caso de dúvida, a resposta oficial é da APA. Esta página não é parecer jurídico.</p>
</section>`;
}

function formulario({ pacote, esc }) {
  const p = PACOTES_T05[pacote];
  const id = (n) => `m5${pacote.toLowerCase()}-${n}`;
  return `<form class="m5-form" data-t05="${pacote}" data-preco="${esc(p.preco)}" method="post" action="/api/pedido" novalidate>
<p class="m5-fallback">Para fazer o pedido, ative o JavaScript e <a href="/${p.pagina}/">recarregue a página</a> ou abra esta página noutro navegador.</p>
<fieldset disabled style="border:0;padding:0;margin:0;min-width:0">
<label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
<label for="${id("nome")}">O seu nome</label><input id="${id("nome")}" type="text" name="nome" required autocomplete="name" maxlength="80">
<label for="${id("empresa")}">Empresa</label><input id="${id("empresa")}" type="text" name="empresa" required autocomplete="organization" maxlength="120">
<label for="${id("email")}">Email</label><input id="${id("email")}" type="email" name="email" required autocomplete="email" placeholder="geral@empresa.pt">
<label for="${id("msg")}">Mensagem (opcional)</label><textarea id="${id("msg")}" name="msg" maxlength="1000" placeholder="Por exemplo: quantos estabelecimentos têm e que resíduos produzem."></textarea>
<label class="consent"><input type="checkbox" name="consent" value="1"> <span>Aceito que o datalimite.pt me contacte por email sobre este pedido. Guardamos só o que escrever aqui e não passamos o contacto a ninguém (<a href="/privacidade/">privacidade</a>).</span></label>
<p class="fine m5-dados" style="color:var(--muted)">Os documentos que nos enviarem servem só para preparar a vossa folha e os avisos. Apagamo-los até 90 dias depois do fim do serviço, exceto o que a lei obriga a guardar para a fatura.</p>
<div class="ts"></div>
<p><button class="btn" type="submit">Quero este serviço</button></p>
</fieldset>
<p class="msg" role="status" aria-live="polite"></p>
<p class="fine" style="color:var(--muted)">Este botão é um pedido, não uma compra: não cobra nada. Preço deste serviço: ${esc(p.preco)}. Só há fatura depois de falarmos e de aceitarem por escrito.</p>
</form>`;
}

const CLIENT = (sitekey) => `
(function(){
var toggle=document.querySelector('.m5-toggle');
function isOpen(){return toggle.getAttribute('aria-expanded')==='true'}
function closeMenu(){toggle.setAttribute('aria-expanded','false')}
toggle.addEventListener('click',function(){toggle.setAttribute('aria-expanded',String(!isOpen()))});
document.addEventListener('keydown',function(e){
  if(e.key==='Escape' && isOpen()){closeMenu();toggle.focus()}
});
function closeOutside(e){
  if(isOpen() && !toggle.parentElement.contains(e.target))closeMenu();
}
document.addEventListener('click',closeOutside);
document.addEventListener('focusin',closeOutside);
window.addEventListener('resize',function(){if(window.innerWidth>820)closeMenu()});
var TSK=${JSON.stringify(sitekey)};
var q=new URLSearchParams(location.search),u={};['utm_source','utm_medium','utm_campaign','utm_content'].forEach(function(k){if(q.get(k))u[k]=q.get(k).slice(0,80)});
// Cada envio tem o seu widget e prazo. Uma resposta tardia só conhece a tentativa antiga.
function tsToken(f){
  var script,id,timer,done=false;
  return new Promise(function(resolve,reject){
    function finish(token){
      if(done)return;
      done=true;
      if(typeof token==='string' && token.trim() && token.length<=2048)resolve(token);
      else reject();
    }
    function fail(){finish();return true}
    function render(){
      if(done)return;
      try{
        id=window.turnstile.render(f.querySelector('.ts'),{
          sitekey:TSK,action:'pedido',appearance:'interaction-only',retry:'never',
          callback:finish,'expired-callback':fail,'error-callback':fail,'timeout-callback':fail
        });
      }catch(e){fail()}
    }
    timer=setTimeout(fail,30000);
    if(window.turnstile && window.turnstile.render){render();return}
    script=document.createElement('script');
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async=true;script.onload=render;script.onerror=fail;
    document.head.appendChild(script);
  }).finally(function(){
    done=true;clearTimeout(timer);
    if(script)script.remove();
    if(id!=null)try{window.turnstile.remove(id)}catch(e){}
  });
}
function hit(ev){try{var b=JSON.stringify(Object.assign({p:location.pathname,r:document.referrer.slice(0,200),ev:ev},u));navigator.sendBeacon?navigator.sendBeacon('/api/hit',b):fetch('/api/hit',{method:'POST',body:b,keepalive:true})}catch(e){}}
document.querySelectorAll('form[data-t05]').forEach(function(f){
  var button=f.querySelector('button[type=submit]');
  function retry(message){
    f._busy=0;button.disabled=false;button.textContent='Tentar de novo';
    f.querySelector('.msg').textContent=message;
  }
  f.addEventListener('submit',function(e){e.preventDefault();if(f._busy)return;var m=f.querySelector('.msg'),fd=new FormData(f);
    var body=Object.assign({kind:${JSON.stringify(KIND_T05)},teste:${JSON.stringify(TESTE_T05)},pacote:f.getAttribute('data-t05'),preco:f.getAttribute('data-preco'),nome:(fd.get('nome')||'').trim(),empresa:(fd.get('empresa')||'').trim(),email:(fd.get('email')||'').trim(),msg:fd.get('msg')||'',consent:!!fd.get('consent'),hp:fd.get('website')||'',page:location.pathname,ref:document.referrer.slice(0,200)},u);
    if(body.hp){
      f.elements.website.value='';
      // Um duplo clique não deve reenviar o pedido logo após limpar o campo.
      f._busy=1;button.disabled=true;
      m.textContent='O preenchimento automático ativou a proteção contra robôs. Confirme os dados e tente de novo.';
      setTimeout(function(){retry(m.textContent)},500);return
    }
    if(!body.nome){m.textContent='Escreva o seu nome.';return}
    if(!body.empresa){m.textContent='Escreva o nome da empresa.';return}
    if(!/^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i.test(body.email)){m.textContent='Escreva o seu email.';return}
    if(!body.consent){m.textContent='Confirme que aceita ser contactado sobre este pedido.';return}
    f._busy=1;button.disabled=true;m.textContent='A verificar…';
    tsToken(f).then(async function(t){
      body.ts=t;m.textContent='A registar…';
      var r=await fetch('/api/pedido',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
      var j=await r.json();
      if(!r.ok || j.ok!==true || (j.estado!=='recebido' && j.estado!=='ja-recebido')){
        if(j.code==='hp')f.elements.website.value='';
        retry(j.error||'Não foi possível registar. Tente de novo.');return
      }
      var p=document.createElement('p');p.className='msg';p.setAttribute('role','status');p.setAttribute('tabindex','-1');p.textContent=j.estado==='ja-recebido'?'Já recebemos o vosso pedido para este pacote. Respondemos por email.':'Pedido recebido. Não cobrámos nada. Respondemos por email no máximo em 2 dias úteis.';f.innerHTML='';f.appendChild(p);p.focus();if(j.estado==='recebido'&&!body.email.toLowerCase().includes('+teste@'))hit('signup')
    },function(){retry('Não foi possível concluir a verificação. Tente de novo.')})
    .catch(function(){retry('Sem ligação. Tente de novo.')})
  });
  f.querySelector('fieldset').disabled=false;
  f.querySelector('.m5-fallback').hidden=true;
});
})();`.trim();

const QUEM = `<p><strong>Quem responde e quando:</strong> a equipa do datalimite.pt, por email, para o endereço que deixarem no formulário, no máximo em 2 dias úteis depois do pedido.</p>`;
const NAO_FAZEMOS = `<li>Não damos parecer jurídico. Não somos consultores de ambiente nem advogados; em caso de dúvida sobre a obrigação, a resposta oficial é da APA.</li>
<li>Não entregamos o mapa em vosso nome: quem o submete na plataforma da APA são vocês, com as vossas credenciais.</li>
<li>Não garantimos o resultado junto da APA.</li>
<li>A taxa SIRER da APA, que é paga por vocês à APA e tem de estar paga para submeter o mapa.</li>`;

function fontes(esc, verif) {
  return `<h2>Fontes oficiais</h2>
<ul class="src"><li><a href="${FONTE.apa}">APA: Mapa Integrado de Registo de Resíduos (MIRR)</a></li><li><a href="${FONTE.siliamb}">Apoio SILiAmb: Obrigatoriedade de registo de dados</a></li></ul>
<p class="src">Informação geral, verificada a ${esc(verif)} nas páginas oficiais acima. Não substitui a consulta da APA.</p>`;
}

// ---------------- Pacote A: MIRR preparado (ângulo: o prazo de 31 de março, uma vez, sem stress) ----------------
function corpoA({ esc, verif }) {
  const p = PACOTES_T05.A;
  return `
<p class="crumbs"><a href="/">Início</a> › Mapa de resíduos</p>
<h1>O mapa de resíduos (MIRR) preparado antes de 31 de março</h1>
<p class="answer">O MIRR com os dados de 2026 entrega-se na plataforma da APA até <strong>31 de março de 2027</strong>. Primeiro, a lista de quem está obrigado e do que juntar. Se preferirem não tratar disto sozinhos, preparamos os dados por vocês: <a href="#m5-servico">${esc(p.nome)}, ${esc(p.preco)}</a>.</p>
${lista(esc, verif)}
<section aria-labelledby="m5-servico">
<h2 id="m5-servico">${esc(p.nome)}: o mapa deste ano pronto a entregar</h2>
<div class="m5-preco"><p class="v">${esc(p.preco)}</p><p>Pagamento único. Sem mensalidade e sem período mínimo. Cobre o mapa deste ano (dados de 2026) de um estabelecimento.</p></div>
<h3>Como funciona, até 31 de março</h3>
<ol class="m5-passos">
<li><strong>Fazem o pedido</strong> no formulário em baixo. Respondemos por email no máximo em 2 dias úteis.</li>
<li><strong>Vemos convosco se estão obrigados</strong>, critério a critério, com a lista da APA acima (trabalhadores, tipo de resíduos, resíduos perigosos). A decisão final é vossa.</li>
<li><strong>Juntam os documentos</strong> com a nossa lista e confirmamos convosco a inscrição no SIRER e o acesso ao SILiAmb.</li>
<li><strong>Recebem a folha de dados preenchida</strong>, campo a campo, pronta a passar para o formulário da APA, e um lembrete antes de 31 de março.</li>
<li><strong>Vocês entregam o mapa</strong> na plataforma da APA, com as vossas credenciais.</li>
</ol>
<h3>Porque a data é certa</h3>
<p>A data e os critérios desta página são os que a APA publica, com a ligação para cada fonte. Não acrescentamos prazos nem obrigações que a APA não escreva.</p>
<p class="m5-cita">APA: «O reporte anual do Mapa Integrado de Registo de Resíduos (MIRR) é obrigatório» para as entidades da lista acima. «A obrigação de reporte decorre do artigo 98.º do Decreto-Lei n.º 102-D/2020, de 10 de dezembro.» <a href="${FONTE.apa}">Ver na APA</a></p>
<h3>Incluído</h3>
<ul>
<li>Verificação, convosco, de que estão obrigados, pelos critérios da APA.</li>
<li>Lista do que juntar para cada estabelecimento.</li>
<li>Verificação da inscrição no SIRER e do acesso ao SILiAmb.</li>
<li>Folha de dados preenchida, campo a campo, com o que nos enviarem.</li>
<li>Um lembrete por email antes de 31 de março.</li>
</ul>
<h3>Não incluído</h3>
<ul>
${NAO_FAZEMOS}
<li>Outros prazos ambientais ao longo do ano e o mapa dos anos seguintes.</li>
<li>Recolha de resíduos, guias ou licenças.</li>
</ul>
<h3>Pagamento</h3>
<p>${esc(p.preco)}, uma só vez. Só há fatura depois de vermos convosco o vosso caso e de aceitarem por escrito. Sem mensalidade e sem renovação.</p>
${QUEM}
</section>
<section class="m5-box" aria-labelledby="m5-form-a"><h2 id="m5-form-a">Pedir o ${esc(p.nome)}</h2>
${formulario({ pacote: "A", esc })}
</section>
${fontes(esc, verif)}`;
}

// ---------------- Pacote B: Prazos ambientais do ano (ângulo: um calendário, não uma corrida) ----------------
function corpoB({ esc, verif }) {
  const p = PACOTES_T05.B;
  const colunas = ['Quando', 'O que fazemos', 'Fonte'];
  const linhas = [
    [
      `Janeiro`,
      `Vemos convosco se estão obrigados ao MIRR e o que juntar. Abre a campanha (1 de janeiro).`,
      `<a href="${FONTE.apa}">APA</a>`,
    ],
    [
      `Fevereiro e março`,
      `Folha de dados do mapa preenchida, campo a campo, e lembretes antes de 31 de março.`,
      `<a href="${FONTE.apa}">APA</a>`,
    ],
    [
      `Abril a novembro`,
      `Um lembrete por cada prazo ambiental que vos diga respeito e que tenha fonte oficial publicada. Se não houver nenhum, não enviamos nada.`,
      `A indicada em cada lembrete`,
    ],
    [
      `Antes do fim dos 12 meses`,
      `Aviso da campanha seguinte do MIRR (abre a 1 de janeiro, regra anual da APA) e pergunta se querem continuar.`,
      `<a href="${FONTE.apa}">APA</a>`,
    ],
  ];
  return `
<p class="crumbs"><a href="/">Início</a> › Prazos ambientais</p>
<h1>As datas ambientais da vossa empresa, com fonte oficial, durante 12 meses</h1>
<p class="answer">O primeiro prazo ambiental do ano é o mapa de resíduos (MIRR): entrega na plataforma da APA de 1 de janeiro a <strong>31 de março de 2027</strong>. Primeiro, a lista de quem está obrigado. Depois, como acompanhamos este e os outros prazos com fonte oficial durante 12 meses: <a href="#m5-servico">${esc(p.nome)}, ${esc(p.preco)}</a>.</p>
${lista(esc, verif)}
<section aria-labelledby="m5-servico">
<h2 id="m5-servico">${esc(p.nome)}: 12 meses de prazos, a começar pelo mapa</h2>
<div class="m5-preco"><p class="v">${esc(p.preco)}</p><p>12 meses a contar do dia em que aceitarem. Pago uma vez, no início. <strong>Sem renovação automática.</strong></p></div>
<h3>O vosso ano, mês a mês</h3>
<table role="table" class="m5-t m5-calendario"><caption class="src">O que acontece durante os 12 meses (exemplo para quem começa em janeiro)</caption>
<thead role="rowgroup"><tr role="row">${colunas.map((coluna) => `<th role="columnheader" scope="col">${coluna}</th>`).join("")}</tr></thead>
<tbody role="rowgroup">
${linhas.map((linha) => `<tr role="row">${linha.map((valor, i) =>
  `<td role="cell"><span class="rotulo-coluna" aria-hidden="true">${colunas[i]}</span>${valor}</td>`
).join("")}</tr>`).join("\n")}
</tbody></table>
<h3>Como é um lembrete</h3>
<div class="m5-lembrete"><p><strong>Exemplo.</strong> Assunto: Mapa de resíduos (MIRR): o prazo acaba a 31 de março</p>
<p>O mapa de resíduos com os dados de 2026 entrega-se na plataforma da APA até 31 de março de 2027. Pelo que nos disseram, o vosso estabelecimento está obrigado. A folha de dados está pronta: falta entregar com as vossas credenciais.</p>
<p>Fonte: APA, Mapa Integrado de Registo de Resíduos (MIRR), ${esc(FONTE.apa.replace("https://", ""))}</p></div>
<p>Cada lembrete diz a data, o que fazer e a ligação para a fonte oficial. Sem fonte oficial, não há lembrete.</p>
<h3>Incluído</h3>
<ul>
<li>Tudo o que está no mapa deste ano: verificação de que estão obrigados (critérios da APA), lista do que juntar por estabelecimento, verificação do SIRER e do SILiAmb, folha de dados preenchida campo a campo.</li>
<li>Durante 12 meses, lembretes por email dos prazos ambientais com fonte oficial (APA, SILiAmb, Diário da República) que se apliquem ao vosso estabelecimento, cada um com a ligação para a fonte.</li>
<li>Aviso da campanha seguinte do MIRR antes de os 12 meses acabarem.</li>
</ul>
<h3>Não incluído</h3>
<ul>
${NAO_FAZEMOS}
<li>Prazos sem fonte oficial publicada.</li>
<li>A preparação do mapa do ano seguinte: só se decidirem continuar.</li>
</ul>
<h3>Pagamento e duração</h3>
<p>${esc(p.preco)}, pago uma vez, no início dos 12 meses. Só há fatura depois de vermos convosco o vosso caso e de aceitarem por escrito. <strong>Não renova sozinho:</strong> no fim dos 12 meses o serviço acaba. Se quiserem outro ano, perguntamos antes e só continua com um novo sim vosso.</p>
${QUEM}
</section>
<section class="m5-box" aria-labelledby="m5-form-b"><h2 id="m5-form-b">Pedir os ${esc(p.nome)}</h2>
${formulario({ pacote: "B", esc })}
</section>
${fontes(esc, verif)}`;
}

export function cabecalhosT05() {
  return Object.values(PAGINAS_T05).map((pg) => `/${pg}/*\n  X-Robots-Tag: noindex\n`).join("");
}

export function mirrPacotes({ modo, layout, write, urls, esc, fmt, SITE, sitekey }) {
  if (!["previa", "publico"].includes(modo)) throw new Error("MIRR_PACOTES tem de ser «previa» ou «publico»");
  if (modo === "publico" && !/^\d{4}-\d{2}-\d{2}$/.test(APROVADO_NUNO_T05)) throw new Error("Publicação bloqueada: falta a data do sim do Nuno ao T05.");
  const verif = fmt(VERIFICADO_T05);
  const script = `<script>${CLIENT(sitekey)}</script>`;
  const defs = [
    { pagina: PAGINAS_T05.A, body: corpoA({ esc, verif }), title: `Mapa de resíduos (MIRR) preparado antes de 31 de março | ${SITE}`, description: "O MIRR com os dados de 2026 entrega-se na plataforma da APA até 31 de março de 2027. Quem está obrigado, o que juntar e o serviço MIRR preparado." },
    { pagina: PAGINAS_T05.B, body: corpoB({ esc, verif }), title: `Prazos ambientais do ano, a começar pelo mapa de resíduos | ${SITE}`, description: "O mapa de resíduos (MIRR) entrega-se até 31 de março de 2027. Quem está obrigado e como acompanhamos os prazos ambientais com fonte oficial durante 12 meses." },
  ];
  for (const x of defs) {
    const canonical = `/${x.pagina}/`;
    if (urls.includes(canonical)) throw new Error("Página duplicada: " + canonical);
    // Páginas de campanha: noindex sempre (também depois de publicadas) e nunca no sitemap.
    write(`${x.pagina}/index.html`, layout({ wrapNavLinks: menuMovel, title: x.title, description: x.description, canonical, body: x.body + script, noindex: true, updated: VERIFICADO_T05, extraCss: x.pagina === PAGINAS_T05.B ? CSS + CSS_TABELA : CSS }));
  }
}
