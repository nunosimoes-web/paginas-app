import { send } from "./mail.js";
import { validDate } from "./dates.js";

const secret = () => crypto.randomUUID().replaceAll("-","") + crypto.randomUUID().replaceAll("-","");
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",
  new TextEncoder().encode(value))), b => b.toString(16).padStart(2,"0")).join("");
const success = body => ({ status: 200, body: { ok: true, ...body } });
const error = (status = 403) => ({ status, body: { ok: false, error: status === 403 ?
  "Ligação inválida ou expirada. Peça uma nova ligação." : "Verifique a descrição, a data e os avisos." } });

export async function requestPersonal(env, email) {
  if (/[<>,;"]/.test(email)) return { status:400, body:{ok:false,error:"Indique um único endereço de email."} };
  if (env.SEND_ENABLED !== "1" || !env.SITE_URL) return { status: 503, body: { ok:false, error:"Serviço indisponível." } };
  const code = secret();
  const key = await digest(code);
  // One atomic cooldown, including concurrent requests for an existing weekly subscriber.
  const row = await env.DB.prepare(`INSERT INTO subscribers(email,token,consent_at,personal_requested_at,personal_pending)
    VALUES(?1,?2,?3,CURRENT_TIMESTAMP,?4)
    ON CONFLICT(email) DO UPDATE SET personal_requested_at=CURRENT_TIMESTAMP, personal_pending=excluded.personal_pending
    WHERE personal_requested_at IS NULL OR personal_requested_at <= datetime('now','-10 minutes')
    RETURNING id`).bind(email, crypto.randomUUID(), new Date().toISOString(), key).first();
  if (row) {
    const link = env.SITE_URL + "/as-minhas-datas/?c=" + code;
    const subject = "Confirme o seu email para abrir as Datas pessoais";
    const note = "A ligação é pessoal, só funciona uma vez e expira em 30 minutos. Se não fez este pedido, ignore esta mensagem.";
    let accepted = false;
    try {
      const result = await send(env, { to:email, subject,
        html:`<h1>datalimite.pt</h1><p><a href="${link}">Confirmar o email e abrir as Datas pessoais</a></p><p>${note}</p>`,
        text:subject + "\n" + link + "\n" + note + "\ndatalimite.pt" });
      accepted = result.ok;
    } catch { /* Never log addresses, links or provider payloads. */ }
    if (!accepted) {
      await env.DB.prepare("UPDATE subscribers SET personal_pending=NULL WHERE id=? AND personal_pending=?").bind(row.id,key).run();
      return { status:503, body:{ok:false,error:"Não foi possível enviar a ligação. Tente novamente daqui a 10 minutos."} };
    }
  }
  return success({ estado:"pendente" });
}

export async function confirmPersonal(env, code) {
  if (!/^[a-f0-9]{64}$/.test(code)) return error();
  const token = secret();
  const row = await env.DB.prepare(`UPDATE subscribers SET personal_pending=NULL,
    personal_confirmed_at=COALESCE(personal_confirmed_at,CURRENT_TIMESTAMP), personal_stopped_at=NULL,
    personal_key=?, personal_unsub=COALESCE(personal_unsub,?)
    WHERE personal_pending=? AND personal_requested_at > datetime('now','-30 minutes') RETURNING id`)
    .bind(await digest(token), "p-" + crypto.randomUUID(), await digest(code)).first();
  if (!row) return error();
  // AFTER trigger runs after SQLite's RETURNING snapshot.
  const { pioneer_no } = await env.DB.prepare("SELECT pioneer_no FROM subscribers WHERE id=?").bind(row.id).first();
  return success({ token, pioneer_no });
}

export const active = "personal_confirmed_at IS NOT NULL AND personal_stopped_at IS NULL";
const owner = "(SELECT id FROM subscribers WHERE personal_key=?1 AND " + active + ")";
export async function manage(db, token, body) {
  if (!/^[a-f0-9]{64}$/.test(token) || !body) return error();
  const key = await digest(token);
  const query = (sql, ...args) => db.prepare(sql).bind(key,...args);
  const { action, id, title, date, rule, offsets } = body;
  if (action === "delete-all") {
    const [,result] = await db.batch([
      query("DELETE FROM sends WHERE subscriber_id=" + owner),
      query("DELETE FROM subscribers WHERE id=" + owner)
    ]);
    return result.meta.changes ? success({}) : error();
  }
  if (action === "rotate" || action === "feed") {
    const fresh = secret();
    const update = action === "rotate" ? "personal_key=?2,calendar_key=NULL,personal_pending=NULL" : "calendar_key=?2";
    const r = await query("UPDATE subscribers SET " + update + " WHERE id=" + owner, await digest(fresh)).run();
    return r.meta.changes ? success({ token:fresh }) : error();
  }
  if (action === "remove") {
    if (!Number.isSafeInteger(id)) return error(400);
    const r = await query("DELETE FROM personal_dates WHERE subscriber_id=" + owner + " AND id=?2",id).run();
    if (!r.meta.changes) return error(404);
  } else if (action === "save") {
    if (!validDate(body) || (id != null && !Number.isSafeInteger(id))) return error(400);
    const fields = [title.trim(),date,rule,JSON.stringify(offsets)];
    const r = id == null ?
      await query(`INSERT INTO personal_dates(subscriber_id,title,date,rule,offsets)
        SELECT id,?2,?3,?4,?5 FROM subscribers WHERE id=${owner}`,...fields).run() :
      await query(`UPDATE personal_dates SET title=?2,date=?3,rule=?4,offsets=?5
         WHERE subscriber_id=${owner} AND id=?6`,...fields,id).run();
    if (!r.meta.changes) return error(404);
  } else if (action !== "list") return error(400);
  const user = await query("SELECT pioneer_no FROM subscribers WHERE id=" + owner).first();
  if (!user) return error();
  const rows = await query(`SELECT id,title,date,rule,offsets FROM personal_dates
    WHERE subscriber_id=${owner} AND deleted_at IS NULL ORDER BY date,id`).all();
  return success({ ...user, dates:rows.results.map(r => ({ ...r, offsets:JSON.parse(r.offsets) })) });
}

export async function feed(db, token) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const rows = await db.prepare(`SELECT d.id,d.title,d.date,d.rule,d.created_at FROM subscribers s
    LEFT JOIN personal_dates d ON s.id=d.subscriber_id AND d.deleted_at IS NULL
    WHERE calendar_key=? AND ${active} ORDER BY d.id`).bind(await digest(token)).all();
  return rows.results.length ? rows.results.filter(r => r.id != null) : null;
}
