import { daily } from "./daily.js";
// Worker semanal do datalimite.pt: segunda-feira de manhã envia o alerta a cada inscrito ATIVO E CONFIRMADO
// (dupla confirmação: confirmed_at preenchido). Pedidos por confirmar nunca recebem o alerta.
// Também apaga os cancelados há mais de 30 dias e os pedidos não confirmados há mais de 30 dias (página de privacidade).
import { compose, send, todayLisbon } from "../lib/mail.js";

async function run(env, { dryRun = false, only = null } = {}) {
  const today = todayLisbon();
  const base = env.SITE_URL;
  const { prazos } = await (await fetch(`${base}/prazos.json`, { cf: { cacheTtl: 0 } })).json();
  const week = today; // chave para não enviar duas vezes o mesmo alerta
  const subs = (await env.DB.prepare(
    `SELECT s.id, s.email, s.sectors, s.token, (s.confirmed_at IS NOT NULL) AS confirmed FROM subscribers s
     WHERE s.unsubscribed_at IS NULL AND s.confirmed_at IS NOT NULL ${only ? "AND s.email = ?2" : ""}
       AND NOT EXISTS (SELECT 1 FROM sends x WHERE x.subscriber_id = s.id AND x.kind = 'weekly' AND x.week = ?1 AND x.ok = 1)
     ORDER BY s.id`
  ).bind(...(only ? [week, only] : [week])).all()).results;
  const pendN = await env.DB.prepare("SELECT COUNT(*) n FROM subscribers WHERE unsubscribed_at IS NULL AND confirmed_at IS NULL").first();
  const stats = { today, total: subs.length, sent: 0, empty: 0, failed: 0, skipped: 0, welcomed: 0,
    pendentes_excluidos: pendN?.n ?? 0, destinatarios_nao_confirmados: subs.filter((s) => !s.confirmed).length };
  // Boas-vindas em falta (por exemplo, inscrições feitas com o envio desligado).
  if (!dryRun && env.SEND_ENABLED === "1") {
    const pend = (await env.DB.prepare("SELECT id, email, sectors, token FROM subscribers WHERE unsubscribed_at IS NULL AND confirmed_at IS NOT NULL AND welcomed_at IS NULL" + (only ? " AND email = ?1" : "")).bind(...(only ? [only] : [])).all()).results;
    for (const s of pend) {
      const unsubUrl = `${base}/cancelar/?t=${s.token}`;
      const m = compose({ kind: "welcome", prazos, sectors: s.sectors ? s.sectors.split(",") : [], today, base, unsubUrl });
      const r = await send(env, { to: s.email, subject: m.subject, html: m.html, text: m.text, unsubUrl });
      await env.DB.prepare("INSERT INTO sends (subscriber_id, kind, ok, status, info) VALUES (?1, 'welcome', ?2, ?3, ?4)").bind(s.id, r.ok ? 1 : 0, r.status || 0, r.ok ? null : r.body).run();
      if (r.ok) { stats.welcomed++; await env.DB.prepare("UPDATE subscribers SET welcomed_at = datetime('now') WHERE id = ?1").bind(s.id).run(); }
    }
  }
  for (const s of subs) {
    const unsubUrl = `${base}/cancelar/?t=${s.token}`;
    const m = compose({ kind: "weekly", prazos, sectors: s.sectors ? s.sectors.split(",") : [], today, base, unsubUrl });
    if (!m) { stats.empty++; continue; }
    if (dryRun) { stats.sent++; continue; }
    const r = await send(env, { to: s.email, subject: m.subject, html: m.html, text: m.text, unsubUrl });
    if (r.skipped) stats.skipped++; else if (r.ok) stats.sent++; else stats.failed++;
    await env.DB.prepare("INSERT INTO sends (subscriber_id, kind, week, ok, status, info) VALUES (?1, 'weekly', ?2, ?3, ?4, ?5)")
      .bind(s.id, week, r.ok ? 1 : 0, r.status || 0, r.skipped ? "desligado" : r.ok ? `${m.count} prazos` : r.body).run();
  }
  if (!dryRun) {
    // Weekly retention must not purge independently confirmed personal dates.
    const eligibleForPurge = " AND (personal_requested_at IS NULL OR (personal_confirmed_at IS NULL AND personal_requested_at < datetime('now','-30 days')) OR personal_stopped_at < datetime('now','-30 days'))";
    await env.DB.prepare("DELETE FROM personal_dates WHERE subscriber_id IN (SELECT id FROM subscribers WHERE personal_stopped_at < datetime('now','-30 days'))").run();
    await env.DB.prepare("DELETE FROM personal_dispatch WHERE subscriber_id IN (SELECT id FROM subscribers WHERE personal_stopped_at < datetime('now','-30 days'))").run();
    await env.DB.prepare("DELETE FROM sends WHERE subscriber_id IN (SELECT id FROM subscribers WHERE unsubscribed_at < datetime('now','-30 days')" + eligibleForPurge + ")").run();
    const del = await env.DB.prepare("DELETE FROM subscribers WHERE unsubscribed_at < datetime('now','-30 days')" + eligibleForPurge).run();
    stats.purged = del.meta.changes;
    // Pedidos nunca confirmados: apagar ao fim de 30 dias (minimização de dados; a página de privacidade di-lo).
    await env.DB.prepare("DELETE FROM sends WHERE subscriber_id IN (SELECT id FROM subscribers WHERE confirmed_at IS NULL AND consent_at < ?1" + eligibleForPurge + ")").bind(new Date(Date.now() - 30 * 86400000).toISOString()).run();
    const delp = await env.DB.prepare("DELETE FROM subscribers WHERE confirmed_at IS NULL AND consent_at < ?1" + eligibleForPurge).bind(new Date(Date.now() - 30 * 86400000).toISOString()).run();
    stats.purged_pendentes = delp.meta.changes;
  }
  return stats;
}

const worker = {
  async scheduled(_event, env, ctx) {
    if (_event.cron === "0 6,7 * * *") {
      ctx.waitUntil(daily(env, new Date(_event.scheduledTime)).then(s => console.log("datalimite daily", JSON.stringify(s))));
      return;
    }
    if (_event.cron !== "15 7 * * MON") return;
    ctx.waitUntil(run(env).then((s) => console.log("datalimite semanal", JSON.stringify(s))));
  },
  // POST /run com o cabeçalho x-admin-key: corre à mão (?dry=1 só conta; ?only=email envia só a esse inscrito).
  async fetch(request, env) {
    const u = new URL(request.url);
    if (request.method !== "POST" || u.pathname !== "/run" || !env.ADMIN_KEY || request.headers.get("x-admin-key") !== env.ADMIN_KEY)
      return new Response("Not found", { status: 404 });
    const s = await run(env, { dryRun: u.searchParams.get("dry") === "1", only: u.searchParams.get("only") });
    return Response.json(s);
  },
};

export default worker;
