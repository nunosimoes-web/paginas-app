import { confirmPersonal } from "../../lib/personal.js";
// POST /api/confirm?t=TOKEN — confirma a inscrição (dupla confirmação). Chamado pela página /confirmar/.
// É POST de propósito: os leitores de ligações dos clientes de email fazem GET e não devem confirmar por si.
import { handleConfirm } from "../../lib/inscricao.js";

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export async function onRequestPost({ request, env, waitUntil }) {
  if (request.headers.get("content-type")?.startsWith("application/json")) {
    const { code } = await request.json().catch(() => null) || {};
    if (typeof code === "string") {
      const r = await confirmPersonal(env, code);
      return json(r.body, r.status);
    }
  }
  const token = new URL(request.url).searchParams.get("t") || "";
  const r = await handleConfirm({ token, env, request, waitUntil });
  return json(r.body, r.status);
}

export const onRequest = () => json({ ok: false, error: "Use POST." }, 405);
