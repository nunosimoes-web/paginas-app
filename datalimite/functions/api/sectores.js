import { SECT, MSG } from "../../lib/inscricao.js";

const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => null);
  const token = body?.token;
  if (typeof token !== "string" || !/^[0-9a-f-]{36}$/.test(token)) {
    return json({ ok: false, error: MSG.ligacao }, 400);
  }
  const sectors = body.sectors;
  if (sectors !== undefined && (!Array.isArray(sectors) || sectors.length > SECT.size || sectors.some(s => !SECT.has(s)))) {
    return json({ ok: false, error: "Escolha sectores da lista." }, 400);
  }

  const active = "token = ?1 AND confirmed_at IS NOT NULL AND unsubscribed_at IS NULL";
  const row = sectors === undefined
    ? await env.DB.prepare(`SELECT sectors FROM subscribers WHERE ${active}`).bind(token).first()
    : await env.DB.prepare(`UPDATE subscribers SET sectors = ?2 WHERE ${active} RETURNING sectors`)
      .bind(token, [...new Set(sectors)].join(",")).first();
  if (!row) return json({ ok: false, error: MSG.ligacao }, 404);
  return json({ ok: true, sectors: (row.sectors || "").split(",").filter(s => SECT.has(s)) });
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
