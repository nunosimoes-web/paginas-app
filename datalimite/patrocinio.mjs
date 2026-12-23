// datalimite.pt — patrocínio de sector (formato e página /patrocinar/).
// Regras do formato (ver trabalho/datalimite/patrocinar-2212/formato.md):
//  - 1 patrocinador por sector; bloco rotulado «Patrocínio», sempre DEPOIS da lista de prazos;
//  - o patrocinador nunca altera uma data, a ordem das datas nem o texto de um prazo;
//  - sem patrocinador em emails; sem preço nesta página;
//  - dados em patrocinio/patrocinios.json (vazio = produção igual a antes) e patrocinio/numeros.json (cada bloco com fonte e data de leitura, G4).
import fs from "node:fs";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const ROTULO = "Patrocínio";
const MAX_MARCA = 60;
const MAX_TEXTO = 160;

export function carregar(dir = new URL("./patrocinio/", import.meta.url), ficheiroPatrocinios = process.env.PATROCINIOS_FILE) {
  const ler = (f) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
  const patrocinios = ficheiroPatrocinios ? JSON.parse(fs.readFileSync(ficheiroPatrocinios, "utf8")) : ler("patrocinios.json");
  return { patrocinios, numeros: ler("numeros.json") };
}

// Falha o build se um patrocínio ou um número não cumprir o formato.
export function validar({ patrocinios, numeros }, sectoresValidos) {
  const erros = [];
  const sec = patrocinios?.sectores;
  if (!sec || typeof sec !== "object" || Array.isArray(sec)) erros.push("patrocinios.sectores tem de ser um objeto (chave = sector: só um patrocinador por sector)");
  for (const [s, e] of Object.entries(sec || {})) {
    if (!sectoresValidos.includes(s)) erros.push(`sector desconhecido: ${s}`);
    if (!e || typeof e.marca !== "string" || !e.marca.trim() || e.marca.length > MAX_MARCA) erros.push(`${s}: marca em falta ou com mais de ${MAX_MARCA} caracteres`);
    if (typeof e?.texto !== "string" || !e.texto.trim() || e.texto.length > MAX_TEXTO) erros.push(`${s}: texto em falta ou com mais de ${MAX_TEXTO} caracteres`);
    if (typeof e?.url !== "string" || !/^https:\/\//.test(e.url)) erros.push(`${s}: url tem de ser https`);
    if (!ISO.test(e?.desde || "") || (e.ate && !ISO.test(e.ate))) erros.push(`${s}: desde/ate têm de ser datas ISO`);
    for (const k of Object.keys(e || {})) if (!["marca", "texto", "url", "desde", "ate"].includes(k)) erros.push(`${s}: campo não permitido «${k}» (o patrocinador não altera datas, ordem nem prazos)`);
  }
  for (const [nome, b] of Object.entries(numeros || {})) {
    if (typeof b?.fonte !== "string" || !b.fonte) erros.push(`numeros.${nome}: falta a fonte`);
    if (!ISO.test(b?.lido_em || "")) erros.push(`numeros.${nome}: falta a data de leitura (lido_em, ISO)`);
  }
  if (erros.length) throw new Error("Patrocínio inválido:\n - " + erros.join("\n - "));
}

// Bloco «Patrocínio» de um sector. Devolve "" se o sector não tem patrocinador (produção = sem alteração).
// Estilos inline de propósito: não toca no CSS global, logo o resto do site fica byte a byte igual.
export function bloco(sector, { patrocinios }, { esc, hoje }, exemplo = null) {
  const e = exemplo || patrocinios.sectores?.[sector];
  if (!e) return "";
  if (!exemplo && ((e.desde && e.desde > hoje) || (e.ate && e.ate < hoje))) return "";
  const marca = exemplo ? `<strong>${esc(e.marca)}</strong>` : `<a href="${esc(e.url)}" rel="sponsored noopener"><strong>${esc(e.marca)}</strong></a>`;
  return `<aside class="patrocinio" aria-label="${ROTULO}" style="margin:28px 0;padding:14px 18px;border:1px solid var(--line);border-left:4px solid var(--muted);border-radius:12px;background:var(--card)">
<p style="margin:0 0 4px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)">${ROTULO}</p>
<p style="margin:0 0 6px">${marca}. ${esc(e.texto)}</p>
<p class="mut" style="margin:0;font-size:14px;color:var(--muted)">O patrocinador não altera datas, a ordem dos prazos nem o texto. <a href="/patrocinar/">Como funciona</a>.</p>
</aside>`;
}

const n = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function pagina({ numeros }, { esc, fmt, layout, SITE, sectorInfo }) {
  const g = numeros.gsc, r = numeros.robos_ia, i = numeros.inscritos;
  const per = `${fmt(g.periodo[0])} a ${fmt(g.periodo[1])}`;
  const perBots = `${fmt(r.periodo[0])} a ${fmt(r.periodo[1])}`;
  const principais = ["empresas", "independentes", "juristas", "estudantes"];
  const linhasGsc = Object.entries(g.sectores).map(([s, v]) => `<tr${principais.includes(s) ? ' style="font-weight:600"' : ""}><th scope="row">${esc(sectorInfo(s).nome)}</th><td>${n(v.impressoes)}</td><td>${n(v.cliques)}</td></tr>`).join("");
  const linhasBots = r.por_robo.map((b) => `<tr><th scope="row">${esc(b.robo)}</th><td>${esc(b.operador)}</td><td>${n(b.pedidos)}</td></tr>`).join("");
  const linhasIns = principais.map((s) => `<tr><th scope="row">${esc(sectorInfo(s).nome)}</th><td>${n(i.confirmados_fora_da_equipa[s] ?? 0)}</td></tr>`).join("");
  const exemplo = bloco("empresas", { patrocinios: { sectores: {} } }, { esc, hoje: "" }, { marca: "Nome da marca patrocinadora", texto: "Uma frase sobre o que a marca faz por quem cumpre estes prazos (exemplo do formato)." });
  const body = `<style>.pt-t{border-collapse:collapse;width:100%;max-width:640px;font-size:16px}.pt-t caption{text-align:left;font-weight:700;padding:0 0 6px}.pt-t th,.pt-t td{border-top:1px solid var(--line);padding:8px 10px;text-align:right}.pt-t th[scope=row],.pt-t thead th:first-child{text-align:left}.pt-n{max-width:760px}.pt-n li{margin:6px 0}</style>
<p class="crumbs"><a href="/">Início</a></p>
<h1>Patrocinar um sector do datalimite.pt</h1>
<p class="lead">Uma marca por sector, sempre identificada como patrocínio, ao lado de prazos que as pessoas já procuram. O patrocinador nunca muda uma data.</p>

<h2>Como funciona</h2>
<ul class="pt-n">
<li><strong>Um patrocinador por sector.</strong> Empresas, Independentes, Juristas, Estudantes e os outros sectores do site. Quem patrocina um sector é o único nesse sector.</li>
<li><strong>Bloco com a etiqueta «${ROTULO}».</strong> Aparece na página do sector, depois da lista de prazos, e nos calendários em PDF desse sector, quando existirem. Nunca aparece dentro de um prazo.</li>
<li><strong>As datas não se negoceiam.</strong> O patrocinador não altera uma data, a ordem dos prazos nem o texto. Cada prazo continua a ter a fonte oficial e a citação que o fixa.</li>
<li><strong>O texto do bloco é aprovado por nós.</strong> A marca dá o nome e uma frase curta; nós aprovamos a frase e a ligação antes de entrar.</li>
<li><strong>Nada nos emails.</strong> Cada email leva uma só marca, a do datalimite.pt.</li>
<li><strong>Sem publicidade programática e sem cookies de publicidade.</strong> Os dados de quem se inscreve não são vendidos nem cedidos.</li>
</ul>

<h2>Como fica o bloco</h2>
<p class="mut">Exemplo do formato, com uma marca fictícia, na página do sector Empresas:</p>
<div style="max-width:640px">${exemplo}</div>

<h2>Os números, com fonte e data</h2>
<p class="mut">Só números lidos na fonte, com a data de leitura. O site é recente: o primeiro registo é de ${fmt(i.primeiro_registo)}.</p>

<table class="pt-t"><caption>Pesquisas no Google, ${esc(per)} (lido a ${fmt(g.lido_em)})</caption>
<thead><tr><th>Sector</th><th>Impressões</th><th>Cliques</th></tr></thead><tbody>${linhasGsc}</tbody>
<tfoot><tr><th scope="row">Total do site</th><td>${n(g.total.impressoes)}</td><td>${n(g.total.cliques)}</td></tr></tfoot></table>
<p class="src">Fonte: ${esc(g.fonte)}. ${esc(g.nota)} Só os sectores com 50 ou mais impressões.</p>

<table class="pt-t" style="margin-top:28px"><caption>Robôs de IA que leram o site, ${esc(perBots)} (lido a ${fmt(r.lido_em)})</caption>
<thead><tr><th>Robô</th><th>Operador</th><th>Pedidos</th></tr></thead><tbody>${linhasBots}</tbody>
<tfoot><tr><th scope="row">Total</th><td>${n(r.paginas)} páginas diferentes</td><td>${n(r.pedidos)}</td></tr></tfoot></table>
<p class="src">Fonte: ${esc(r.fonte)}. ${esc(r.nota)}</p>

<table class="pt-t" style="margin-top:28px"><caption>Inscritos confirmados no alerta semanal, por sector (lido a ${fmt(i.lido_em)})</caption>
<thead><tr><th>Sector</th><th>Inscritos</th></tr></thead><tbody>${linhasIns}</tbody></table>
<p class="src">Fonte: ${esc(i.fonte)}. ${esc(i.nota)} Quando houver inscritos por sector, entram aqui.</p>

<h2 id="proposta">Pedir proposta</h2>
<p>Esta página não tem preços. Diga-nos a marca, o sector que lhe interessa e como nos pode contactar, e respondemos com uma proposta. Usamos o mesmo formulário do resto do site.</p>
<form class="box" data-feedback style="max-width:760px;display:grid;gap:10px">
<label>Marca, sector e o que pretende<br><textarea name="msg" required rows="5" style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px">Pedido de proposta de patrocínio.\nMarca:\nSector:\n</textarea></label>
<label>Email para resposta<br><input type="email" name="email" required style="width:100%;font:inherit;padding:10px;border:1px solid var(--line);border-radius:10px"></label>
<label class="hp">Website <input name="website" tabindex="-1" autocomplete="off"></label>
<div><button class="btn" type="submit">Pedir proposta</button> <span class="msg" role="status" aria-live="polite"></span></div>
</form>

<h2>Perguntas rápidas</h2>
<details><summary>Posso escolher uma data ou pedir que um prazo suba na lista?</summary><p>Não. As datas e a ordem vêm das fontes oficiais.</p></details>
<details><summary>E se a marca for de um sector regulado?</summary><p>Aprovamos cada marca e cada frase antes de entrarem. Podemos recusar.</p></details>
<details><summary>Quanto custa?</summary><p>Não há preço nesta página. Peça proposta acima.</p></details>`;
  return layout({ title: `Patrocinar um sector | ${SITE}`, description: "Uma marca por sector do datalimite.pt, rotulada como patrocínio, sem alterar datas. Números reais com fonte e data.", canonical: "/patrocinar/", noindex: true, body });
}
