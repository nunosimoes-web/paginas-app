// Aviso interno de um pedido de pacote do T05 (job 1986). Quem fez o pedido já viu o preço e a página promete resposta
// em 2 dias úteis: o pedido não pode ficar parado na base sem ninguém saber.
// Canal que o projeto já usa (sem segredo novo): Listmonk /api/tx, o mesmo `send()` das confirmações de inscrição.
// Destino real: a caixa do T03 (to_email de pm-contact.php), lida pelo conector Gmail da equipa. Linhas de teste (is_test=1):
// SÓ leadshortcut+teste@gmail.com, nunca um endereço que chegue ao Nuno (regra de 22/12).
// Um aviso que falha nunca estraga o pedido: regista no log e o pedido continua gravado.
import { send } from "./mail.js";

export const AVISO_DESTINO_REAL = "projetos@paginasemetaforas.pt";
export const AVISO_DESTINO_TESTE = "leadshortcut+teste@gmail.com";
export const AVISO_TIMEOUT_MS = 6000;

export const destinoAviso = (isTest) => (isTest ? AVISO_DESTINO_TESTE : AVISO_DESTINO_REAL);

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const linha = (s) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();

export function horaLisboa(now) {
  const f = new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute} (Lisboa)`;
}

// pedido: { pacote, preco, nome, empresa, email, msg, id, isTest }. Só o que a pessoa escreveu, mais pacote, preço, hora e chave da linha.
export function comporAviso(pedido, now = new Date()) {
  const teste = pedido.isTest ? " · TESTE" : "";
  const subject = `${pedido.unverified ? "[SEM TURNSTILE] " : ""}[T05] Pedido de pacote ${pedido.pacote} — ${linha(pedido.empresa).slice(0, 80)}${teste}`;
  const campos = [
    ["Teste", "T05 · mapa de resíduos (MIRR)"],
    ["Pacote", pedido.pacote],
    ["Preço mostrado", pedido.preco],
    ["Recebido", horaLisboa(now)],
    ["Id do pedido", `${pedido.id ?? "?"} (D1 datalimite, tabela pedidos, kind servico_t05)`],
    ["Empresa", linha(pedido.empresa)],
    ["Nome", linha(pedido.nome)],
    ["Email", pedido.email],
    ["Mensagem", linha(pedido.msg) || "(sem mensagem)"],
  ];
  const fim = pedido.isTest ? "Linha de teste (is_test=1): não conta no placar." : "A página prometeu resposta em 2 dias úteis: responder hoje, com o preço, pelo texto aprovado.";
  const text = campos.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${fim}\n`;
  const html = `<p>${campos.map(([k, v]) => `<strong>${esc(k)}:</strong> ${esc(v)}`).join("<br>")}</p><p>${esc(fim)}</p>`;
  return { subject, text, html };
}

const comTempo = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

// Nunca lança: devolve { ok } e regista o motivo. `sendImpl` só existe para os testes.
export async function avisarPedido({ env, pedido, now = new Date(), sendImpl = send, log = console }) {
  const to = destinoAviso(!!pedido.isTest);
  try {
    const m = comporAviso(pedido, now);
    const r = await comTempo(sendImpl(env, { to, subject: m.subject, html: m.html, text: m.text }), AVISO_TIMEOUT_MS);
    if (!r?.ok) {
      log.error(JSON.stringify({ evento: "aviso_pedido_t05", ok: false, id: pedido.id ?? null, motivo: r?.skipped ? "envio-desligado" : `listmonk-${r?.status ?? "?"}` }));
      return { ok: false, to };
    }
    log.log(JSON.stringify({ evento: "aviso_pedido_t05", ok: true, id: pedido.id ?? null, teste: !!pedido.isTest }));
    return { ok: true, to };
  } catch (e) {
    log.error(JSON.stringify({ evento: "aviso_pedido_t05", ok: false, id: pedido.id ?? null, motivo: String(e?.message ?? e).slice(0, 120) }));
    return { ok: false, to };
  }
}
