// POST /api/pedido — sinal dos testes T06 (orçamento de limpeza) e T11 (aviso grátis / ajuda paga do Pedido Único).
// Guarda no D1 (tabela pedidos, is_test=1 para endereços +teste). Não cobra nada, não envia email a ninguém.
// Anti-robô: honeypot + Turnstile (ação «pedido») + recusa de emails descartáveis. Sem dependências; testável com um DB falso.
import { isDisposable } from "./descartaveis.js";
import { KIND_T05, PACOTES_T05, TESTE_T05 } from "./pacotes-t05.js";

export const KINDS = new Set(["orcamento_limpeza", "lembrete_pu", "ajuda_paga_pu", KIND_T05]);
export const AREAS = new Set(["ate-05", "05-2", "2-10", "mais-10", "nao-sei"]);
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

// body: { kind, email, concelho, area, msg, consent, hp, ts (token Turnstile), page, ref, preco, utm_* }
export async function handlePedido({ body: b, env, request = null, fetchImpl = fetch, now = new Date() }) {
  if (!b || typeof b !== "object") return fail(400, MSG.tipo);
  if (b.hp) return ok({ estado: "recebido" }); // honeypot: finge sucesso
  if (!KINDS.has(b.kind)) return fail(400, MSG.tipo);
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 200) return fail(400, MSG.invalido);
  if (b.consent !== true) return fail(400, MSG.consent);
  const teste = isTestEmail(email);
  if (b.kind === KIND_T05) {
    if (!PACOTES_T05[b.pacote]) return fail(400, MSG.tipo);
    if (!clip(b.nome)) return fail(400, MSG.nome);
    if (!clip(b.empresa, 120)) return fail(400, MSG.empresa);
    // Só conta um pedido feito depois de ver o preço: a página envia o preço que mostrou e tem de ser o do pacote.
    if (b.preco !== PACOTES_T05[b.pacote].preco) return fail(409, MSG.preco);
  }
  if (!teste && isDisposable(email)) return fail(400, MSG.descartavel);
  const ip = request?.headers?.get?.("cf-connecting-ip") || null;
  const ts = await verifyTurnstile(env, b.ts, ip, fetchImpl);
  if (!ts.ok) return ts.reason === "config" ? fail(503, MSG.config) : fail(403, MSG.robo);
  if (b.kind === KIND_T05) return gravarT05({ b, email, teste, env, now });
  const area = AREAS.has(b.area) ? b.area : null;
  const r = await env.DB.prepare(
    `INSERT OR IGNORE INTO pedidos (kind, email, concelho, area, msg, page, ref, utm_source, utm_medium, utm_campaign, utm_content, preco_mostrado, consent_at, is_test)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)`
  ).bind(b.kind, email, clip(b.concelho, 80), area, clip(b.msg, 1000), clip(b.page, 200), clip(b.ref, 200),
    clip(b.utm_source), clip(b.utm_medium), clip(b.utm_campaign), clip(b.utm_content), clip(b.preco, 80), now.toISOString(), teste ? 1 : 0).run();
  const novo = (r?.meta?.changes ?? 1) > 0;
  return ok({ estado: novo ? "recebido" : "ja-recebido" });
}

// T05: pedido de um pacote (A ou B) depois de ver o preço na página. Grava teste, pacote, preço mostrado e is_test.
async function gravarT05({ b, email, teste, env, now }) {
  const r = await env.DB.prepare(
    `INSERT OR IGNORE INTO pedidos (kind, email, nome, empresa, teste, pacote, msg, page, ref, utm_source, utm_medium, utm_campaign, utm_content, preco_mostrado, consent_at, is_test)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)`
  ).bind(KIND_T05, email, clip(b.nome), clip(b.empresa, 120), TESTE_T05, b.pacote, clip(b.msg, 1000), clip(b.page, 200), clip(b.ref, 200),
    clip(b.utm_source), clip(b.utm_medium), clip(b.utm_campaign), clip(b.utm_content), PACOTES_T05[b.pacote].preco, now.toISOString(), teste ? 1 : 0).run();
  const novo = (r?.meta?.changes ?? 1) > 0;
  return ok({ estado: novo ? "recebido" : "ja-recebido" });
}
