// Emails do datalimite.pt: composição (boas-vindas e alerta semanal) e envio.
// Usado pela função de inscrição (Pages) e pelo worker semanal (mailer/).
// O envio passa pela API transacional do Listmonk em modo "external": os inscritos
// ficam só no D1 do datalimite, e o email não leva links nem rastreio do Listmonk.

export const SECTOR_NAMES = {
  particulares: "Particulares", empresas: "Empresas", independentes: "Independentes",
  estudantes: "Estudantes", professores: "Professores", pais: "Pais", juristas: "Juristas",
  investigadores: "Investigadores", "funcao-publica": "Função pública", jovens: "Jovens", condutores: "Condutores",
};
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const d = (iso) => new Date(iso + "T00:00:00Z");
const fmt = (iso) => { const x = d(iso); return `${x.getUTCDate()} de ${MESES[x.getUTCMonth()]}`; };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const addDays = (iso, n) => new Date(d(iso).getTime() + n * 86400000).toISOString().slice(0, 10);
const diff = (a, b) => Math.round((d(b) - d(a)) / 86400000);

export function todayLisbon(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// Lista de ocorrências [{p, data}] entre from e to (inclusive), filtradas por sectores.
export function occurrences(prazos, sectors, from, to) {
  const want = new Set(sectors || []);
  const out = [];
  for (const p of prazos) {
    if (want.size && !(p.sectores || []).some((s) => want.has(s))) continue;
    for (const o of p.ocorrencias || []) if (o >= from && o <= to) out.push({ p, data: o });
  }
  out.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.p.titulo.localeCompare(b.p.titulo, "pt")));
  return out;
}

function link(base, id, campaign) {
  return `${base}/${id}/?utm_source=email&utm_medium=email&utm_campaign=${campaign}`;
}

function rowsHtml(items, today, base, campaign) {
  return items.map(({ p, data }) => {
    const n = diff(today, data);
    const quando = n === 0 ? "hoje" : n === 1 ? "amanhã" : `faltam ${n} dias`;
    const cor = n <= 7 ? "#C8102E" : "#5B6170";
    return `<tr><td style="padding:12px 0;border-top:1px solid #E6E3DC;vertical-align:top;width:76px">
<div style="font:700 13px/1.2 Arial,sans-serif;color:#C8102E;text-transform:uppercase">${esc(MESES[d(data).getUTCMonth()].slice(0, 3))}</div>
<div style="font:700 26px/1.1 Arial,sans-serif;color:#14161A">${d(data).getUTCDate()}</div></td>
<td style="padding:12px 0;border-top:1px solid #E6E3DC;vertical-align:top">
<a href="${esc(link(base, p.id, campaign))}" style="font:700 16px/1.35 Arial,sans-serif;color:#14161A;text-decoration:none">${esc(p.titulo)}</a>
<div style="font:13px/1.45 Arial,sans-serif;color:${cor};margin-top:3px">${esc(DIAS[d(data).getUTCDay()])}, ${esc(fmt(data))} · ${quando}</div>
${p.entidade ? `<div style="font:13px/1.45 Arial,sans-serif;color:#5B6170">${esc(p.entidade)}</div>` : ""}</td></tr>`;
  }).join("");
}

function rowsText(items, today, base, campaign) {
  return items.map(({ p, data }) => `- ${fmt(data)} (${DIAS[d(data).getUTCDay()]}): ${p.titulo}\n  ${link(base, p.id, campaign)}`).join("\n");
}

function sectorLabel(sectors) {
  const names = (sectors || []).map((s) => SECTOR_NAMES[s]).filter(Boolean);
  return names.length ? names.join(", ") : "todos os sectores";
}

function shell({ base, preheader, title, intro, sections, unsubUrl, sectors }) {
  return `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#FBFAF7">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FBFAF7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #E6E3DC;border-radius:10px">
<tr><td style="padding:22px 26px 6px"><a href="${base}/?utm_source=email&utm_medium=email" style="font:800 20px/1 Arial,sans-serif;color:#14161A;text-decoration:none">data<span style="color:#C8102E">limite</span>.pt</a></td></tr>
<tr><td style="padding:10px 26px 4px"><h1 style="margin:0;font:800 24px/1.25 Arial,sans-serif;color:#14161A">${esc(title)}</h1>
<p style="margin:10px 0 0;font:15px/1.55 Arial,sans-serif;color:#14161A">${intro}</p></td></tr>
${sections.map((s) => `<tr><td style="padding:18px 26px 4px"><h2 style="margin:0 0 4px;font:700 15px/1.3 Arial,sans-serif;color:#5B6170;text-transform:uppercase;letter-spacing:.04em">${esc(s.h)}</h2>
${s.items.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${s.html}</table>` : `<p style="margin:6px 0;font:14px/1.5 Arial,sans-serif;color:#5B6170">${esc(s.empty)}</p>`}</td></tr>`).join("")}
<tr><td style="padding:18px 26px 24px"><a href="${base}/proximos/?utm_source=email&utm_medium=email" style="display:inline-block;background:#14161A;color:#ffffff;font:700 15px/1 Arial,sans-serif;padding:13px 18px;border-radius:8px;text-decoration:none">Ver todos os próximos prazos</a>
<p style="margin:16px 0 0;font:13px/1.5 Arial,sans-serif;color:#5B6170">Cada prazo tem a fonte oficial na sua página. Se encontrar um erro, <a href="${base}/sobre/#erro" style="color:#14161A">diga-nos</a>.</p></td></tr>
</table>
<p style="max-width:600px;margin:14px auto 0;font:12px/1.55 Arial,sans-serif;color:#5B6170">Recebe este email porque pediu o alerta do datalimite.pt (sectores: ${esc(sectorLabel(sectors))}). <a href="${esc(unsubUrl)}" style="color:#5B6170">Cancelar a subscrição</a> · <a href="${base}/privacidade/" style="color:#5B6170">Privacidade</a><br>datalimite.pt · Páginas e Metáforas, Lda · Lisboa</p>
</td></tr></table></body></html>`;
}

function textShell({ base, title, introText, sections, unsubUrl }) {
  return `${title}\n\n${introText}\n\n${sections.map((s) => `${s.h.toUpperCase()}\n${s.items.length ? s.text : s.empty}`).join("\n\n")}\n\nTodos os próximos prazos: ${base}/proximos/\n\nCancelar a subscrição: ${unsubUrl}\ndatalimite.pt · Páginas e Metáforas, Lda`;
}

// kind: "welcome" | "weekly". Devolve null se o alerta semanal não tiver nada para mostrar.
export function compose({ kind, prazos, sectors, today, base, unsubUrl }) {
  const campaign = kind === "welcome" ? "boas-vindas" : `semanal-${today}`;
  const label = sectorLabel(sectors);
  let title, intro, introText, preheader, sections;
  if (kind === "welcome") {
    const items = occurrences(prazos, sectors, today, addDays(today, 45)).slice(0, 10);
    title = "Está inscrito no alerta de prazos";
    intro = `Todas as segundas-feiras de manhã recebe os prazos da semana e das semanas seguintes para <strong>${esc(label)}</strong>. Para já, estes são os próximos:`;
    introText = `Todas as segundas-feiras de manhã recebe os prazos da semana e das semanas seguintes para ${label}. Para já, estes são os próximos:`;
    preheader = items.length ? `Próximo: ${items[0].p.titulo}, ${fmt(items[0].data)}.` : "Os seus prazos, todas as segundas-feiras.";
    sections = [{ h: "Próximas 6 semanas", items, empty: "Não há prazos nas próximas 6 semanas para os sectores escolhidos." }];
  } else {
    const semana = occurrences(prazos, sectors, today, addDays(today, 6));
    const depois = occurrences(prazos, sectors, addDays(today, 7), addDays(today, 27)).slice(0, 12);
    if (!semana.length && !depois.length) return null;
    title = semana.length ? `${semana.length} ${semana.length === 1 ? "prazo" : "prazos"} esta semana` : "Esta semana não tem prazos";
    intro = `Os prazos para <strong>${esc(label)}</strong>, de ${esc(fmt(today))} em diante.`;
    introText = `Os prazos para ${label}, de ${fmt(today)} em diante.`;
    preheader = semana.length ? semana.slice(0, 2).map((x) => `${x.p.titulo} (${fmt(x.data)})`).join(" · ") : `Próximo: ${depois[0].p.titulo}, ${fmt(depois[0].data)}.`;
    sections = [
      { h: "Esta semana", items: semana, empty: "Nenhum prazo nesta semana." },
      { h: "Nas 3 semanas seguintes", items: depois, empty: "Nenhum prazo nas 3 semanas seguintes." },
    ];
  }
  for (const s of sections) { s.html = rowsHtml(s.items, today, base, campaign); s.text = rowsText(s.items, today, base, campaign); }
  const subject = kind === "welcome" ? "Inscrição confirmada: os seus próximos prazos"
    : sections[0].items.length ? `Prazos desta semana: ${sections[0].items[0].p.titulo}${sections[0].items.length > 1 ? ` e mais ${sections[0].items.length - 1}` : ""}`
    : `Próximo prazo: ${sections[1].items[0].p.titulo} (${fmt(sections[1].items[0].data)})`;
  return {
    subject: subject.length > 110 ? subject.slice(0, 107) + "…" : subject,
    html: shell({ base, preheader, title, intro, sections, unsubUrl, sectors }),
    text: textShell({ base, title, introText, sections, unsubUrl }),
    count: sections.reduce((n, s) => n + s.items.length, 0),
  };
}

// Envia por Listmonk (API transacional). env: LM_URL, LM_USER, LM_TOKEN, LM_TEMPLATE_ID, MAIL_FROM, SEND_ENABLED.
export async function send(env, { to, subject, html, text, unsubUrl }) {
  if (env.SEND_ENABLED !== "1") return { ok: false, skipped: true };
  const r = await fetch(`${env.LM_URL}/api/tx`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Basic " + btoa(`${env.LM_USER}:${env.LM_TOKEN}`) },
    body: JSON.stringify({
      subscriber_mode: "external",
      subscriber_emails: [to],
      template_id: Number(env.LM_TEMPLATE_ID),
      from_email: env.MAIL_FROM,
      subject,
      content_type: "html",
      altbody: text,
      data: { subject, html },
      headers: [{ "List-Unsubscribe": `<${unsubUrl.replace("/cancelar/?t=", "/api/unsubscribe?t=")}>` }, { "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }],
    }),
  });
  const body = await r.text();
  return { ok: r.ok, status: r.status, body: body.slice(0, 300) };
}
