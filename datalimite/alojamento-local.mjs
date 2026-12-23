// Página «Alojamento Local: prazos e obrigações 2027» (PT + EN).
// Dados em alojamento-local-2027.json. Com "aprovada": false só se gera em pré-visualização
// (AL_PREVIEW=1): noindex, fora do sitemap, llms.txt e prazos.json. A produção não muda.
import fs from "node:fs";

const UTM = "utm_source=datalimite&utm_campaign=al-2027";
const SCIE_ORCAMENTO = (c) => `https://leadshortcut.com/pedir-orcamento-scie?${UTM}&utm_content=${c}`;
const CHECKLIST = {
  pt: `https://leadshortcut.com/alojamento-local/checklist-2027?${UTM}&utm_content=checklist-pt`,
  en: `https://leadshortcut.com/en/alojamento-local/checklist-2027?${UTM}&utm_content=checklist-en`,
};
const PATH = { pt: "/alojamento-local-2027/", en: "/en/alojamento-local-2027/" };
const ICS_PATH = "/alojamento-local-2027/alojamento-local-2027.ics";
const MES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DIA_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Datas fixas de 2027 (a partir das regras lidas nas fontes; ver alojamento-local-2027.json).
// «tri»: só quem escolheu o regime trimestral. Mensal: dia 25 (Lisboa) e último dia do mês (Porto), todos os meses.
const EVENTOS = [
  ["2027-01-25", "Lisboa: autoliquidação trimestral da taxa turística (out–dez 2026)", "Lisbon: quarterly tourist-tax return (Oct–Dec 2026)"],
  ["2027-01-31", "Lisboa: pagamento trimestral · Porto: declaração trimestral (out–dez 2026)", "Lisbon: quarterly payment · Porto: quarterly declaration (Oct–Dec 2026)"],
  ["2027-04-01", "IRS: abre a entrega da declaração de 2026", "Income tax: filing of the 2026 return opens"],
  ["2027-04-25", "Lisboa: autoliquidação trimestral (jan–mar)", "Lisbon: quarterly return (Jan–Mar)"],
  ["2027-04-30", "Lisboa: pagamento trimestral · Porto: declaração trimestral (jan–mar)", "Lisbon: quarterly payment · Porto: quarterly declaration (Jan–Mar)"],
  ["2027-06-30", "IRS: último dia para entregar a declaração", "Income tax: last day to file the return"],
  ["2027-07-20", "IRS: 1.º pagamento por conta (categoria B)", "Income tax: 1st advance payment (category B)"],
  ["2027-07-25", "Lisboa: autoliquidação trimestral (abr–jun)", "Lisbon: quarterly return (Apr–Jun)"],
  ["2027-07-31", "Lisboa: pagamento trimestral · Porto: declaração trimestral (abr–jun)", "Lisbon: quarterly payment · Porto: quarterly declaration (Apr–Jun)"],
  ["2027-09-20", "IRS: 2.º pagamento por conta (categoria B)", "Income tax: 2nd advance payment (category B)"],
  ["2027-10-25", "Lisboa: autoliquidação trimestral (jul–set)", "Lisbon: quarterly return (Jul–Sep)"],
  ["2027-10-31", "Lisboa: pagamento trimestral · Porto: declaração trimestral (jul–set)", "Lisbon: quarterly payment · Porto: quarterly declaration (Jul–Sep)"],
  ["2027-12-20", "IRS: 3.º pagamento por conta (categoria B)", "Income tax: 3rd advance payment (category B)"],
];

const T = {
  pt: {
    lang: "pt-PT", locale: "pt_PT", title: "Alojamento Local 2027: prazos e obrigações (seguro, hóspedes, taxa turística, IRS)",
    desc: "Todos os prazos do Alojamento Local em 2027, cada um com a fonte oficial: seguro, comunicação de hóspedes, taxa turística (Lisboa e Porto) e IRS.",
    h1: "Alojamento Local: prazos e obrigações em 2027", crumb: "Alojamento Local 2027",
    answer: "No Alojamento Local, as datas fixas de 2027 são a taxa turística (Lisboa e Porto) e o IRS: entrega de 1 de abril a 30 de junho e pagamentos por conta a 20 de julho, 20 de setembro e 20 de dezembro. O resto corre a partir de um acontecimento: três dias úteis para comunicar um hóspede estrangeiro, comprovativo do seguro a cada renovação e dez dias para atualizar os dados do registo.",
    verif: "Verificado a 23 de dezembro de 2026 em fontes oficiais",
    calH: "Calendário de datas fixas em 2027", calP: "Só as datas que a lei ou o regulamento fixam para todos. Quem paga a taxa turística todos os meses tem ainda o dia 25 (Lisboa: declaração) e o último dia do mês (Lisboa: pagamento; Porto: declaração), sempre no mês seguinte ao das dormidas.",
    weekend: "fim de semana", weekendNote: "Nas regras lidas não há prorrogação expressa quando a data cai ao fim de semana (assinalado): entregue antes ou confirme com a câmara.",
    thDate: "Data", thWhat: "O que fazer", thRule: "Regra", thDeadline: "Prazo", thSource: "Fonte oficial",
    tabH: "Regras e prazos", tabP: "Cada linha cita a fonte oficial e a data em que a lemos.",
    read: "lido a", open: "Abrir a fonte",
    sciH: "Mais de 10 hóspedes: segurança contra incêndios (SCIE)", sciP: "Até 10 utentes bastam extintor e manta de incêndio, equipamento de primeiros socorros e o 112 visível. A partir de 11 utentes aplica-se o regime geral de SCIE (Decreto-Lei n.º 220/2008 e Portaria n.º 1532/2008), um trabalho técnico que convém tratar com antecedência.",
    sciBtn: "Pedir orçamento SCIE", sciList: "Ver a checklist completa do Alojamento Local",
    sciNote: "O pedido de orçamento é recebido pela LeadShortcut, um serviço independente do datalimite.pt mantido pela mesma equipa. A LeadShortcut não é seguradora nem loja de extintores; o formulário está em português.",
    remH: "Lembretes grátis", remP: "Descarregue as datas fixas para o seu calendário (.ics) ou junte as suas próprias datas e receba lembretes por email.",
    remIcs: "Adicionar ao calendário (.ics)", remMine: "As minhas datas",
    seeH: "Veja também", seeIrs: "IRS 2027: entrega da declaração", seeIrsPpc: "IRS: pagamentos por conta de 2027",
    faqH: "Perguntas frequentes", srcH: "Fontes", altLang: "English", altLabel: "Read in English",
    disclaimer: "Informação geral sobre a lei portuguesa, lida nas fontes oficiais indicadas. Não substitui o aconselhamento do seu contabilista ou advogado nem a confirmação com a câmara municipal ou o Turismo de Portugal.",
    faq: [
      ["Quando tenho de comunicar um hóspede estrangeiro no Alojamento Local?", "Em três dias úteis após a entrada e em três dias úteis após a saída, por boletim de alojamento à GNR ou à PSP (Lei n.º 23/2007, art. 16.º). A comunicação eletrónica faz-se no SIBA."],
      ["Quando renovo o seguro do Alojamento Local e o que tenho de enviar?", "Não há uma data nacional única: o seguro renova-se na data da sua apólice. Em cada renovação, pagamento ou alteração, entregue o comprovativo ao Turismo de Portugal no gov.pt. Sem seguro válido, o registo pode ser cancelado."],
      ["Há contribuição extraordinária sobre o Alojamento Local (CEAL) em 2027?", "Não. A CEAL foi revogada pelo Decreto-Lei n.º 57/2024, com efeitos a 31 de dezembro de 2023."],
      ["Até quando entrego a taxa turística em Lisboa e no Porto?", "Em Lisboa, a autoliquidação segue até ao dia 25 do mês seguinte e o pagamento até ao último dia desse mês. No Porto, a declaração segue até ao último dia do mês seguinte ao da cobrança e o pagamento faz-se 10 dias úteis depois de a câmara emitir a referência. Quem está isento de IVA ou entrega o IVA por trimestre pode optar pelo regime trimestral."],
      ["Com mais de 10 hóspedes preciso de medidas SCIE?", "Sim: a partir de 11 utentes aplica-se o regime geral de SCIE (Decreto-Lei n.º 128/2014, art. 13.º). Até 10 utentes aplica-se a lista curta de extintor e manta, primeiros socorros e 112 visível."],
    ],
    mon: (i) => ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"][i],
    day: (i) => ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"][i],
    date: (y, m, dd, T) => `${dd} de ${T.mon(m)} de ${y}`,
    nav: '<nav class="top" aria-label="Principal"><a href="/proximos/">Próximos</a><a class="opt" href="/sectores/">Por sector</a><a class="opt" href="/sobre/">Método</a><a class="cta" href="/#alerta">Alerta grátis</a></nav>',
  },
  en: {
    lang: "en", locale: "en_GB", title: "Alojamento Local (short-term rental) in Portugal 2027: deadlines and obligations",
    desc: "Every 2027 deadline for short-term rentals (Alojamento Local) in Portugal, each with its official source: insurance, guest reporting, tourist tax (Lisbon, Porto) and income tax.",
    h1: "Alojamento Local (short-term rental) in Portugal: deadlines and obligations for 2027", crumb: "Alojamento Local 2027",
    answer: "For a short-term rental (Alojamento Local) in Portugal, the fixed dates in 2027 are the tourist tax (Lisbon and Porto) and income tax: filing from 1 April to 30 June and advance payments on 20 July, 20 September and 20 December. Everything else runs from an event: three working days to report a foreign guest, proof of insurance at each renewal, and ten days to update your registration data.",
    verif: "Checked on 23 December 2026 against official sources",
    calH: "Fixed dates in 2027", calP: "Only the dates the law or the municipal regulation sets for everyone. If you remit the tourist tax every month you also have the 25th (Lisbon: return) and the last day of the month (Lisbon: payment; Porto: declaration), always in the month after the nights.",
    weekend: "weekend", weekendNote: "In the rules we read there is no express extension when a date falls on a weekend (marked): file earlier or check with the municipality.",
    thDate: "Date", thWhat: "What to do", thRule: "Rule", thDeadline: "Deadline", thSource: "Official source",
    tabH: "Rules and deadlines", tabP: "Each row cites the official source and the date we read it. The sources are Portuguese-language.",
    read: "read on", open: "Open the source",
    sciH: "More than 10 guests: fire safety (SCIE)", sciP: "Up to 10 guests you need an extinguisher and fire blanket, first-aid equipment and the 112 emergency number on display. From 11 guests the general fire-safety regime (SCIE) applies (Decree-Law 220/2008 and Ordinance 1532/2008): technical work best started early.",
    sciBtn: "Request a SCIE quote", sciList: "See the full Alojamento Local checklist",
    sciNote: "The quote request is received by LeadShortcut, a service independent of datalimite.pt run by the same team. LeadShortcut is not an insurer or an extinguisher shop; the form is in Portuguese.",
    remH: "Free reminders", remP: "Download the fixed dates to your calendar (.ics). Email alerts and personal reminders are available in Portuguese.",
    remIcs: "Add to calendar (.ics)", remMine: "Weekly alert and personal dates (Portuguese)",
    seeH: "See also (Portuguese)", seeIrs: "Income tax 2027: filing the return", seeIrsPpc: "Income tax: 2027 advance payments",
    faqH: "Frequently asked questions", srcH: "Sources", altLang: "Português", altLabel: "Ler em português",
    disclaimer: "General information about Portuguese law, read in the official sources cited. It does not replace advice from your accountant or lawyer, or confirmation with the municipality or Turismo de Portugal.",
    faq: [
      ["When must I report a foreign guest of my Alojamento Local?", "Within three working days of arrival and within three working days of departure, by accommodation form to the GNR or PSP (Law 23/2007, art. 16). Electronic reporting is done through SIBA."],
      ["When do I renew the Alojamento Local insurance and what do I send?", "There is no single national date: the insurance renews on your own policy date. At each renewal, payment or change, send the proof to Turismo de Portugal on gov.pt. Without valid cover the registration can be cancelled."],
      ["Is there an extraordinary levy on Alojamento Local (CEAL) in 2027?", "No. The CEAL was repealed by Decree-Law 57/2024, with effect from 31 December 2023."],
      ["By when do I remit the tourist tax in Lisbon and Porto?", "In Lisbon, the self-assessment is due by the 25th of the following month and payment by the last day of that month. In Porto, the declaration is due by the last day of the month after collection and payment 10 working days after the municipality issues the reference. Owners exempt from VAT, or filing VAT quarterly, can choose the quarterly regime."],
      ["With more than 10 guests, do I need SCIE fire-safety measures?", "Yes: from 11 guests the general SCIE regime applies (Decree-Law 128/2014, art. 13). Up to 10 guests the short list applies: extinguisher and fire blanket, first aid and 112 on display."],
    ],
    mon: (i) => MES_EN[i], day: (i) => DIA_EN[i],
    date: (y, m, dd, T) => `${dd} ${T.mon(m)} ${y}`,
    nav: '<nav class="top" aria-label="Main"><a href="/proximos/">Upcoming (PT)</a><a class="opt" href="/sectores/">By sector (PT)</a><a class="opt" href="/sobre/">Method (PT)</a><a class="cta" href="/alojamento-local-2027/#alerta">Free alert (PT)</a></nav>',
  },
};

const CSS = `<style>
.al-tab{width:100%;border-collapse:collapse;font-size:16px;text-align:left;margin:1em 0 2em}
.al-tab th,.al-tab td{padding:.7em .6em;border-bottom:1px solid var(--line);vertical-align:top}
.al-tab thead th{background:#172438;color:#fff}
.al-tab tbody th{font-weight:600;width:34%}
.al-tab .wk{color:var(--muted);font-size:14px}
.al-tab caption{text-align:left;color:var(--muted);font-size:14px;padding:.4em 0;white-space:normal}
.al-tab a{overflow-wrap:anywhere}
.al-tab .qt{display:block;color:var(--muted);font-size:14px;margin-top:4px}
.al-box{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px;margin:1.5em 0}
.al-box .btns{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0}
@media (max-width:700px){.al-tab thead{position:absolute;left:-9999px}.al-tab,.al-tab caption,.al-tab tbody,.al-tab tr,.al-tab th,.al-tab td{display:block;width:100%}.al-tab tr{border-bottom:2px solid var(--line);padding:.4em 0}.al-tab th,.al-tab td{border:0;padding:.3em .1em}.al-tab tbody th{width:100%}.al-tab td[data-l]::before{content:attr(data-l) ": ";font-weight:700}}
</style>`;

export function alojamentoLocal({ layout, write, urls, modified, esc, fmtPt, diaSemana, ics, signupBox, faqSchema, faqHtml, all, BASE, TODAY, headersOut }) {
  const data = JSON.parse(fs.readFileSync(new URL("./alojamento-local-2027.json", import.meta.url), "utf8"));
  const preview = process.env.AL_PREVIEW === "1";
  if (!data.aprovada && !preview) return false;
  const noindex = !data.aprovada;
  const checked = data.lido;
  for (const l of data.linhas) {
    if (!/^https:\/\//.test(l.fonte_url) || !l.citacoes?.length) throw new Error("Linha AL sem fonte/citação: " + l.id);
  }
  for (const id of ["irs-entrega-2027", "irs-pagamentos-por-conta-2027"]) if (!all.some((p) => p.id === id)) throw new Error("Prazo em falta: " + id);

  const fmtD = (iso, T) => { const [y, m, dd] = iso.split("-").map(Number); return T.date(y, m - 1, dd, T); };
  const wd = (iso, T) => T.day(new Date(iso + "T12:00:00Z").getUTCDay());
  const isWk = (iso) => [0, 6].includes(new Date(iso + "T12:00:00Z").getUTCDay());

  function page(lang) {
    const t = T[lang];
    const other = lang === "pt" ? "en" : "pt";
    const canonical = PATH[lang];
    const alternates = [["pt-PT", PATH.pt], ["en", PATH.en], ["x-default", PATH.pt]];
    const col = lang === "pt" ? "regra_pt" : "regra_en", pcol = lang === "pt" ? "prazo_pt" : "prazo_en";
    const calRows = EVENTOS.map(([iso, pt, en]) => {
      const wk = isWk(iso);
      return `<tr><th scope="row"><time datetime="${iso}">${esc(fmtD(iso, t))}</time><br><span class="wk">${esc(wd(iso, t))}${wk ? " · " + esc(t.weekend) : ""}</span></th><td>${esc(lang === "pt" ? pt : en)}</td></tr>`;
    }).join("");
    const rows = data.linhas.map((l) => `<tr><th scope="row">${esc(l[col])}</th><td data-l="${esc(t.thDeadline)}">${esc(l[pcol])}</td><td data-l="${esc(t.thSource)}"><a href="${esc(l.fonte_url)}">${esc(l.fonte_nome)}</a><span class="qt">${esc(t.read)} ${esc(fmtD(l.lido, t))}</span></td></tr>`).join("");
    const faq = t.faq;
    const jsonld = [
      faqSchema(faq),
      { "@context": "https://schema.org", "@type": "WebPage", name: t.h1, url: BASE + canonical, inLanguage: t.lang,
        dateModified: checked, lastReviewed: checked, isBasedOn: [...new Set(data.linhas.map((l) => l.fonte_url))] },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [[lang === "pt" ? "Início" : "Home", "/"], [t.crumb, canonical]].map(([name, rel], i) => ({ "@type": "ListItem", position: i + 1, name, item: BASE + rel })) },
    ];
    const reminder = lang === "pt"
      ? `${signupBox(["particulares", "independentes"], "Receba o alerta semanal grátis", "Um email por semana com os próximos prazos. Grátis, sem publicidade, cancela quando quiser.")}`
      : `<p><a href="${PATH.pt}#alerta">${esc(t.remMine)}</a></p>`;
    const body = `${CSS}
<p class="crumbs"><a href="/">${lang === "pt" ? "Início" : "Home (PT)"}</a> › ${esc(t.crumb)}</p>
<article style="max-width:52rem;overflow-wrap:anywhere">
<p><a href="${PATH[other]}" hreflang="${other === "pt" ? "pt-PT" : "en"}" lang="${other === "pt" ? "pt-PT" : "en"}">${esc(t.altLabel)}</a></p>
<h1>${esc(t.h1)}</h1>
<p class="answer">${esc(t.answer)}</p>
<p class="verif">${esc(t.verif)}</p>
<h2>${esc(t.calH)}</h2><p>${esc(t.calP)}</p>
<table class="al-tab"><caption>${esc(t.weekendNote)}</caption><thead><tr><th scope="col">${esc(t.thDate)}</th><th scope="col">${esc(t.thWhat)}</th></tr></thead><tbody>${calRows}</tbody></table>
<h2>${esc(t.tabH)}</h2><p>${esc(t.tabP)}</p>
<table class="al-tab"><thead><tr><th scope="col">${esc(t.thRule)}</th><th scope="col">${esc(t.thDeadline)}</th><th scope="col">${esc(t.thSource)}</th></tr></thead><tbody>${rows}</tbody></table>
<section class="al-box" aria-labelledby="scie-t"><h2 id="scie-t" style="margin-top:0">${esc(t.sciH)}</h2><p>${esc(t.sciP)}</p>
<div class="btns"><a class="btn" href="${esc(SCIE_ORCAMENTO("al-" + lang))}" rel="noopener">${esc(t.sciBtn)}</a> <a class="btn ghost" href="${esc(CHECKLIST[lang])}" rel="noopener">${esc(t.sciList)}</a></div>
<p class="note">${esc(t.sciNote)}</p></section>
<section aria-labelledby="lembretes-t"><h2 id="lembretes-t">${esc(t.remH)}</h2><p>${esc(t.remP)}</p>
<p style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn" href="${ICS_PATH}">${esc(t.remIcs)}</a>${lang === "pt" ? ' <a class="btn ghost" href="/as-minhas-datas/">' + esc(t.remMine) + "</a>" : ""}</p>${reminder}</section>
<section class="faq"><h2>${esc(t.faqH)}</h2>${faqHtml(faq)}</section>
<h2>${esc(t.seeH)}</h2><ul><li><a href="/irs-entrega-2027/">${esc(t.seeIrs)}</a></li><li><a href="/irs-pagamentos-por-conta-2027/">${esc(t.seeIrsPpc)}</a></li></ul>
<p class="src">${esc(t.disclaimer)}</p>
</article>`;
    const footerHtml = lang === "pt" ? null : `<footer><div class="wrap">
<div><strong>datalimite.pt</strong> — the official deadlines that matter in Portugal, each with its official source.</div>
<div>General information, checked against the sources cited. It does not replace professional advice or the official source.</div>
<div><a href="/sobre/">Method and sources (PT)</a> · <a href="/privacidade/">Privacy (PT)</a> · <a href="/prazos.json">Open data (JSON)</a></div>
<div>A project by ${esc("Páginas e Metáforas, Lda")}. Updated ${esc(fmtD(checked, t))}.</div>
</div></footer>`;
    return layout({ title: t.title, description: t.desc, canonical, body, jsonld, ogType: "article", noindex, updated: checked,
      lang: t.lang, alternates, ogLocale: t.locale, navHtml: lang === "pt" ? null : t.nav, footerHtml });
  }

  write("alojamento-local-2027/index.html", page("pt"));
  write("en/alojamento-local-2027/index.html", page("en"));
  const prazo = { id: "alojamento-local-2027", titulo: "Alojamento Local", resumo: "Prazos do Alojamento Local em 2027 (taxa turística e IRS)", fonte_url: BASE + PATH.pt,
    ocorrencias: [] };
  write("alojamento-local-2027/alojamento-local-2027.ics", ics("datalimite.pt — Alojamento Local 2027", EVENTOS.map(([iso, pt]) => ({ ...prazo, id: "alojamento-local-2027", titulo: pt, ocorrencias: [iso], resumo: pt }))));
  if (!noindex) {
    urls.push(PATH.pt, PATH.en);
    modified.set(PATH.pt, checked); modified.set(PATH.en, checked);
  } else {
    headersOut.push("/alojamento-local-2027/*\n  X-Robots-Tag: noindex\n/en/alojamento-local-2027/*\n  X-Robots-Tag: noindex\n");
  }
  return true;
}
