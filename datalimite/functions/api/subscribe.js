// POST /api/subscribe — guarda a inscrição no D1 (binding DB) e envia o email de boas-vindas.
import { compose, send, todayLisbon } from "../../lib/mail.js";

const SECT = new Set(["particulares","empresas","independentes","estudantes","professores","juristas","pais","jovens","investigadores","funcao-publica","condutores"]);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const clip = (v, n = 80) => (typeof v === "string" ? v.slice(0, n) : null);

export async function onRequestPost({ request, env, waitUntil }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "Pedido inválido." }, 400); }
  if (b.hp) return json({ ok: true }); // honeypot: finge sucesso
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 200) return json({ ok: false, error: "Esse email não parece válido." }, 400);
  if (!b.consent) return json({ ok: false, error: "Confirme que aceita receber o alerta." }, 400);
  const sectors = (Array.isArray(b.sectors) ? b.sectors : []).filter((s) => SECT.has(s)).join(",");
  const now = new Date().toISOString();
  const row = await env.DB.prepare(
    `INSERT INTO subscribers (email, sectors, source, utm_source, utm_medium, utm_campaign, utm_content, page, consent_at, token)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
     ON CONFLICT(email) DO UPDATE SET sectors = CASE WHEN excluded.sectors <> '' THEN excluded.sectors ELSE subscribers.sectors END, unsubscribed_at = NULL, consent_at = excluded.consent_at
     RETURNING id, token, sectors, welcomed_at`
  ).bind(email, sectors, clip(b.ref, 200), clip(b.utm_source), clip(b.utm_medium), clip(b.utm_campaign), clip(b.utm_content), clip(b.page, 200), now, crypto.randomUUID()).first();

  if (row && !row.welcomed_at) waitUntil(welcome(env, request, email, row));
  return json({ ok: true });
}

async function welcome(env, request, email, row) {
  try {
    const base = env.SITE_URL || new URL(request.url).origin;
    const res = await env.ASSETS.fetch(new URL("/prazos.json", request.url));
    const { prazos } = await res.json();
    const sectors = row.sectors ? row.sectors.split(",") : [];
    const unsubUrl = `${base}/cancelar/?t=${row.token}`;
    const m = compose({ kind: "welcome", prazos, sectors, today: todayLisbon(), base, unsubUrl });
    const r = await send(env, { to: email, subject: m.subject, html: m.html, text: m.text, unsubUrl });
    await env.DB.prepare("INSERT INTO sends (subscriber_id, kind, ok, status, info) VALUES (?1, 'welcome', ?2, ?3, ?4)")
      .bind(row.id, r.ok ? 1 : 0, r.status || (r.skipped ? 0 : -1), r.skipped ? "desligado" : r.body || null).run();
    if (r.ok) await env.DB.prepare("UPDATE subscribers SET welcomed_at = datetime('now') WHERE id = ?1").bind(row.id).run();
  } catch (e) {
    await env.DB.prepare("INSERT INTO sends (subscriber_id, kind, ok, status, info) VALUES (?1, 'welcome', 0, -1, ?2)").bind(row.id, String(e).slice(0, 300)).run().catch(() => {});
  }
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
