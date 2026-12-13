// POST /api/subscribe — guarda a inscrição no D1 (binding DB).
const SECT = new Set(["particulares","empresas","independentes","estudantes","professores","juristas","pais","jovens","investigadores","funcao-publica","condutores"]);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const clip = (v, n = 80) => (typeof v === "string" ? v.slice(0, n) : null);

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "Pedido inválido." }, 400); }
  if (b.hp) return json({ ok: true }); // honeypot: finge sucesso
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 200) return json({ ok: false, error: "Esse email não parece válido." }, 400);
  if (!b.consent) return json({ ok: false, error: "Confirme que aceita receber o alerta." }, 400);
  const sectors = (Array.isArray(b.sectors) ? b.sectors : []).filter((s) => SECT.has(s)).join(",");
  const token = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO subscribers (email, sectors, source, utm_source, utm_medium, utm_campaign, utm_content, page, consent_at, token)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
     ON CONFLICT(email) DO UPDATE SET sectors = CASE WHEN excluded.sectors <> '' THEN excluded.sectors ELSE subscribers.sectors END, unsubscribed_at = NULL, consent_at = excluded.consent_at`
  ).bind(email, sectors, clip(b.ref, 200), clip(b.utm_source), clip(b.utm_medium), clip(b.utm_campaign), clip(b.utm_content), clip(b.page, 200), now, token).run();
  return json({ ok: true });
}
export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
