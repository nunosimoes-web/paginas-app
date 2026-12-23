// datalimite.pt: calendário escolar 2026/27. Lê calendario-escolar.json (uma linha por data, com artigo, fonte e data de leitura),
// valida-o e gera o .ics. A página e o PDF usam os mesmos dados, por isso nunca diferem entre si (G0).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const utc = (iso) => new Date(iso + "T12:00:00Z");
export const GRUPOS = ["periodos", "interrupcoes", "especial", "exames"];

export function carregarEscolar() {
  const dados = JSON.parse(fs.readFileSync(path.join(ROOT, "calendario-escolar.json"), "utf8"));
  const erros = [];
  if (!ISO.test(dados.verificado)) erros.push("verificado inválido");
  const ids = new Set();
  for (const l of dados.linhas) {
    if (!/^[a-z0-9-]+$/.test(l.id) || ids.has(l.id)) erros.push("id inválido ou repetido: " + l.id);
    ids.add(l.id);
    if (!GRUPOS.includes(l.grupo)) erros.push(`${l.id}: grupo inválido`);
    if (!ISO.test(l.data_inicio) || (l.data_fim != null && (!ISO.test(l.data_fim) || l.data_fim < l.data_inicio))) erros.push(`${l.id}: datas inválidas`);
    if (!l.artigo || !l.citacao || !ISO.test(l.lido_em || "")) erros.push(`${l.id}: falta artigo, citação ou data de leitura`);
    if (!/^https:\/\/(files\.)?diariodarepublica\.pt\//.test(l.fonte_url)) erros.push(`${l.id}: a fonte tem de ser o Diário da República`);
  }
  if (erros.length) throw new Error("calendario-escolar.json: " + erros.join("; "));
  return dados;
}

const icsEsc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
function dobrar(l) { const out = []; let s = l; while (Buffer.byteLength(s) > 74) { let i = 74; while (Buffer.byteLength(s.slice(0, i)) > 74) i--; out.push(s.slice(0, i)); s = " " + s.slice(i); } out.push(s); return out.join("\r\n"); }
const compacta = (iso) => iso.replace(/-/g, "");
const seguinte = (iso) => new Date(utc(iso).getTime() + 86400000).toISOString().slice(0, 10);

/** Um evento de dia inteiro por linha; os intervalos são um só evento (DTEND exclusivo). */
export function icsEscolar(dados, base) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//datalimite.pt//calendario-escolar//PT", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsEsc("Calendário escolar 2026/27 — datalimite.pt")}`, "X-WR-TIMEZONE:Europe/Lisbon"];
  const stamp = compacta(dados.verificado) + "T000000Z";
  for (const l of dados.linhas) {
    const ambito = l.grupo === "especial" ? l.ambito : l.grupo === "exames" ? l.ambito : l.ambito;
    const desc = [`${l.rotulo}. ${ambito}.`, l.detalhe, `Fonte: ${l.artigo}. ${l.fonte_url}`, `Confirme com a sua escola: ${base}/calendario-escolar-2026-27/`].filter(Boolean).join("\n");
    lines.push("BEGIN:VEVENT", `UID:${l.id}@calendario-escolar-2026-27.datalimite.pt`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compacta(l.data_inicio)}`, `DTEND;VALUE=DATE:${compacta(seguinte(l.data_fim || l.data_inicio))}`,
      `SUMMARY:${icsEsc(l.rotulo + (l.grupo === "especial" ? " (ensino especial particular)" : ""))}`, `DESCRIPTION:${icsEsc(desc)}`, `URL:${base}/calendario-escolar-2026-27/`, "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(l.rotulo)}`, "TRIGGER:-P1D", "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(dobrar).join("\r\n") + "\r\n";
}
