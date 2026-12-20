// POST /api/unsubscribe?t=TOKEN — cancelamento (botão da página /cancelar/ e "one-click" do List-Unsubscribe).
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export async function onRequestPost({ request, env }) {
  const t = new URL(request.url).searchParams.get("t") || "";
  if (/^p-[0-9a-f-]{36}$/.test(t)) {
    const r = await env.DB.prepare(`UPDATE subscribers SET personal_stopped_at=COALESCE(personal_stopped_at,CURRENT_TIMESTAMP),
      personal_key=NULL,calendar_key=NULL,personal_pending=NULL WHERE personal_unsub=?`).bind(t).run();
    return json({ ok: !!r.meta.changes }, r.meta.changes ? 200 : 404);
  }
  if (!/^[0-9a-f-]{36}$/.test(t)) return json({ ok: false, error: "Ligação inválida." }, 400);
  const r = await env.DB.prepare("UPDATE subscribers SET unsubscribed_at = COALESCE(unsubscribed_at, datetime('now')) WHERE token = ?1").bind(t).run();
  if (!r.meta.changes) return json({ ok: false, error: "Esta ligação já não é válida." }, 404);
  return json({ ok: true });
}
export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
