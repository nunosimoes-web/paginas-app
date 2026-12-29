import { fallback } from "./fallback.js";
// POST /api/pedido — pedido de um pacote do teste T05 (mapa de resíduos), feito depois de ver o preço na página.
// Guarda no D1 (tabela pedidos, is_test=1 para endereços +teste). Não cobra nada. Depois de gravar, envia UM aviso interno
// (lib/aviso-pedido.js) para a equipa; os endereços +teste só avisam leadshortcut+teste@gmail.com. Nunca escreve à empresa.
// Só aceita o kind do T05: os de T06/T11 (PR #177) não estão aprovados e ficam recusados (400) até ele entrar.
// Anti-robô: honeypot + Turnstile (ação «pedido») + recusa de emails descartáveis. Sem dependências; testável com um DB falso.
import { isDisposable } from "./descartaveis.js";
import { KIND_T05, PACOTES_T05, TESTE_T05 } from "./pacotes-t05.js";
import { avisarPedido } from "./aviso-pedido.js";

export const KINDS = new Set([KIND_T05]);
const clip = (v, n = 80) => (typeof v === "string" ? v.trim().slice(0, n) || null : null);
const ok = (body) => ({ status: 200, body: { ok: true, ...body } });
const fail = (status, error) => ({ status, body: { ok: false, error } });

export const MSG = {
  invalido: "Esse email não parece válido.",
  consent: "Confirme que aceita ser contactado sobre este pedido.",
  descartavel: "Esse endereço parece ser de um serviço de email temporário. Use o seu email habitual.",
  robo: "Não conseguimos confirmar que é uma pessoa. Recarregue a página e tente de novo.",
  config: "O formulário está em manutenção por uns minutos. Tente de novo mais tarde.",
  tipo: "Pedido inválido.",
  nome: "Escreva o seu nome.",
  empresa: "Escreva o nome da empresa.",
  preco: "Esta página mudou entretanto. Recarregue-a e volte a enviar.",
};

export const isTestEmail = (email) => /\+teste@/i.test(email);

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
    if (j.action && j.action !== "pedido") return { ok: false, reason: "acao" };
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: "rede:" + String(e).slice(0, 80) };
  }
}

// body: { kind, pacote, nome, empresa, email, msg, consent, hp, ts (token Turnstile), page, ref, preco, utm_* }
// waitUntil: opcional (no Pages é context.waitUntil); sem ele o aviso é esperado. sendImpl: só para testes.
/** @param {{ body: any, env: any, request?: any, fetchImpl?: any, now?: Date, waitUntil?: ((p: Promise<unknown>) => void) | null, sendImpl?: any }} a */
export async function handlePedido({ body: b, env, request = null, fetchImpl = fetch, now = new Date(), waitUntil = null, sendImpl }) {
  if (!b || typeof b !== "object") return fail(400, MSG.tipo);
  if (b.hp) return ok({ estado: "recebido" }); // honeypot: finge sucesso
  if (!KINDS.has(b.kind)) return fail(400, MSG.tipo);
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 200) return fail(400, MSG.invalido);
  if (b.consent !== true) return fail(400, MSG.consent);
  const teste = isTestEmail(email);
  if (!PACOTES_T05[b.pacote]) return fail(400, MSG.tipo);
  if (!clip(b.nome)) return fail(400, MSG.nome);
  if (!clip(b.empresa, 120)) return fail(400, MSG.empresa);
  // Só conta um pedido feito depois de ver o preço: a página envia o preço que mostrou e tem de ser o do pacote.
  if (b.preco !== PACOTES_T05[b.pacote].preco) return fail(409, MSG.preco);
  if (!teste && isDisposable(email)) return fail(400, MSG.descartavel);
  const ip = request?.headers?.get?.("cf-connecting-ip") || null;
  const nt = await fallback(env, request, b, now);
  if (nt && nt !== 200) return fail(nt, nt === 429 ? MSG.robo : MSG.config);
  const ts = nt ? { ok: true } : await verifyTurnstile(env, b.ts, ip, fetchImpl);
  if (!ts.ok) return ts.reason === "config" ? fail(503, MSG.config) : fail(403, MSG.robo);
  return gravarT05({ b, email, teste, env, now, waitUntil, sendImpl, unverified: nt === 200 });
}

// T05: pedido de um pacote (A ou B) depois de ver o preço na página. Grava teste, pacote, preço mostrado e is_test.
async function gravarT05({ b, email, teste, env, now, waitUntil, sendImpl, unverified }) {
  const r = await env.DB.prepare(
    `INSERT OR IGNORE INTO pedidos (kind, email, nome, empresa, teste, pacote, msg, page, ref, utm_source, utm_medium, utm_campaign, utm_content, preco_mostrado, consent_at, is_test)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)`
  ).bind(KIND_T05, email, clip(b.nome), clip(b.empresa, 120), TESTE_T05, b.pacote, clip(b.msg, 1000), clip(b.page, 200), clip(b.ref, 200),
    clip(b.utm_source), clip(b.utm_medium), clip(b.utm_campaign), clip(b.utm_content), PACOTES_T05[b.pacote].preco, now.toISOString(), teste ? 1 : 0).run();
  const novo = (r?.meta?.changes ?? 1) > 0;
  if (novo) {
    // O pedido já está gravado: o aviso corre à parte e nunca muda a resposta (avisarPedido não lança).
    if (unverified) await env.DB.prepare("INSERT OR IGNORE INTO form_nt_receipts VALUES ('pedido',?1,'[SEM TURNSTILE]')").bind(r.meta.last_row_id).run();
    const pedido = { unverified, id: r?.meta?.last_row_id ?? null, pacote: b.pacote, preco: PACOTES_T05[b.pacote].preco, nome: clip(b.nome), empresa: clip(b.empresa, 120), email, msg: clip(b.msg, 1000), isTest: teste };
    const aviso = avisarPedido({ env, pedido, now, ...(sendImpl ? { sendImpl } : {}) }).catch(() => {});
    if (waitUntil) waitUntil(aviso); else await aviso;
  }
  return ok({ ...(unverified ? { unverified: true } : {}), estado: novo ? "recebido" : "ja-recebido" });
}
