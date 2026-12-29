import bolsas from "../../data/bolsas.json" with { type: "json" };
import { guias } from "../../longtail.mjs";
import { conformidade } from "../../conformidade.mjs";

// A mesma classificação na build e na confirmação, sem associar eventos a pessoas.
const types = new Map([
  ["/", "home"], ["/pontes-2027/", "ponte"], ["/proximos/", "agenda"],
  ["/bolsas-premios-candidaturas/", "bolsas"], ["/incorporar/", "incorporar"],
  ...bolsas.map(p => [`/${p.id}/`, "bolsas"]),
  ...guias.map(p => [`/${p.id}/`, "guia"]),
  ...conformidade.map(p => [`/${p.id}/`, "conformidade"]),
]);
export function weeklyType(path) {
  if (typeof path !== "string") return "outra";
  if (types.has(path)) return types.get(path);
  if (/^\/sector\/[a-z-]+\/$/.test(path)) return "sector";
  if (/^\/\d{4}\/\d{2}\/$/.test(path)) return "agenda";
  return /^\/[a-z0-9-]+\/$/.test(path) ? "prazo" : "outra";
}

export const campaignTags = ["email", "boas-vindas", "rss", "feed", "embed", "widget", "todos", "calculo",
  "particulares", "empresas", "independentes", "estudantes", "professores", "pais", "juristas", "jovens",
  "investigadores", "funcao-publica", "condutores", "associacoes", "imigrantes", "escolas", "instituicoes-ensino-superior"];
const campaign = value => typeof value === "string" && (campaignTags.includes(value) || /^semanal-\d{4}-\d{2}-\d{2}$/.test(value)) ? value : null;
function origin(value) {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) ? url.origin + "/" : null;
  } catch { return null; }
}

const categories = new Set([...types.values(), "sector", "prazo", "outra"]);
const clientEvents = new Set(["alerta_vista", "alerta_abertura", "alerta_inicio", "alerta_tentativa",
  "alerta_erro_email", "alerta_erro_consentimento", "alerta_erro_rede", "alerta_erro_desafio"]);

// Só dimensões fechadas. Uma falha de medição nunca impede a inscrição.
export async function weeklyHit(env, type, event) {
  if (!categories.has(type)) return;
  try {
    await env.DB.prepare("INSERT INTO hits (path, ev) VALUES (?1, ?2)").bind(type, event).run();
  } catch { /* a inscrição é a fonte de verdade */ }
}

// POST /api/hit — contagem agregada de visitas, sem cookies nem IP.
export async function onRequestPost({ request, env }) {
  try {
    const b = JSON.parse(await request.text());
    if (clientEvents.has(b.ev)) {
      await weeklyHit(env, b.type, b.ev);
      return new Response(null, { status: 204 });
    }
    // O cliente não pode declarar pedidos nem confirmações. MIRR usa signup.
    const ev = b.ev;
    if (!["view", "ics", "out", "signup", "embed"].includes(ev)) return new Response(null, { status: 204 });
    if (typeof b.p !== "string" || b.p.length > 200 || !/^(?:\/(?:[a-z0-9-]+\/)*|\/404|\/embed\.js)$/.test(b.p)) return new Response(null, { status: 204 });
    await env.DB.prepare("INSERT INTO hits (path, ref, utm_source, utm_medium, utm_campaign, utm_content, ev, country, vid) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
      .bind(b.p, origin(b.r), campaign(b.utm_source), campaign(b.utm_medium), campaign(b.utm_campaign), null, ev, request.cf?.country || null, ev === "embed" ? campaign(b.x) : null).run();
  } catch {}
  return new Response(null, { status: 204 });
}
