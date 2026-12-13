// Regista visitas de robôs de pesquisa e de IA (não correm JavaScript).
const BOTS = /(Googlebot|bingbot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|Google-Extended|Applebot|DuckDuckBot|YandexBot|meta-externalagent|facebookexternalhit|Bytespider|CCBot|Amazonbot)/i;
export async function onRequest(ctx) {
  const res = await ctx.next();
  try {
    const ua = ctx.request.headers.get("user-agent") || "";
    const m = ua.match(BOTS);
    const url = new URL(ctx.request.url);
    if (m && !url.pathname.startsWith("/api/") && ctx.env.DB) {
      ctx.waitUntil(ctx.env.DB.prepare("INSERT INTO hits (path, ev, ua_bot, vid, country) VALUES (?1, 'bot', 1, ?2, ?3)")
        .bind(url.pathname.slice(0, 200), m[1], ctx.request.cf?.country || null).run().catch(() => {}));
    }
  } catch {}
  return res;
}
