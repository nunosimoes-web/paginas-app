// POST /api/feedback — erros reportados e sugestões de prazos.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8" } });
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch { return json({ ok: false, error: "Pedido inválido." }, 400); }
  if (b.hp) return json({ ok: true });
  const msg = String(b.msg || "").trim().slice(0, 3000);
  if (msg.length < 3) return json({ ok: false, error: "Escreva a mensagem." }, 400);
  await env.DB.prepare("INSERT INTO feedback (msg, email, page) VALUES (?1, ?2, ?3)").bind(msg, String(b.email || "").slice(0, 200) || null, String(b.page || "").slice(0, 200)).run();
  return json({ ok: true });
}
