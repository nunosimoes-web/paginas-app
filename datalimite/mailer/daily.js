import { due } from "../lib/dates.js";
import { send, todayLisbon } from "../lib/mail.js";
import { active } from "../lib/personal.js";

const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

function message(env, user, items) {
  const unsubUrl = env.SITE_URL + "/cancelar/?t=" + user.personal_unsub;
  const manage = env.SITE_URL + "/as-minhas-datas/";
  const lines = items.map(({ title, occurrence, offset }) =>
    (offset === 0 ? "Hoje" : offset === 1 ? "Amanhã" : "Daqui a " + offset + " dias") +
    " (" + occurrence.split("-").reverse().join("/") + ") — " + title);
  const subject = "As suas datas pessoais · datalimite.pt";
  return { to:user.email, subject, unsubUrl,
    html:`<h1>As suas datas pessoais</h1><ul>${lines.map(line => "<li>" + escape(line) + "</li>").join("")}</ul>
      <p><a href="${manage}">Gerir datas</a> · <a href="${unsubUrl}">Cancelar lembretes</a></p><p>datalimite.pt</p>`,
    text:[subject,...lines,"Gerir datas: " + manage,"Cancelar lembretes: " + unsubUrl].join("\n") };
}

// The daily trigger fires at both possible UTC hours. Use scheduledTime, not dispatch time.
export async function daily(env, now) {
  const stats = { sent:0, failed:0, held:0 };
  const hour = new Intl.DateTimeFormat("pt-PT",{ timeZone:"Europe/Lisbon",hour:"2-digit",hourCycle:"h23" }).formatToParts(now)
    .find(part => part.type === "hour").value;
  if (hour !== "07" || env.SEND_ENABLED !== "1") return stats;
  const day = todayLisbon(now);
  const db = env.DB;
  let cursor = 0;
  while (true) {
    // Page by owner, never split one person's digest across two batches.
    const users = await db.prepare(`SELECT id,email,personal_unsub FROM subscribers s WHERE id>? AND ${active}
      AND EXISTS(SELECT 1 FROM personal_dates d WHERE d.subscriber_id=s.id AND deleted_at IS NULL)
      AND NOT EXISTS(SELECT 1 FROM personal_dispatch p WHERE p.subscriber_id=s.id AND p.day=? AND p.status!='failed')
      ORDER BY id LIMIT 100`).bind(cursor,day).all();
    if (!users.results.length) break;
    const groups = new Map(users.results.map(s => [s.id,[]]));
    const rows = await db.prepare(`SELECT id,subscriber_id,date,title,rule,offsets FROM personal_dates
      WHERE deleted_at IS NULL AND subscriber_id IN (SELECT value FROM json_each(?)) ORDER BY id`)
      .bind(JSON.stringify([...groups.keys()])).all();
    for (const row of rows.results) groups.get(row.subscriber_id).push(row);
    for (const user of users.results) {
      cursor = user.id;
      const items = due(groups.get(user.id),day);
      if (!items.length) continue;
      // Claim before contacting Listmonk. An indeterminate network outcome is held
      // for reconciliation, never automatically replayed as a second message.
      const claim = await db.prepare(`INSERT INTO personal_dispatch(subscriber_id,day,status)
        SELECT id,?,'pending' FROM subscribers WHERE id=? AND ${active}
        ON CONFLICT(subscriber_id,day) DO UPDATE SET status='pending' WHERE status='failed'`)
        .bind(day,user.id).run();
      if (!claim.meta.changes) continue;
      const mark = status => db.prepare("UPDATE personal_dispatch SET status=? WHERE subscriber_id=? AND day=?")
        .bind(status,user.id,day);
      try {
        const res = await send(env,message(env,user,items));
        if (!res.ok) {
          await mark("failed").run();
          stats.failed++;
          continue;
        }
        await db.batch([db.prepare(`INSERT OR IGNORE INTO reminders_sent(date_id,occurrence,offset)
          SELECT d.id,json_extract(j.value,'$.occurrence'),json_extract(j.value,'$.offset')
          FROM json_each(?) j JOIN personal_dates d ON d.id=json_extract(j.value,'$.id')
          WHERE d.subscriber_id=?`).bind(JSON.stringify(items.map(({id,occurrence,offset}) => ({id,occurrence,offset}))),user.id),
          mark("sent")]);
        stats.sent++;
      } catch { stats.held++; }
    }
    if (users.results.length < 100) break;
  }
  return stats;
}
