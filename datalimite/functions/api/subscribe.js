// POST /api/subscribe — pedido de inscrição com dupla confirmação (double opt-in).
// 1) Turnstile (anti-robô) e recusa de domínios de email descartáveis.
// 2) Guarda o pedido no D1 como PENDENTE (confirmed_at NULL) e envia só o email de confirmação.
// 3) A inscrição só fica ativa em /api/confirm (ligação do email); só aí seguem as boas-vindas.
import { handleSubscribe } from "../../lib/inscricao.js";

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function onRequestPost({ request, env, waitUntil }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: "Pedido inválido." }, 400); }
  const r = await handleSubscribe({ body: b, env, request, waitUntil });
  return json(r.body, r.status);
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
