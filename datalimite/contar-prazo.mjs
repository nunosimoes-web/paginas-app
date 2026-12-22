// datalimite.pt: página-ferramenta /contar-prazo-judicial/ (PRÉ-VISUALIZAÇÃO, noindex).
// Só é gerada com FERRAMENTAS_PREVIEW=1; sem essa variável o build de produção fica byte a byte igual ao anterior.
// Dados: feriados e férias vêm de lib/calendario-judicial.mjs (regra da lei), feriados municipais de municipios.json
// e as férias publicadas de data/outros.json são confrontadas com a regra (se divergirem, o build falha).
import fs from "node:fs";
import path from "node:path";
import { holidays, emFerias, somar, feriasJudiciais } from "./lib/calendario-judicial.mjs";
import { REGRAS } from "./lib/prazo-judicial.mjs";

export const PAGINA = "contar-prazo-judicial";
export const LIGACAO = `<p><a class="btn ghost" href="/${PAGINA}/">Calcular o último dia do seu prazo judicial →</a></p>`;
const verificado = "2026-12-22";

// Férias publicadas (data/outros.json) têm de coincidir, dia a dia, com a regra do art. 28.º da LOSJ.
export function confrontarFerias(all) {
  const publicadas = all.filter((p) => p.id.startsWith("ferias-judiciais-") && p.data_inicio && p.data_fim);
  const dias = new Set();
  for (const p of publicadas) for (let d = p.data_inicio; d <= p.data_fim; d = somar(d, 1)) dias.add(d);
  for (const d of dias) if (!emFerias(d)) throw new Error("Férias publicadas fora da regra da LOSJ: " + d);
  // Ano 2027 completo: toda a regra tem de estar publicada.
  for (let d = "2027-01-01"; d <= "2027-12-31"; d = somar(d, 1)) if (emFerias(d) && !dias.has(d)) throw new Error("Férias da regra sem página: " + d);
  return publicadas.length;
}

export function ferramentaPrazo({ layout, write, urls, modified, esc, all, cities, ROOT }) {
  confrontarFerias(all);
  const nacional = all.find((p) => p.id === "feriados-nacionais-2027");
  if (!nacional || nacional.datas.join() !== holidays(2027).map(([d]) => d).join()) throw new Error("Feriados nacionais divergentes da regra");

  const municipais = {};
  for (const c of cities) municipais[c.titulo] = [c.data_fim];
  const anosMunicipais = [...new Set(cities.map((c) => +c.data_fim.slice(0, 4)))].sort();
  const dados = JSON.stringify({ municipais, anosMunicipais }).replace(/</g, "\\u003c");
  const concelhos = cities.map((c) => c.titulo).sort((a, b) => a.localeCompare(b, "pt"));

  const canonical = `/${PAGINA}/`;
  if (urls.includes(canonical)) throw new Error("Página duplicada: " + canonical);
  // Pré-visualização: fora do sitemap, fora de qualquer lista (noindex).

  const css = `<style>
.ferr{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px;margin:18px 0 26px}
.ferr form{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.ferr label,.ferr legend{font-weight:700;font-size:15px;display:block;margin-bottom:6px}
.ferr input[type=date],.ferr input[type=number],.ferr select{font:inherit;width:100%;padding:11px 12px;border:1px solid #8a8f9a;border-radius:10px;background:#fff;color:var(--ink)}
.ferr .ajuda{font-size:14px;color:var(--muted);margin:5px 0 0}
.ferr .linha{grid-column:1/-1;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.ferr .chk{display:flex;gap:10px;align-items:flex-start;font-weight:600}
.ferr .chk input{margin-top:5px;width:20px;height:20px;flex:none}
#res{margin-top:22px}
#res .erro{color:#8f0a22;font-weight:700}
.dia-fim{font-size:clamp(26px,5vw,40px);font-weight:800;line-height:1.15;border-left:4px solid var(--red);padding:4px 0 4px 18px;margin:0 0 18px}
.aviso{border:2px solid var(--amber);background:#fff7ec;border-radius:12px;padding:14px 16px;margin:0 0 16px}
.aviso h2{margin:0 0 6px;font-size:18px;color:var(--amber)}#res h2{font-size:20px}.aviso p{margin:0}
.notas{font-size:15px;color:var(--muted);padding-left:20px}.notas li{margin:4px 0}
.passos{width:100%;border-collapse:collapse;font-size:15px;margin:10px 0}
.passos th,.passos td{text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--line)}
.passos thead{background:var(--ink);color:#fff}.passos tr.t td,.passos tr.s td{background:#f6f3ec}.passos tr.f td{background:#fde9ec;font-weight:700}
.passos .reg a{white-space:normal}
details.det>summary{cursor:pointer;font-weight:700;margin:8px 0}
@media(max-width:600px){.passos thead{position:absolute;left:-9999px}.passos,.passos tbody,.passos tr,.passos td{display:block;width:100%}.passos tr{border-bottom:1px solid var(--line);padding:8px 4px}.passos td{border:0;padding:2px 4px}.passos td:first-child{font-weight:700}.passos td.reg{font-size:13px;color:var(--muted)}.passos td:empty{display:none}}
</style>`;

  const fontes = [
    ["Código de Processo Civil, artigo 138.º (Regra da continuidade dos prazos)", REGRAS.cpc138_1.url, "O prazo processual, estabelecido por lei ou fixado por despacho do juiz, é contínuo, suspendendo-se, no entanto, durante as férias judiciais, salvo se a sua duração for igual ou superior a seis meses ou se tratar de atos a praticar em processos que a lei considere urgentes."],
    ["Código de Processo Civil, artigo 138.º, n.º 2", REGRAS.cpc138_2.url, "Quando o prazo para a prática do ato processual terminar em dia em que os tribunais estiverem encerrados, transfere-se o seu termo para o 1.º dia útil seguinte."],
    ["Lei n.º 62/2013 (LOSJ), artigo 28.º", REGRAS.losj28.url, "As férias judiciais decorrem de 22 de dezembro a 3 de janeiro, do domingo de Ramos à segunda-feira de Páscoa e de 16 de julho a 31 de agosto."],
    ["Código Civil, artigo 279.º", REGRAS.cc279b.url, "Na contagem de qualquer prazo não se inclui o dia, nem a hora, se o prazo for de horas, em que ocorrer o evento a partir do qual o prazo começa a correr. O prazo que termine em domingo ou dia feriado transfere-se para o primeiro dia útil; aos domingos e dias feriados são equiparadas as férias judiciais, se o acto sujeito a prazo tiver de ser praticado em juízo."],
    ["Código do Trabalho, artigo 234.º (feriados nacionais)", REGRAS.ct234.url, ""],
    ["Feriados municipais 2027 (lista do datalimite.pt, com a fonte de cada concelho)", "/feriados-municipais-2027/", ""],
    ["Feriados regionais dos Açores", REGRAS.acores.url, "Segunda-Feira do Espírito Santo, Dia da Região"],
    ["Feriados regionais da Madeira", REGRAS.madeira.url, "1 de julho, 26 de dezembro e (DLR n.º 17/2024/M) 2 de abril"],
  ];
  const faq = [
    ["As férias judiciais contam para o prazo?", "Em regra, não: o prazo processual civil suspende-se durante as férias judiciais. Contam, porém, se o prazo for de seis meses ou mais ou se o ato for praticado num processo urgente."],
    ["E se o último dia for sábado, domingo ou feriado?", "O termo passa para o primeiro dia útil seguinte, porque os tribunais estão encerrados (CPC, art. 138.º, n.º 2)."],
    ["Que data devo escrever como data da notificação?", "A data em que a notificação se considera feita. Para os advogados, a notificação eletrónica presume-se feita no terceiro dia posterior ao do envio, ou no primeiro dia útil seguinte (CPC, art. 248.º, n.º 1)."],
  ];
  const jsonld = [{
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  }];

  const body = `${css}<p class="crumbs"><a href="/">Início</a> › <a href="/sector/juristas/">Juristas</a> › Contar prazo judicial</p>
<article>
<h1>Qual é o último dia do meu prazo judicial?</h1>
<p class="answer">Em processo civil, o prazo conta-se seguido, mas <strong>suspende-se nas férias judiciais</strong> (22 de dezembro a 3 de janeiro, do domingo de Ramos à segunda-feira de Páscoa e 16 de julho a 31 de agosto). Escreva a data da notificação e os dias do prazo e veja o último dia, com a regra de cada passo.</p>
<p class="verif">Regras lidas nas fontes oficiais a ${esc("22 de dezembro de 2026")}</p>
<div class="ferr">
<noscript><p><strong>Esta ferramenta precisa de JavaScript.</strong> Sem ele, use as regras abaixo e o <a href="/ferias-judiciais-natal-2026-2027/">calendário das férias judiciais</a>.</p></noscript>
<form id="f" novalidate>
<div><label for="inicio">Data da notificação</label><input id="inicio" name="inicio" type="date" min="2016-01-01" max="2040-12-31" required aria-describedby="a-inicio"><p class="ajuda" id="a-inicio">A data em que a notificação se considera feita (CPC, art. 248.º, n.º 1). Esse dia não conta.</p></div>
<div><label for="dias">Número de dias do prazo</label><input id="dias" name="dias" type="number" inputmode="numeric" min="1" max="1100" step="1" required aria-describedby="a-dias"><p class="ajuda" id="a-dias">Por exemplo, 10, 20 ou 30 dias.</p></div>
<div><label for="regiao">Região do tribunal</label><select id="regiao" name="regiao"><option value="continente">Continente</option><option value="acores">Açores</option><option value="madeira">Madeira</option></select></div>
<div><label for="concelho">Concelho do tribunal (opcional)</label><select id="concelho" name="concelho" aria-describedby="a-conc"><option value="">Não indicar</option>${concelhos.map((c) => `<option>${esc(c)}</option>`).join("")}</select><p class="ajuda" id="a-conc">Para aplicar o feriado municipal (só verificado para 2027).</p></div>
<div class="linha"><label class="chk" for="urgente"><input id="urgente" name="urgente" type="checkbox"><span>O processo ou o ato é urgente (as férias judiciais não suspendem o prazo)</span></label></div>
<div class="linha"><button class="btn" type="submit">Calcular o último dia</button></div>
</form>
<div id="res" role="status" aria-live="polite"></div>
</div>
<h2>Como contamos</h2>
<ol>
<li><strong>O dia da notificação não conta.</strong> O primeiro dia do prazo é o seguinte (Código Civil, art. 279.º, al. b).</li>
<li><strong>O prazo é contínuo</strong>: sábados, domingos e feriados contam (CPC, art. 138.º, n.º 1).</li>
<li><strong>As férias judiciais suspendem o prazo</strong>: esses dias não contam e a contagem retoma no dia a seguir (CPC, art. 138.º, n.º 1; LOSJ, art. 28.º).</li>
<li><strong>Se o último dia cair num dia em que o tribunal está encerrado</strong> (sábado, domingo, feriado, ou férias judiciais quando o prazo não foi suspenso), o termo passa para o primeiro dia útil seguinte (CPC, art. 138.º, n.º 2; Código Civil, art. 279.º, al. e).</li>
</ol>
<h2>Quando a regra é outra</h2>
<ul>
<li><strong>Processos urgentes:</strong> as férias judiciais não suspendem o prazo. A lei é que diz quais são urgentes.</li>
<li><strong>Prazos de seis meses ou mais:</strong> as férias judiciais também não os suspendem.</li>
<li><strong>Outros processos:</strong> penal, administrativo, tributário, laboral e de insolvência têm regras próprias. A ferramenta aplica o Código de Processo Civil.</li>
<li><strong>Prazos de direito material</strong> (caducidade, prescrição) têm regras próprias.</li>
<li><strong>Tolerâncias de ponto:</strong> não estão incluídas.</li>
</ul>
<section class="faq"><h2>Perguntas frequentes</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<h2>Fontes</h2>
${fontes.map(([nome, url, cit]) => `<p class="src"><a href="${esc(url)}">${esc(nome)}</a>${cit ? ` · <q>${esc(cit)}</q>` : ""}</p>`).join("")}
<div class="box" role="note"><p><strong>Isto é informação geral, não aconselhamento jurídico.</strong> O resultado depende da natureza do processo, do tribunal e da data em que a notificação se considera feita. Confirme sempre o prazo na fonte oficial e, em caso de dúvida, fale com o seu advogado ou com a secretaria do tribunal. O datalimite.pt não responde por prazos perdidos.</p></div>
<p>Encontrou um erro? <a href="/sobre/#erro">Diga-nos</a>. Veja também as <a href="/ferias-judiciais-natal-2026-2027/">férias judiciais do Natal</a> e os <a href="/feriados-nacionais-2027/">feriados nacionais de 2027</a>.</p>
</article>
<script type="application/json" id="dados">${dados}</script>
<script type="module" src="/${PAGINA}/ui.mjs"></script>`;

  modified.set(canonical, verificado);
  write(
    `${PAGINA}/index.html`,
    layout({
      canonical,
      title: "Contar prazo judicial: último dia, férias judiciais e feriados",
      description: "Indique a data da notificação e os dias do prazo e veja o último dia, com as férias judiciais, os feriados e a regra de cada passo.",
      updated: verificado, noindex: true, jsonld, body,
    }),
  );
  for (const f of ["calendario-judicial.mjs", "prazo-judicial.mjs"]) write(`${PAGINA}/${f}`, fs.readFileSync(path.join(ROOT, "lib", f), "utf8"));
  write(`${PAGINA}/ui.mjs`, fs.readFileSync(path.join(ROOT, "contar-prazo-ui.mjs"), "utf8"));
  return { feriasPeriodos: feriasJudiciais(2027).length };
}
