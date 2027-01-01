// Versões em inglês (/en/<id>/) das 6 páginas «prazos do imigrante» (job 1538).
// Fonte única: os registos de data/imigrantes.json (datas, URLs, citações em português, relacionados).
// O inglês vive em imigrantes-en.json e só traduz o texto; as datas estruturadas vêm dos registos PT
// (fichas {inicio} e {fim}) e o teste G0 compara as datas e os números do texto EN com o texto PT.
// Com "aprovada": false só se gera em pré-visualização (EN_PREVIEW=1): noindex, fora do sitemap.
// As páginas PT só ganham <link rel="alternate" hreflang> no <head> quando as EN existem (texto PT intacto).
import fs from "node:fs";

const FILE = new URL("./imigrantes-en.json", import.meta.url);
const MES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DIA_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const path = (id) => `/en/${id}/`;

let CACHE;
const load = () => (CACHE ??= JSON.parse(fs.readFileSync(FILE, "utf8")));
const ativo = (data) => data.aprovada || process.env.EN_PREVIEW === "1";

export const dataEN = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MES_EN[m - 1]} ${y}`; };
export const diaMesEN = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MES_EN[m - 1]}`; };
const diaSemanaEN = (iso) => DIA_EN[new Date(iso + "T12:00:00Z").getUTCDay()];

/** Alternativas hreflang para uma página PT (vazio quando as EN não estão ativas: o HTML PT fica igual). */
export function imigrantesEnAlternates(id) {
  const data = load();
  if (!ativo(data) || !data.paginas[id]) return [];
  return [["pt-PT", `/${id}/`], ["en", path(id)], ["x-default", `/${id}/`]];
}

const NAV = (id) => `<nav class="top" aria-label="Main"><a href="/proximos/">Upcoming (PT)</a><a class="opt" href="/sectores/">By sector (PT)</a><a class="opt" href="/sobre/">Method (PT)</a><a class="cta" href="/${id}/#alerta">Free alert (PT)</a></nav>`;

export function imigrantesEn({ layout, write, urls, modified, esc, faqSchema, faqHtml, all, BASE, TODAY, headersOut }) {
  const data = load();
  if (!ativo(data)) return false;
  const noindex = !data.aprovada;
  for (const [id, e] of Object.entries(data.paginas)) {
    const p = all.find((x) => x.id === id);
    if (!p) throw new Error("Prazo PT em falta para a página EN: " + id);
    const sub = (s) => s
      .replaceAll("{inicio}", p.data_inicio ? dataEN(p.data_inicio) : "")
      .replaceAll("{inicio_dm}", p.data_inicio ? diaMesEN(p.data_inicio) : "")
      .replaceAll("{fim}", p.data_fim ? dataEN(p.data_fim) : "");
    if (/\{(inicio|inicio_dm|fim)\}/.test(JSON.stringify(e)) && !(p.data_inicio && p.data_fim)) throw new Error("Ficha de data sem data PT: " + id);
    const t = (k) => (e[k] == null ? null : sub(e[k]));
    const canonical = path(id);
    const alternates = [["pt-PT", `/${id}/`], ["en", canonical], ["x-default", `/${id}/`]];
    const checked = p.verificado || TODAY;
    const alvo = p.proxima || p.ultima;
    const answer = esc(t("answer")).replace(/(\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}|\d+ (?:days|working days|months))/, "<strong>$1</strong>");
    const faq = [
      [t("h1"), t("answer")],
      p.quem && ["Who has to meet this deadline?", t("who")],
      p.como && ["How do I meet it?", t("how")],
      p.consequencia && ["What happens if I miss it?", t("ifMissed")],
      ["What is the official source?", `${t("sourceName")} — “${t("quoteEn")}” (our translation of the Portuguese text). See ${p.fonte_url}`],
    ].filter(Boolean);
    const srcs = (p.fontes || []).map(([, url, quotePt], i) => {
      const s = e.sources[i];
      if (!s) throw new Error(`Fonte EN em falta (${id}, #${i})`);
      return `<p class="src"><a href="${esc(url)}">${esc(s.name)}</a>${quotePt ? ` · <q lang="pt-PT">${esc(quotePt)}</q> (our translation: “${esc(s.quoteEn)}”)` : ""}</p>`;
    }).join("");
    if ((e.sources || []).length !== (p.fontes || []).length) throw new Error("Número de fontes EN diferente do PT: " + id);
    const related = [...new Set([...(p.relacionados || [])])].map((rid) => {
      const en = data.paginas[rid];
      return en ? `<li><a href="${path(rid)}" hreflang="en" lang="en">${esc(en.h1)}</a></li>` : `<li><a href="/${rid}/" hreflang="pt-PT" lang="pt-PT">${esc(e.relatedPt?.[rid] ?? rid)}</a> <span class="src">(Portuguese page)</span></li>`;
    }).join("");
    const jsonld = [
      faqSchema(faq),
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ["Immigrants and foreign residents", "/sector/imigrantes/"], [e.h1, canonical]].map(([name, rel], i) => ({ "@type": "ListItem", position: i + 1, name, item: BASE + rel })) },
      { "@context": "https://schema.org", "@type": "WebPage", name: t("h1"), url: BASE + canonical, inLanguage: "en", dateModified: checked, lastReviewed: checked,
        isBasedOn: [p.fonte_url, ...(p.fontes || []).map((f) => f[1])], about: e.titleShort ?? t("h1"), translationOfWork: `${BASE}/${id}/`, publisher: { "@type": "Organization", name: "Páginas e Metáforas, Lda", url: BASE } },
    ];
    const body = `
<p class="crumbs"><a href="/">Home (PT)</a> › <a href="/sector/imigrantes/">Immigrants and foreign residents (PT)</a></p>
<article style="max-width:52rem;overflow-wrap:anywhere">
<p><a href="/${id}/" hreflang="pt-PT" lang="pt-PT">Ler em português</a></p>
<h1>${esc(t("h1"))}</h1>
<p class="answer">${answer}</p>
<p class="verif"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg> Checked on ${esc(dataEN(checked))} against the official source: <a href="${esc(p.fonte_url)}" rel="noopener" target="_blank">${esc(t("sourceName"))}</a></p>
<p>${esc(t("summary"))}</p>
${related ? `<h2>See also</h2><ul>${related}</ul>` : ""}
<dl class="kv">
${p.data_inicio ? `<dt>Opens</dt><dd>${esc(dataEN(p.data_inicio))}</dd>` : ""}
${p.data_fim ? `<dt>Deadline</dt><dd><strong><time datetime="${p.data_fim}">${esc(dataEN(p.data_fim))} (${esc(diaSemanaEN(p.data_fim))})</time></strong></dd>` : ""}
<dt>Authority</dt><dd>${esc(t("authority"))}</dd>
${p.quem ? `<dt>Who</dt><dd>${esc(t("who"))}</dd>` : ""}
${p.como ? `<dt>How</dt><dd>${esc(t("how"))}</dd>` : ""}
${p.consequencia ? `<dt>If you miss it</dt><dd>${esc(t("ifMissed"))}</dd>` : ""}
<dt>For</dt><dd>${esc(t("audience"))}</dd>
</dl>
${t("notes") ? `<p class="src">${esc(t("notes"))}</p>` : ""}
<h2>Official source</h2>
<p class="src">${esc(t("sourceName"))}: <q lang="pt-PT">${esc(p.citacao)}</q> (our translation: “${esc(t("quoteEn"))}”)<br>Checked on ${esc(dataEN(checked))}. The official texts are in Portuguese.<br><a href="${esc(p.fonte_url)}" rel="noopener" target="_blank">${esc(p.fonte_url.replace(/^https:\/\//, ""))}</a></p>
${srcs}${alvo && p.data_fim ? `<p><a class="btn ghost" href="/${id}/${id}.ics">＋ Add the filing window to your calendar (.ics, event text in Portuguese)</a></p>` : ""}
<section class="faq"><h2>Frequently asked questions</h2>
${faqHtml(faq)}
</section>
<p class="note">Weekly email alerts are available in Portuguese only. <a href="/${id}/#alerta">Free weekly alert (Portuguese)</a></p>
<p class="src">${esc(data.disclaimer)}</p>
</article>`;
    const footerHtml = `<footer><div class="wrap">
<div><strong>datalimite.pt</strong> — the official deadlines that matter in Portugal, each with its official source.</div>
<div>General information, checked against the sources cited. It is not legal or tax advice and does not replace the official source. The official sources are in Portuguese.</div>
<div><a href="/sobre/">Method and sources (PT)</a> · <a href="/privacidade/">Privacy (PT)</a> · <a href="/prazos.json">Open data (JSON)</a></div>
<div>A project by ${esc("Páginas e Metáforas, Lda")}. Updated ${esc(dataEN(checked))}.</div>
</div></footer>`;
    write(`en/${id}/index.html`, layout({ title: `${t("title")} | datalimite.pt`, description: t("description"), canonical, body, jsonld, ogType: "article", noindex, updated: checked,
      lang: "en", alternates, ogLocale: "en_GB", navHtml: NAV(id), footerHtml }));
    if (!noindex) { urls.push(canonical); modified.set(canonical, checked); }
  }
  if (noindex) headersOut.push("/en/*\n  X-Robots-Tag: noindex\n");
  return true;
}
