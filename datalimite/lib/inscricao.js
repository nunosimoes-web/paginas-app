import { fallback } from "./fallback.js";
import { weeklyHit, weeklyType } from "../functions/api/hit.js";
import { requestPersonal } from "./personal.js";
// Inscrições do datalimite.pt com dupla confirmação (double opt-in), Turnstile e recusa de emails descartáveis.
// Usado pelas funções /api/subscribe e /api/confirm (Pages). Sem dependências; testável com um DB falso.
import { compose, composeConfirm, send, todayLisbon } from "./mail.js";
import { isDisposable } from "./descartaveis.js";

export const SECT = new Set(["particulares", "empresas", "independentes", "estudantes", "professores", "juristas", "pais", "jovens", "investigadores", "funcao-publica", "condutores", "associacoes"]);
export const REENVIO_MIN = 10; // não reenviar o email de confirmação ao mesmo endereço antes de 10 minutos
const clip = (v, n = 80) => (typeof v === "string" ? v.slice(0, n) : null);
const ok = (body) => ({ status: 200, body: { ok: true, ...body } });
const fail = (status, error) => ({ status, body: { ok: false, error } });

export const MSG = {
  invalido: "Esse email não parece válido.",
  consent: "Confirme que aceita receber o alerta.",
  descartavel: "Esse endereço parece ser de um serviço de email temporário. Use o seu email habitual para receber o alerta — é só para isso que o guardamos.",
  robo: "Não conseguimos confirmar que é uma pessoa. Recarregue a página e tente de novo.",
  config: "As inscrições estão em manutenção por uns minutos. Tente de novo mais tarde.",
  ligacao: "Esta ligação já não é válida. Peça o alerta de novo na página inicial.",
};

export async function verifyTurnstile(env, token, ip, fetchImpl = fetch) {
  if (!env.TURNSTILE_SECRET) return { ok: false, reason: "config" };
  if (!token || typeof token !== "string" || token.length > 2048) return { ok: false, reason: "sem-token" };
  const fd = new FormData();
  fd.append("secret", env.TURNSTILE_SECRET);
  fd.append("response", token);
  if (ip) fd.append("remoteip", ip);
  try {
    const r = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: fd });
    const j = await r.json();
    if (!j.success) return { ok: false, reason: (j["error-codes"] || []).join(",") || "falhou" };
    if (j.action && j.action !== "inscricao") return { ok: false, reason: "acao" };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: "rede:" + String(e).slice(0, 80) };
  }
}

// body: { email, sectors, consent, hp, ts (token Turnstile), ref, page, utm_* }
export async function handleSubscribe({ body: b, env, request, waitUntil = (p) => p, fetchImpl = fetch, now = new Date() }) {
  const metric = event => {
    if (b?.personal !== true) waitUntil(weeklyHit(env, weeklyType(b?.page), "alerta_" + event));
  };
  function reject(category, status, message) {
    metric("erro_" + category);
    return fail(status, message);
  }
  if (!b || typeof b !== "object") return reject("pedido", 400, "Pedido inválido.");
  if (b.hp) return ok({ estado: "pendente" }); // honeypot: finge sucesso
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 200) return reject("email", 400, MSG.invalido);
  if (b.consent !== true) return reject("consentimento", 400, MSG.consent);
  if (isDisposable(email)) return reject("descartavel", 400, MSG.descartavel);
  const ip = request?.headers?.get?.("cf-connecting-ip") || null;
  const nt = await fallback(env, request, b, now);
  if (nt && nt !== 200) return fail(nt, nt === 429 ? MSG.robo : MSG.config);
  const ts = nt ? { ok: true } : await verifyTurnstile(env, b.ts, ip, fetchImpl);
  if (!ts.ok) return ts.reason === "config" ? reject("config", 503, MSG.config) : reject("desafio", 403, MSG.robo);

  if (b.personal === true) return requestPersonal(env, email);
  const sectors = (Array.isArray(b.sectors) ? b.sectors : []).filter((s) => SECT.has(s)).join(",");
  const iso = now.toISOString();
  const cur = await env.DB.prepare("SELECT id, token, confirmed_at, unsubscribed_at, confirm_sent_at FROM subscribers WHERE email = ?1").bind(email).first();
  if (cur && cur.confirmed_at && !cur.unsubscribed_at) {
    metric("repetido_ativo");
    return ok({ estado: "ativo" });
  }
  if (cur && cur.confirm_sent_at && now - new Date(cur.confirm_sent_at) < REENVIO_MIN * 60000) {
    metric("repetido_pendente");
    return ok({ estado: "pendente" });
  }

  let row;
  if (cur) {
    row = await env.DB.prepare(
      `UPDATE subscribers SET sectors = ?2, page = ?4, consent_at = ?3, unsubscribed_at = NULL, confirmed_at = NULL, confirm_sent_at = ?3
       WHERE id = ?1 RETURNING id, token, sectors`
    ).bind(cur.id, sectors, iso, clip(b.page, 200)).first();
  } else {
    row = await env.DB.prepare(
      `INSERT INTO subscribers (email, sectors, source, utm_source, utm_medium, utm_campaign, utm_content, page, consent_at, token, confirm_sent_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?9) RETURNING id, token, sectors`
    ).bind(email, sectors, clip(b.ref, 200), clip(b.utm_source), clip(b.utm_medium), clip(b.utm_campaign), clip(b.utm_content), clip(b.page, 200), iso, crypto.randomUUID()).first();
  }
  if (!row) return reject("registo", 503, MSG.config);
  if (nt) await env.DB.prepare("INSERT OR IGNORE INTO form_nt_receipts VALUES ('alerta',?1,'[SEM TURNSTILE]')").bind(row.id).run();
  metric(!cur ? "pendente_novo" : cur.unsubscribed_at ? "reinscricao" : "repetido_pendente");
  waitUntil(sendConfirm(env, request, email, row));
  return ok({ ...(nt ? { unverified: true } : {}), estado: "pendente" });
}

function siteBase(env, request) { return (env.SITE_URL || new URL(request.url).origin).replace(/\/$/, ""); }

async function logSend(env, id, kind, r) {
  await env.DB.prepare("INSERT INTO sends (subscriber_id, kind, ok, status, info) VALUES (?1, ?2, ?3, ?4, ?5)")
    .bind(id, kind, r.ok ? 1 : 0, r.status || (r.skipped ? 0 : -1), r.skipped ? "desligado" : r.ok ? null : String(r.body || r.error || "").slice(0, 300)).run();
}

export async function sendConfirm(env, request, email, row) {
  try {
    const base = siteBase(env, request);
    const m = composeConfirm({ base, confirmUrl: `${base}/confirmar/?t=${row.token}`, sectors: row.sectors ? row.sectors.split(",") : [] });
    const r = await send(env, { to: email, subject: m.subject, html: m.html, text: m.text });
    await logSend(env, row.id, "confirm", r);
  } catch (e) {
    await logSend(env, row.id, "confirm", { ok: false, error: String(e) }).catch(() => {});
  }
}

export async function sendWelcome(env, request, email, row) {
  try {
    const base = siteBase(env, request);
    const res = await env.ASSETS.fetch(new URL("/prazos.json", request.url));
    const { prazos } = await res.json();
    const unsubUrl = `${base}/cancelar/?t=${row.token}`;
    const m = compose({ kind: "welcome", prazos, sectors: row.sectors ? row.sectors.split(",") : [], today: todayLisbon(), base, unsubUrl });
    const r = await send(env, { to: email, subject: m.subject, html: m.html, text: m.text, unsubUrl });
    await logSend(env, row.id, "welcome", r);
    if (r.ok) await env.DB.prepare("UPDATE subscribers SET welcomed_at = datetime('now') WHERE id = ?1").bind(row.id).run();
  } catch (e) {
    await logSend(env, row.id, "welcome", { ok: false, error: String(e) }).catch(() => {});
  }
}

// POST /api/confirm?t=TOKEN — ativa a inscrição. Idempotente: confirmar duas vezes não reenvia as boas-vindas.
export async function handleConfirm({ token, env, request, waitUntil = (p) => p }) {
  if (!/^[0-9a-f-]{36}$/.test(token || "")) return fail(400, MSG.ligacao);
  const row = await env.DB.prepare(
    `UPDATE subscribers SET confirmed_at = datetime('now')
     WHERE token = ?1 AND unsubscribed_at IS NULL AND confirmed_at IS NULL AND confirm_sent_at IS NOT NULL
     RETURNING id, email, token, sectors, welcomed_at, page`
  ).bind(token).first();
  if (!row) {
    const active = await env.DB.prepare(
      "SELECT id FROM subscribers WHERE token = ?1 AND unsubscribed_at IS NULL AND confirmed_at IS NOT NULL"
    ).bind(token).first();
    return active ? ok({ estado: "ativo" }) : fail(404, MSG.ligacao);
  }
  waitUntil(weeklyHit(env, weeklyType(row.page), "alerta_confirmado"));
  if (!row.welcomed_at) waitUntil(sendWelcome(env, request, row.email, row));
  return ok({ estado: "ativo" });
}
