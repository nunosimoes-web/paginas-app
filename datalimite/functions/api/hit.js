// POST /api/hit — contagem agregada de visitas, sem cookies nem IP.
export async function onRequestPost({ request, env }) {
  try {
    const b = JSON.parse(await request.text());
    const c = (v, n = 120) => (typeof v === "string" ? v.slice(0, n) : null);
    const ev = ["view", "ics", "out", "signup", "embed"].includes(b.ev) ? b.ev : "view";
    await env.DB.prepare("INSERT INTO hits (path, ref, utm_source, utm_medium, utm_campaign, utm_content, ev, country, vid) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
      .bind(c(b.p, 200), c(b.r, 200), c(b.utm_source), c(b.utm_medium), c(b.utm_campaign), c(b.utm_content), ev, request.cf?.country || null, ev === "signup" && b.from === "bar" ? "from=bar" : c(b.x, 200)).run();
  } catch {}
  return new Response(null, { status: 204 });
}
