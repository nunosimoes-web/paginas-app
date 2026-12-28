// POST /api/pedido — ver lib/pedidos.js
import { handlePedido } from "../../lib/pedidos.js";

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });

export async function onRequestPost(context) {
  const { request, env } = context;
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "Pedido inválido." }, 400); }
  const r = await handlePedido({ body: b, env, request, waitUntil: typeof context.waitUntil === "function" ? (p) => context.waitUntil(p) : null });
  return json(r.body, r.status);
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
