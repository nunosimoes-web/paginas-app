// datalimite.pt — hub /pagamentos-seguranca-social-2027/ (pré-visualização noindex).
// Fonte única: pagamentos/pagamentos-ss-2027.json. Só entram datas que constem do PDF oficial do mês.
// Meses sem PDF ficam «ainda não publicado pela Segurança Social»; nunca se estimam datas.
import fs from "node:fs";
import path from "node:path";

export const HUB_PAG = "/pagamentos-seguranca-social-2027/";
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const CSS = `<style>
.pg-wrap{overflow-x:auto;margin:12px 0 4px}
table.pg{border-collapse:collapse;width:100%;min-width:640px;font-size:15px;background:var(--card)}
table.pg caption{text-align:left;font-weight:700;padding:0 0 8px}
table.pg th,table.pg td{border:1px solid var(--line);padding:9px 11px;text-align:left;vertical-align:top}
table.pg thead th{background:#f3f1ea}
table.pg td.nao{color:var(--amber);font-weight:650}
.pg-wrap:focus-visible{outline:3px solid var(--red);outline-offset:2px}
table.pg q{display:block;margin-top:4px;font-size:13px;color:var(--muted);font-style:italic}
.pg-nav{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:24px 0 0}
</style>`;

export function carregar(ROOT) {
  const dados = JSON.parse(fs.readFileSync(path.join(ROOT, "pagamentos", "pagamentos-ss-2027.json"), "utf8"));
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  const ids = new Set();
  for (const m of dados.meses) {
    const k = `${m.ano}-${m.mes}`;
    if (ids.has(k)) throw new Error("Mês duplicado: " + k); ids.add(k);
    if (m.estado === "nao_publicado") {
      if (m.linhas.length || m.pdf_url) throw new Error(`Mês não publicado com datas ou PDF: ${k}`);
      if (!iso.test(m.verificado_em)) throw new Error("verificado_em inválido: " + k);
    } else if (m.estado === "publicado") {
      if (!/^https:\/\/www\.seg-social\.pt\//.test(m.pdf_url) || !iso.test(m.lido_em) || !m.linhas.length) throw new Error("Mês publicado sem PDF oficial, leitura ou linhas: " + k);
      for (const l of m.linhas) {
        if (!iso.test(l.transferencia) || !l.citacao) throw new Error(`Linha inválida ${k}/${l.id}`);
      }
    } else throw new Error("Estado inválido: " + k);
  }
  return dados;
}

export function paginasPagamentos({ layout, write, esc, BASE, TODAY, ROOT, fmt, diaSemana, signupBox }) {
  const dados = carregar(ROOT);
  const NP = dados.texto_nao_publicado;
  const Np = NP[0].toUpperCase() + NP.slice(1);
  const nomeMes = (m) => `${MESES[m.mes - 1]} de ${m.ano}`;
  const url = (m) => (m.ano === 2027 ? `${HUB_PAG}${m.slug}/` : `${HUB_PAG}#${m.slug}`);
  const t = (iso) => `<time datetime="${iso}">${esc(fmt(iso))}</time>`;
  const fonteCel = (m, l) => `<a href="${esc(m.pdf_url)}">PDF oficial da Segurança Social</a>, lido a ${t(m.lido_em)}<q>${esc(l.citacao)}</q>`;
  const tabelaPublicada = (m) => {
    const linhas = [...m.linhas].sort((a, b) => a.transferencia.localeCompare(b.transferencia));
    return `<div class="pg-wrap" tabindex="0" role="region" aria-label="Tabela: Pagamentos de ${esc(nomeMes(m))}"><table class="pg" id="tabela-${m.slug}"><caption>Pagamentos de ${esc(nomeMes(m))} (calendário oficial)</caption><thead><tr><th scope="col">Pagamento por transferência</th><th scope="col">Prestação</th><th scope="col">Vale de correio</th><th scope="col">Fonte e citação</th></tr></thead><tbody>${linhas.map((l) => `<tr data-linha="${esc(l.id)}"><td>${t(l.transferencia)} <small>(${esc(diaSemana(l.transferencia))})</small></td><td>${esc(l.prestacao)}</td><td>${l.vale_correio_a_partir ? `a partir de ${t(l.vale_correio_a_partir)}` : "Não aplicável"}</td><td>${fonteCel(m, l)}</td></tr>`).join("")}</tbody></table></div>`;
  };
  const tabelaPendente = (m) => `<div class="pg-wrap" tabindex="0" role="region" aria-label="Tabela: Pagamentos de ${esc(nomeMes(m))}"><table class="pg" id="tabela-${m.slug}"><caption>Pagamentos de ${esc(nomeMes(m))}</caption><thead><tr><th scope="col">Prestação</th><th scope="col">Data de pagamento</th></tr></thead><tbody>${dados.grupos.map((g) => `<tr data-grupo="${esc(g.id)}"><th scope="row">${esc(g.nome)}</th><td class="nao">${esc(NP)}</td></tr>`).join("")}</tbody></table></div>`;
  const tabela = (m) => (m.estado === "publicado" ? tabelaPublicada(m) : tabelaPendente(m));

  const publicados = dados.meses.filter((m) => m.estado === "publicado");
  const ultimo = publicados[publicados.length - 1];
  const crumbs = (extra) => `<p class="crumbs"><a href="/">Início</a> › <a href="/sector/particulares/">Particulares</a> ›${extra}</p>`;
  const jsonldCrumbs = (nome, canonical) => [{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Início", item: BASE + "/" },
    ...(canonical === HUB_PAG ? [] : [{ "@type": "ListItem", position: 2, name: "Pagamentos da Segurança Social em 2027", item: BASE + HUB_PAG }]),
    { "@type": "ListItem", position: canonical === HUB_PAG ? 2 : 3, name: nome, item: BASE + canonical }] }];
  const oficial = `<p class="src">Fonte oficial: <a href="${esc(dados.pagina_oficial)}">${esc(dados.entidade)} — calendário de pagamentos</a>. Verificado a ${t(TODAY)}.</p>`;
  const aviso = `<p class="note">${esc(dados.regra)}</p>`;

  function respostaMes(m) {
    if (m.estado === "nao_publicado") return `${Np}: o calendário oficial de pagamentos de ${nomeMes(m)} ainda não saiu (verificado a ${fmt(m.verificado_em)}). Não estimamos datas.`;
    const p = m.linhas.find((l) => l.id === "pensoes");
    return `Em ${nomeMes(m)}, as pensões são pagas a ${fmt(p.transferencia)} por transferência bancária (${diaSemana(p.transferencia)}). ${m.nota_oficial.split(". ").slice(1).join(". ")}`.trim();
  }

  const paginas = [];
  // Hub
  {
    const meses27 = dados.meses.filter((m) => m.ano === 2027);
    const n27 = meses27.filter((m) => m.estado === "publicado").length;
    const body = `${CSS}${crumbs(" Pagamentos em 2027")}
<h1>Quando paga a Segurança Social em 2027? Calendário de pagamentos mês a mês</h1>
<p class="lead">${n27 === 0 ? `A Segurança Social publica as datas de pagamento mês a mês, num PDF oficial. A ${fmt(TODAY)}, nenhum mês de 2027 está publicado: todos ficam como «${esc(NP)}» e as datas só entram quando o PDF sair.` : `Já estão publicados ${n27} meses de 2027; os restantes ficam como «${esc(NP)}».`}</p>
${aviso}
<h2>2027, mês a mês</h2>
<div class="pg-wrap" tabindex="0" role="region" aria-label="Tabela: Estado do calendário oficial de cada mês de 2027"><table class="pg" id="meses-2027"><caption>Estado do calendário oficial de cada mês de 2027</caption><thead><tr><th scope="col">Mês</th><th scope="col">Estado</th><th scope="col">PDF oficial</th></tr></thead><tbody>${meses27.map((m) => `<tr data-mes="${m.slug}"><th scope="row"><a href="${url(m)}">${esc(nomeMes(m))}</a></th><td${m.estado === "publicado" ? "" : ' class="nao"'}>${m.estado === "publicado" ? "Publicado" : esc(NP)}</td><td>${m.pdf_url ? `<a href="${esc(m.pdf_url)}">PDF</a>` : "—"}</td></tr>`).join("")}</tbody></table></div>
<h2 id="${ultimo.slug}">Último calendário publicado: ${esc(nomeMes(ultimo))}</h2>
<p>${esc(respostaMes(ultimo))}</p>
${tabela(ultimo)}
<h2>Como lemos o calendário</h2>
<ul>
<li>Só aparece uma data se constar do PDF oficial do mês; cada linha leva a citação do PDF e a data em que o lemos.</li>
<li>Pagamentos por vale de correio começam na data indicada no PDF; as rendas, o Fundo de Garantia Salarial e o subsídio por suspensão da atividade cultural são só por transferência.</li>
<li>Quando o dia habitual cai num feriado, o PDF diz quando é antecipado. Veja os <a href="/feriados-nacionais-2027/">feriados nacionais de 2027</a>.</li>
</ul>
${oficial}
${signupBox(["particulares"])}`;
    paginas.push({ id: "hub", rel: HUB_PAG, html: layout({ title: "Quando paga a Segurança Social em 2027? Calendário de pagamentos | datalimite.pt", description: `Datas de pagamento da Segurança Social em 2027, mês a mês, com o PDF oficial de cada mês. Meses ainda sem PDF ficam assinalados, sem datas estimadas.`, canonical: HUB_PAG, body, jsonld: jsonldCrumbs("Quando paga a Segurança Social em 2027?", HUB_PAG), noindex: true }) });
  }
  // Meses 2027
  const meses27 = dados.meses.filter((m) => m.ano === 2027);
  meses27.forEach((m, i) => {
    const prev = meses27[i - 1], next = meses27[i + 1];
    const canonical = url(m);
    const body = `${CSS}${crumbs(` <a href="${HUB_PAG}">Pagamentos em 2027</a> › ${esc(MESES[m.mes - 1][0].toUpperCase() + MESES[m.mes - 1].slice(1))}`)}
<h1>Quando paga a Segurança Social em ${esc(nomeMes(m))}?</h1>
<p class="lead answer" data-resposta="${m.estado}">${esc(respostaMes(m))}</p>
${tabela(m)}
${m.estado === "nao_publicado" ? `<p>Quando a Segurança Social publicar o PDF de ${esc(nomeMes(m))}, esta tabela passa a ter cada prestação com a data oficial, a citação do PDF e a data de leitura. O último calendário publicado é o de <a href="${HUB_PAG}#${ultimo.slug}">${esc(nomeMes(ultimo))}</a>, que não serve para prever ${esc(nomeMes(m))}.</p>` : ""}
${oficial}
<nav class="pg-nav" aria-label="Meses"><span>${prev ? `<a href="${url(prev)}" rel="prev">← ${esc(nomeMes(prev))}</a>` : `<a href="${HUB_PAG}">← Todos os meses</a>`}</span><span>${next ? `<a href="${url(next)}" rel="next">${esc(nomeMes(next))} →</a>` : `<a href="${HUB_PAG}">Todos os meses →</a>`}</span></nav>
${signupBox(["particulares"])}`;
    paginas.push({ id: m.slug, rel: canonical, html: layout({ title: `Quando paga a Segurança Social em ${nomeMes(m)}? | datalimite.pt`, description: `Datas de pagamento da Segurança Social em ${nomeMes(m)}: ${m.estado === "nao_publicado" ? NP : "pensões, abono, desemprego e RSI"}. Fonte oficial e data de verificação.`.slice(0, 158), canonical, body, jsonld: jsonldCrumbs(`Pagamentos em ${nomeMes(m)}`, canonical), noindex: true }) });
  });
  for (const p of paginas) write(p.rel.slice(1) + "index.html", p.html);
  return paginas.map((p) => p.rel);
}
