// datalimite.pt: dois PDF A4 de 1 página gerados no build a partir da lista de prazos (a mesma de prazos.json).
//   (a) Calendário forense 2027: férias judiciais, feriados nacionais e regra de contagem.
//   (b) Calendário fiscal 2027, empresas e independentes: todas as datas do ano com a ligação de cada prazo.
// PDF escrito à mão (Helvetica e Helvetica-Bold, WinAnsi), sem dependências e sem datas aleatórias:
// a mesma entrada dá sempre os mesmos bytes (G2). As datas vêm só dos prazos; nada é escrito à mão aqui.
import { holidays } from "./feriados.mjs";

export const A4 = { w: 595.276, h: 841.89 };
const M = 28; // margem
const R = A4.w - M; // limite direito

// ---------- datas ----------
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MESES_CURTOS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const utc = (iso) => new Date(iso + "T12:00:00Z");
const br = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const dow = (iso) => utc(iso).getUTCDay();
const addDays = (iso, n) => new Date(utc(iso).getTime() + 86400000 * n).toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.round((utc(b) - utc(a)) / 86400000) + 1;

/** As datas de um prazo: a regra do build (datas + data_fim), em ordem. */
export function datasDe(p) {
  const brutas = (Array.isArray(p.datas) ? p.datas : []).map((x) => (x && typeof x === "object" ? x.data : x));
  return [...new Set([...brutas, p.data_fim].filter((s) => typeof s === "string" && ISO.test(s)))].sort();
}

// ---------- tipos de letra (larguras Helvetica, para quebrar e cortar linhas) ----------
const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const FONTES = { F1: { nome: "Helvetica", w: W_REG }, F2: { nome: "Helvetica-Bold", w: W_BOLD } };

const WINANSI = { "–": 0x96, "—": 0x97, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "€": 0x80, "…": 0x85 };
const SUBST = { " ": " ", " ": " ", " ": " ", "​": "", "≥": ">=", "≤": "<=", "→": "->", "×": "x", "½": "1/2" };
/** Texto seguro para WinAnsi: o que não existe é substituído (nunca rebenta o build). */
export function limpar(s) {
  let out = "";
  for (const ch of String(s ?? "")) {
    const c = ch.codePointAt(0);
    if (SUBST[ch] !== undefined) out += SUBST[ch];
    else if ((c >= 0x20 && c < 0x7f) || (c >= 0xa0 && c <= 0xff) || WINANSI[ch]) out += ch;
    else {
      const base = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
      out += base && base.codePointAt(0) < 0x7f && base >= " " ? base : "?";
    }
  }
  return out.replace(/\s+/g, " ").trim();
}
const larguraChar = (f, ch) => {
  const c = ch.codePointAt(0);
  if (c >= 32 && c <= 126) return f.w[c - 32];
  if (c === 0xb7) return 278; // ·
  if (c === 0xba || c === 0xaa) return 365; // º ª
  if (c === 0xab || c === 0xbb || c === 0x2013 || c === 0x80) return 556;
  if (c === 0x2014) return 1000;
  const base = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const b = base.codePointAt(0);
  return b >= 32 && b <= 126 ? f.w[b - 32] : 556;
};
const medir = (s, fonte, size) => ([...s].reduce((a, ch) => a + larguraChar(FONTES[fonte], ch), 0) * size) / 1000;
function caber(s, fonte, size, maxW) {
  if (medir(s, fonte, size) <= maxW) return s;
  let t = s;
  while (t.length > 1 && medir(t + "…", fonte, size) > maxW) t = t.slice(0, -1);
  return t.replace(/[\s,;:(-]+$/, "") + "…";
}
function quebrar(s, fonte, size, maxW) {
  const linhas = [];
  let atual = "";
  for (const palavra of s.split(" ")) {
    const t = atual ? atual + " " + palavra : palavra;
    if (atual && medir(t, fonte, size) > maxW) { linhas.push(atual); atual = palavra; } else atual = t;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

// ---------- página ----------
const n = (v) => String(Math.round(v * 100) / 100);
const cor = (h) => { const x = parseInt(h.slice(1), 16); return [(x >> 16) & 255, (x >> 8) & 255, x & 255].map((v) => n(v / 255)).join(" "); };
const C = { tinta: "#14161A", suave: "#5B6170", linha: "#E6E3DC", vermelho: "#C8102E", ambar: "#FCEBD7", ambarTxt: "#9A5100", rosa: "#FBE3E6", papel: "#FBFAF7", branco: "#FFFFFF", cinza: "#EEECE6", verde: "#0B6E4F" };
const esc = (s) => s.replace(/[\\()]/g, (m) => "\\" + m);
const bytes = (s) => [...s].map((ch) => String.fromCharCode(WINANSI[ch] ?? ch.codePointAt(0))).join("");

class Pagina {
  constructor() { this.ops = []; this.links = []; this.textos = []; }
  y(top) { return A4.h - top; }
  rect(x, top, w, h, fill) { this.ops.push(`${cor(fill)} rg ${n(x)} ${n(this.y(top + h))} ${n(w)} ${n(h)} re f`); }
  linha(x1, top1, x2, top2, stroke, largura = 0.5) { this.ops.push(`${cor(stroke)} RG ${n(largura)} w ${n(x1)} ${n(this.y(top1))} m ${n(x2)} ${n(this.y(top2))} l S`); }
  /** top = linha de base medida a partir do topo. */
  texto(x, top, s, { fonte = "F1", size = 8, cor: c = C.tinta, alinhar = "l" } = {}) {
    const t = limpar(s);
    if (!t) return 0;
    const w = medir(t, fonte, size);
    const x0 = alinhar === "c" ? x - w / 2 : alinhar === "r" ? x - w : x;
    this.ops.push(`BT /${fonte} ${n(size)} Tf ${cor(c)} rg 1 0 0 1 ${n(x0)} ${n(this.y(top))} Tm (${esc(bytes(t))}) Tj ET`);
    this.textos.push({ x: x0, y: this.y(top), w, size, fonte, texto: t });
    return w;
  }
  ligacao(x, top, w, h, url) { this.links.push({ rect: [x, this.y(top + h), x + w, this.y(top)], url }); }
}

function montarPdf(pg, { titulo, assunto, data }) {
  const partes = [];
  let off = 0;
  const offs = [];
  const put = (s) => { const b = Buffer.from(s, "latin1"); partes.push(b); off += b.length; };
  const obj = (id, corpo) => { offs[id] = off; put(`${id} 0 obj\n${corpo}\nendobj\n`); };
  const conteudo = pg.ops.join("\n");
  const primeiroLink = 8;
  const refs = pg.links.map((_, i) => `${primeiroLink + i} 0 R`).join(" ");
  put("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R /Lang (pt-PT) /ViewerPreferences << /DisplayDocTitle true >> >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /CropBox [0 0 ${A4.w} ${A4.h}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R${pg.links.length ? ` /Annots [${refs}]` : ""} >>`);
  obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  obj(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  obj(6, `<< /Length ${Buffer.byteLength(conteudo, "latin1")} >>\nstream\n${conteudo}\nendstream`);
  const d = `D:${data.replace(/-/g, "")}000000Z`;
  obj(7, `<< /Title (${esc(bytes(limpar(titulo)))}) /Author (datalimite.pt) /Subject (${esc(bytes(limpar(assunto)))}) /Keywords (datalimite.pt, prazos, 2027, CC BY 4.0) /Creator (datalimite.pt build) /Producer (datalimite.pt) /CreationDate (${d}) /ModDate (${d}) >>`);
  pg.links.forEach((l, i) => obj(primeiroLink + i, `<< /Type /Annot /Subtype /Link /Rect [${l.rect.map(n).join(" ")}] /Border [0 0 0] /A << /S /URI /URI (${esc(l.url)}) >> >>`));
  const total = primeiroLink + pg.links.length;
  const xref = off;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) put(`${String(offs[i]).padStart(10, "0")} 00000 n \n`);
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(partes);
}

// ---------- peças comuns ----------
function cabecalho(pg, titulo, sub, altura = 56) {
  pg.rect(0, 0, A4.w, altura, C.tinta);
  pg.rect(0, altura, A4.w, 3, C.vermelho);
  pg.texto(M, 29, titulo, { fonte: "F2", size: 21, cor: C.branco });
  pg.texto(M, 44, sub, { size: 8.5, cor: "#C9CCD3" });
  pg.texto(R, 26, "datalimite.pt", { fonte: "F2", size: 13, cor: C.branco, alinhar: "r" });
  pg.texto(R, 40, "Prazos oficiais em Portugal · dados abertos CC BY 4.0", { size: 6.5, cor: "#C9CCD3", alinhar: "r" });
}
function rodape(pg, atualizado, base, fonte = `${base.replace(/^https?:\/\//, "")}/prazos.json`) {
  const top = A4.h - 46;
  pg.linha(M, top, R, top, C.linha);
  pg.texto(M, top + 12, `datalimite.pt · Datas verificadas a ${br(atualizado)} · Fonte: ${fonte}`, { fonte: "F2", size: 7, cor: C.tinta });
  const lic = "Licença CC BY 4.0: pode copiar, distribuir e adaptar este calendário, com indicação de «datalimite.pt». Download direto, sem formulário nem registo.";
  quebrar(lic, "F1", 6.5, R - M).forEach((l, i) => pg.texto(M, top + 22 + i * 8, l, { size: 6.5, cor: C.suave }));
  pg.ligacao(M, top + 4, R - M, 10, base + "/");
  pg.ligacao(M, top + 15, R - M, 9, "https://creativecommons.org/licenses/by/4.0/deed.pt");
}
const semUrl = (u) => u.replace(/^https?:\/\/(www\.)?/, "");

// ---------- (a) calendário forense ----------
export const PERIODO_FERIAS = /^ferias-judiciais-/;

export function selecionarForense(prazos) {
  const ferias = prazos
    .filter((p) => PERIODO_FERIAS.test(p.id) && p.data_inicio && p.data_fim && p.data_fim >= "2027-01-01" && p.data_inicio <= "2027-12-31")
    .sort((a, b) => a.data_inicio.localeCompare(b.data_inicio));
  const feriadosP = prazos.find((p) => p.id === "feriados-nacionais-2027");
  if (ferias.length < 4 || !feriadosP) throw new Error("Calendário forense: faltam férias judiciais ou feriados nacionais em prazos.json");
  const datas = datasDe(feriadosP).filter((d) => d.startsWith("2027"));
  const nomes = new Map(holidays(2027));
  for (const d of datas) if (!nomes.has(d)) throw new Error("Feriado sem nome em feriados.mjs: " + d);
  return { ferias, feriados: datas.map((d) => ({ data: d, nome: nomes.get(d) })), feriadosP };
}

const REGRAS = [
  ["O dia da notificação não conta.", " O primeiro dia do prazo é o seguinte (Código Civil, art. 279.º, al. b)."],
  ["O prazo é contínuo:", " sábados, domingos e feriados contam (CPC, art. 138.º, n.º 1)."],
  ["As férias judiciais suspendem o prazo:", " esses dias não contam e a contagem retoma no dia a seguir (CPC, art. 138.º, n.º 1; LOSJ, art. 28.º)."],
  ["Último dia em dia de tribunal encerrado:", " se cair em sábado, domingo, feriado ou férias judiciais (quando o prazo não foi suspenso), o termo passa para o primeiro dia útil seguinte (CPC, art. 138.º, n.º 2; Código Civil, art. 279.º, al. e)."],
];
const EXCECOES = "Não se suspendem nas férias: os prazos de seis meses ou mais e os atos de processos urgentes (a lei diz quais são).";
const AVISO = "Informação geral sobre o processo civil, sem valor de aconselhamento jurídico. Os processos penal, administrativo, tributário, laboral e de insolvência têm regras próprias, tal como os prazos de direito material (caducidade, prescrição). Confirme sempre na lei.";

function mesGrelha(pg, ano, mes, x0, top, larg, ch, { feriados, ferias }) {
  const cw = larg / 7;
  pg.texto(x0, top + 7, MESES[mes][0].toUpperCase() + MESES[mes].slice(1), { fonte: "F2", size: 8, cor: C.vermelho });
  "STQQSSD".split("").forEach((l, i) => pg.texto(x0 + cw * i + cw / 2, top + 16, l, { fonte: "F2", size: 5.5, cor: C.suave, alinhar: "c" }));
  const primeiro = `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
  const dias = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const off = (dow(primeiro) + 6) % 7; // segunda = 0
  for (let d = 1; d <= dias; d++) {
    const iso = primeiro.slice(0, 8) + String(d).padStart(2, "0");
    const idx = off + d - 1;
    const cx = x0 + cw * (idx % 7);
    const ct = top + 20 + Math.floor(idx / 7) * ch;
    const fer = feriados.has(iso);
    const fj = ferias.has(iso);
    if (fj) pg.rect(cx + 0.4, ct, cw - 0.8, ch - 0.7, C.ambar);
    if (fer) pg.rect(cx + 1.6, ct, cw - 3.2, ch - 0.7, C.vermelho);
    const fimSemana = dow(iso) === 0 || dow(iso) === 6;
    pg.texto(cx + cw / 2, ct + ch * 0.7, String(d), { fonte: fer ? "F2" : "F1", size: Math.min(7.6, ch * 0.62), cor: fer ? C.branco : fimSemana ? C.suave : C.tinta, alinhar: "c" });
  }
}

export function gerarForense({ prazos, base, atualizado }) {
  const { ferias, feriados, feriadosP } = selecionarForense(prazos);
  const pg = new Pagina();
  cabecalho(pg, "Calendário forense 2027", "Férias judiciais, feriados nacionais e regra de contagem de prazos");

  // férias judiciais
  let t = 80;
  pg.texto(M, t, "Férias judiciais", { fonte: "F2", size: 10, cor: C.vermelho });
  t += 6;
  const col = { nome: M, ini: 235, fim: 318, dias: 405, url: 432 };
  pg.rect(M, t, R - M, 12, C.cinza);
  [["Período", col.nome, "l"], ["Início", col.ini, "l"], ["Fim", col.fim, "l"], ["Dias", col.dias + 14, "r"], ["Página do prazo", col.url, "l"]].forEach(([s, x, a]) => pg.texto(x + (a === "l" ? 3 : 0), t + 8.4, s, { fonte: "F2", size: 6.8, alinhar: a }));
  t += 12;
  for (const p of ferias) {
    const nome = p.titulo.replace(/^Férias judiciais (de |da |do )?/i, "");
    const rotulo = "Férias judiciais · " + nome;
    pg.texto(col.nome + 3, t + 9, caber(rotulo, "F1", 7.6, col.ini - col.nome - 8), { size: 7.6 });
    pg.texto(col.ini + 3, t + 9, br(p.data_inicio), { fonte: "F2", size: 7.6 });
    pg.texto(col.ini + 3 + 47, t + 9, SEMANA[dow(p.data_inicio)], { size: 6, cor: C.suave });
    pg.texto(col.fim + 3, t + 9, br(p.data_fim), { fonte: "F2", size: 7.6 });
    pg.texto(col.fim + 3 + 47, t + 9, SEMANA[dow(p.data_fim)], { size: 6, cor: C.suave });
    pg.texto(col.dias + 14, t + 9, String(diasEntre(p.data_inicio, p.data_fim)), { size: 7.6, alinhar: "r" });
    const u = `${base}/${p.id}/`;
    pg.texto(col.url + 3, t + 9, caber(semUrl(u), "F1", 5.6, R - col.url - 4), { size: 5.6, cor: C.suave });
    pg.ligacao(M, t, R - M, 12.5, u);
    pg.linha(M, t + 12.5, R, t + 12.5, C.linha, 0.4);
    t += 12.5;
  }
  pg.texto(M, t + 9, "Lei n.º 62/2013 (LOSJ), art. 28.º: 22 de dezembro a 3 de janeiro, do domingo de Ramos à segunda-feira de Páscoa e 16 de julho a 31 de agosto.", { size: 6.3, cor: C.suave });
  t += 32;

  // feriados (esquerda) e regra de contagem (direita)
  const topo = t;
  const colE = { x: M, w: 236 };
  const colD = { x: M + 256, w: R - (M + 256) };
  pg.texto(colE.x, topo, "Feriados nacionais 2027", { fonte: "F2", size: 10, cor: C.vermelho });
  let y = topo + 6;
  for (const f of feriados) {
    const util = dow(f.data) % 6 !== 0;
    pg.rect(colE.x, y, colE.w, 11.6, util ? C.rosa : C.papel);
    pg.texto(colE.x + 3, y + 8.2, br(f.data), { fonte: "F2", size: 7.2 });
    pg.texto(colE.x + 52, y + 8.2, SEMANA[dow(f.data)], { size: 6.2, cor: C.suave });
    pg.texto(colE.x + 73, y + 8.2, caber(f.nome, "F1", 7.2, colE.w - 76), { size: 7.2 });
    y += 11.6;
  }
  pg.texto(colE.x, y + 9, "Fundo rosa: cai em dia útil. Fonte: Código do Trabalho, art. 234.º (Lei n.º 8/2016).", { size: 6, cor: C.suave });
  pg.ligacao(colE.x, y, colE.w, 11, `${base}/${feriadosP.id}/`);
  const fimE = y + 12;

  pg.texto(colD.x, topo, "Como se conta um prazo processual civil", { fonte: "F2", size: 10, cor: C.vermelho });
  y = topo + 14;
  REGRAS.forEach(([forte, resto], i) => {
    const linhas = quebrar(`${i + 1}. ${forte}${resto}`, "F1", 7.4, colD.w);
    const wForte = medir(`${i + 1}. ${forte}`, "F2", 7.4);
    linhas.forEach((l, k) => {
      if (k === 0) { pg.texto(colD.x, y, `${i + 1}. ${forte}`, { fonte: "F2", size: 7.4 }); pg.texto(colD.x + wForte + medir(" ", "F1", 7.4), y, l.slice(`${i + 1}. ${forte}`.length), { size: 7.4 }); }
      else pg.texto(colD.x, y, l, { size: 7.4 });
      y += 9.3;
    });
    y += 2.6;
  });
  y += 2;
  pg.linha(colD.x, y - 5, colD.x + colD.w, y - 5, C.linha);
  quebrar(EXCECOES, "F2", 7.2, colD.w).forEach((l) => { pg.texto(colD.x, y + 2, l, { fonte: "F2", size: 7.2, cor: C.ambarTxt }); y += 9.3; });
  y += 3;
  quebrar(AVISO, "F1", 6.3, colD.w).forEach((l) => { pg.texto(colD.x, y + 2, l, { size: 6.3, cor: C.suave }); y += 8; });
  const fimD = y;

  // calendário anual
  t = Math.max(fimE, fimD) + 12;
  pg.texto(M, t, "Calendário de 2027", { fonte: "F2", size: 10, cor: C.vermelho });
  // legenda
  const lx = R - 210;
  pg.rect(lx, t - 7, 9, 8, C.ambar); pg.texto(lx + 12, t, "férias judiciais", { size: 6.5 });
  pg.rect(lx + 70, t - 7, 9, 8, C.vermelho); pg.texto(lx + 82, t, "feriado nacional", { size: 6.5 });
  pg.texto(lx + 150, t, "fim de semana a cinza", { size: 6.5, cor: C.suave });
  t += 6;
  const feriadosSet = new Set(feriados.map((f) => f.data));
  const feriasSet = new Set();
  for (const p of ferias) for (let d = p.data_inicio; d <= p.data_fim; d = addDays(d, 1)) feriasSet.add(d);
  const gap = 14;
  const larg = (R - M - 2 * gap) / 3;
  const altura = Math.min(112, Math.floor((A4.h - 56 - t) / 4));
  const ch = (altura - 26) / 6;
  if (ch < 8.5) throw new Error("Calendário forense: sem espaço para os 12 meses");
  for (let m = 0; m < 12; m++) mesGrelha(pg, 2027, m, M + (m % 3) * (larg + gap), t + Math.floor(m / 3) * altura, larg, ch, { feriados: feriadosSet, ferias: feriasSet });
  const fim = t + 4 * altura;
  if (fim > A4.h - 50) throw new Error(`Calendário forense: conteúdo passa a página (${Math.round(fim)} > ${Math.round(A4.h - 50)})`);
  rodape(pg, atualizado, base);
  return {
    pdf: montarPdf(pg, { titulo: "Calendário forense 2027 — datalimite.pt", assunto: "Férias judiciais, feriados nacionais e regra de contagem de prazos processuais em 2027", data: atualizado }),
    textos: pg.textos,
    ids: [...ferias.map((p) => p.id), feriadosP.id],
    fim,
  };
}

// ---------- (b) calendário fiscal ----------
export const FISCAL = { nomeX: M, nomeW: 222, x0: 254, colW: (R - 254) / 12, urlDy: 7 };
const GRUPOS = [
  { chave: "at", titulo: "Impostos e declarações · Autoridade Tributária", casa: (e) => /^Autoridade Tributária/.test(e) },
  { chave: "ss", titulo: "Segurança Social e trabalho", casa: (e) => /Segurança Social|ACT\b|GEP|Fundo de Compensação do Trabalho/.test(e) },
  { chave: "reg", titulo: "Registos e sociedades", casa: (e) => /Beneficiário Efetivo|Sociedades Comerciais/.test(e) },
];
const SECTORES_FISCAL = ["empresas", "independentes"];

/** Os prazos do calendário fiscal: empresas/independentes, com data em 2027 e numa das entidades acima. */
export function selecionarFiscal(prazos) {
  const grupos = GRUPOS.map((g) => ({ ...g, itens: [] }));
  for (const p of prazos) {
    if (p.estado || !(p.sectores || []).some((s) => SECTORES_FISCAL.includes(s))) continue;
    const dias = datasDe(p).filter((d) => d.startsWith("2027"));
    if (!dias.length) continue;
    const g = grupos.find((x) => x.casa(p.entidade || ""));
    if (g) g.itens.push({ p, dias });
  }
  for (const g of grupos) g.itens.sort((a, b) => b.dias.length - a.dias.length || a.dias[0].localeCompare(b.dias[0]) || a.p.id.localeCompare(b.p.id));
  return grupos.filter((g) => g.itens.length);
}

export function gerarFiscal({ prazos, base, atualizado }) {
  const grupos = selecionarFiscal(prazos);
  const pg = new Pagina();
  cabecalho(pg, "Calendário fiscal 2027", "Empresas e independentes · todas as datas do ano e a ligação de cada prazo");
  const { nomeX, nomeW, x0, colW, urlDy } = FISCAL;
  let t = 68;
  pg.rect(M, t, R - M, 13, C.cinza);
  pg.texto(nomeX + 3, t + 9, "Obrigação e página do prazo", { fonte: "F2", size: 7 });
  MESES_CURTOS.forEach((m, i) => pg.texto(x0 + colW * i + colW / 2, t + 9, m, { fonte: "F2", size: 6.6, alinhar: "c" }));
  t += 13;
  const nItens = grupos.reduce((a, g) => a + g.itens.length, 0);
  const rodapeTop = A4.h - 46;
  const reservaNotas = 40;
  const disponivel = rodapeTop - reservaNotas - t - grupos.length * 11.5;
  const alturaLinha = Math.min(16.6, disponivel / nItens);
  const k = alturaLinha / 14.4;
  if (alturaLinha < 12) throw new Error(`Calendário fiscal: ${nItens} linhas não cabem numa página A4 (altura por linha ${alturaLinha.toFixed(1)}pt)`);
  const topoTabela = t;
  for (const g of grupos) {
    pg.rect(M, t, R - M, 11.5, C.tinta);
    pg.texto(nomeX + 3, t + 8, g.titulo, { fonte: "F2", size: 7, cor: C.branco });
    t += 11.5;
    for (const { p, dias } of g.itens) {
      const url = `${base}/${p.id}/`;
      const base0 = t + alturaLinha * 0.47;
      pg.texto(nomeX + 3, base0, caber(p.titulo, "F2", 6.5 * Math.min(k, 1.08), nomeW - 6), { fonte: "F2", size: 6.5 * Math.min(k, 1.08) });
      pg.texto(nomeX + 3, base0 + urlDy, caber(semUrl(url), "F1", 5.2 * Math.min(k, 1.1), nomeW - 6), { size: 5.2 * Math.min(k, 1.1), cor: C.suave });
      pg.ligacao(nomeX, t, x0 - nomeX, alturaLinha, url);
      const porMes = new Map();
      for (const d of dias) { const m = +d.slice(5, 7) - 1; (porMes.get(m) || porMes.set(m, []).get(m)).push(+d.slice(8, 10)); }
      for (const [m, lista] of porMes) {
        pg.rect(x0 + colW * m + 0.6, t + 0.6, colW - 1.2, alturaLinha - 1.2, C.rosa);
        pg.texto(x0 + colW * m + colW / 2, base0 + 0.4, lista.join("·"), { fonte: "F2", size: 6.8 * Math.min(k, 1.1), cor: C.vermelho, alinhar: "c" });
      }
      pg.linha(M, t + alturaLinha, R, t + alturaLinha, C.linha, 0.35);
      t += alturaLinha;
    }
  }
  for (let i = 0; i <= 12; i++) pg.linha(x0 + colW * i, topoTabela, x0 + colW * i, t, C.linha, 0.35);
  t += 8;
  const notas = [
    "Cada célula mostra o dia do mês em que termina o prazo; quando há mais de uma data no mesmo mês, aparecem separadas por «·». Células em branco: sem prazo nesse mês.",
    "Cada linha liga (no PDF, clicando) à página do prazo no datalimite.pt, com a fonte oficial e a citação do texto que fixa a data. Confirme sempre na fonte oficial antes de agir.",
  ];
  for (const nota of notas) for (const l of quebrar(nota, "F1", 6.4, R - M)) { pg.texto(M, t, l, { size: 6.4, cor: C.suave }); t += 7.8; }
  if (t > rodapeTop) throw new Error(`Calendário fiscal: conteúdo passa a página (${Math.round(t)} > ${Math.round(rodapeTop)})`);
  rodape(pg, atualizado, base);
  return {
    pdf: montarPdf(pg, { titulo: "Calendário fiscal 2027, empresas e independentes — datalimite.pt", assunto: "Datas-limite fiscais e de Segurança Social de 2027 para empresas e independentes, numa página", data: atualizado }),
    textos: pg.textos,
    ids: grupos.flatMap((g) => g.itens.map((i) => i.p.id)),
    fim: t,
  };
}

/** Os dois PDF. `prazos` é a lista de prazos.json; `atualizado` é o campo «atualizado» do mesmo ficheiro. */
export function gerarCalendarios({ prazos, base, atualizado }) {
  if (!ISO.test(atualizado)) throw new Error("Data de verificação inválida: " + atualizado);
  const opts = { prazos, base: base.replace(/\/$/, ""), atualizado };
  return { forense: gerarForense(opts), fiscal: gerarFiscal(opts) };
}

// ---------- calendário escolar 2026/27 (a partir de calendario-escolar.json) ----------
const GRUPOS_TABELA = new Set(["periodos", "interrupcoes"]);
const fimDe = (l) => l.data_fim || l.data_inicio;
/** Linhas do 1.º quadro (períodos e interrupções do continente), por data. */
export function selecionarEscolar(dados) {
  const ordem = dados.linhas.filter((l) => GRUPOS_TABELA.has(l.grupo)).sort((a, b) => a.data_inicio.localeCompare(b.data_inicio) || fimDe(a).localeCompare(fimDe(b)));
  const exames = dados.linhas.filter((l) => l.grupo === "exames");
  const por = (id) => { const l = exames.find((x) => x.id === id); if (!l) throw new Error("Calendário escolar: falta a linha " + id); return l; };
  const dias1 = exames.filter((l) => l.id.startsWith("en-1f-") && l.id !== "en-1f-pautas");
  return {
    ordem,
    exames: [
      { rotulo: "Provas ModA (4.º e 6.º anos)", datas: [por("ex-moda").data_inicio, por("ex-moda").data_fim], liga: "a" },
      { rotulo: "Provas finais do 9.º ano, 1.ª fase", datas: [por("ex-pf9-1f-port").data_inicio, por("ex-pf9-1f-mat").data_inicio], liga: "e", nota: "Português, Matemática" },
      { rotulo: "Exames nacionais do secundário, 1.ª fase", datas: [dias1.map((l) => l.data_inicio).sort()[0], dias1.map((l) => l.data_inicio).sort().pop()], liga: "a" },
      { rotulo: "Provas finais do 9.º ano, 2.ª fase", datas: [por("ex-pf9-2f-port").data_inicio, por("ex-pf9-2f-mat").data_inicio], liga: "e", nota: "Português, Matemática" },
      { rotulo: "Exames nacionais do secundário, 2.ª fase", datas: [por("en-2f").data_inicio, por("en-2f").data_fim], liga: "a" },
      { rotulo: "Pautas: exames 1.ª fase · 9.º ano 1.ª fase", datas: [por("en-1f-pautas").data_inicio, por("ex-pf9-pautas-1f").data_inicio], liga: "e" },
      { rotulo: "Pautas dos exames nacionais, 2.ª fase", datas: [por("en-2f-pautas").data_inicio], liga: "" },
    ],
  };
}

export function gerarEscolar({ dados, base, atualizado }) {
  const { ordem, exames } = selecionarEscolar(dados);
  const pg = new Pagina();
  cabecalho(pg, "Calendário escolar 2026/27", "Períodos, interrupções e exames · escolas públicas do continente");

  let t = 80;
  pg.texto(M, t, "Períodos letivos e interrupções", { fonte: "F2", size: 10, cor: C.vermelho });
  t += 6;
  const col = { quando: M, quem: 232 };
  pg.rect(M, t, R - M, 12, C.cinza);
  pg.texto(col.quando + 3, t + 8.4, "Data", { fonte: "F2", size: 6.8 });
  pg.texto(col.quem + 3, t + 8.4, "O quê", { fonte: "F2", size: 6.8 });
  t += 12;
  for (const l of ordem) {
    const a = l.data_inicio, b = l.data_fim;
    const quando = b ? `${br(a)} ${SEMANA[dow(a)]} a ${br(b)} ${SEMANA[dow(b)]}` : `${br(a)} ${SEMANA[dow(a)]}`;
    const interr = l.grupo === "interrupcoes";
    if (interr) pg.rect(M, t, R - M, 12.5, C.ambar);
    pg.texto(col.quando + 3, t + 9, quando, { fonte: "F2", size: 7.2 });
    const rot = l.janela ? `${l.rotulo} (a escola fixa o dia)` : l.rotulo;
    pg.texto(col.quem + 3, t + 9, caber(rot, "F1", 7.4, R - col.quem - 6), { size: 7.4 });
    pg.linha(M, t + 12.5, R, t + 12.5, C.linha, 0.4);
    t += 12.5;
  }
  pg.texto(M, t + 9, "Despacho n.º 8368/2024 (Anexos I e II), alterado pelo Despacho n.º 10430/2026. As interrupções chamam-se 1.ª, 2.ª e 3.ª no despacho; Natal, Carnaval e Páscoa são os nomes comuns.", { size: 5.9, cor: C.suave });
  t += 24;

  pg.texto(M, t, "Provas e exames (Despacho n.º 15113-A/2026)", { fonte: "F2", size: 10, cor: C.vermelho });
  t += 6;
  for (const e of exames) {
    const [x, y] = e.datas;
    const txt = e.datas.length === 1 ? br(x) : e.liga === "a" ? `${br(x)} a ${br(y)}` : `${br(x)} e ${br(y)}`;
    pg.texto(M + 3, t + 9, e.rotulo + (e.nota ? ` (${e.nota})` : ""), { size: 7.4 });
    pg.texto(col.quem + 3, t + 9, txt, { fonte: "F2", size: 7.4 });
    pg.linha(M, t + 12, R, t + 12, C.linha, 0.4);
    t += 12;
  }
  t += 10;
  const aviso = "Calendário próprio: Açores (Portaria n.º 937/2025), Madeira (Despacho n.º 198/2026) e escolas particulares e cooperativas; o ensino especial particular tem datas nos Anexos III e IV do despacho (ver no site). Cada escola pode usar até dois dias da 3.ª interrupção noutras datas (n.º 2.3). Confirme sempre com o agrupamento.";
  quebrar(aviso, "F1", 6.3, R - M).forEach((l) => { pg.texto(M, t, l, { size: 6.3, cor: C.suave }); t += 8; });
  t += 8;

  // grelha: setembro de 2026 a agosto de 2027
  pg.texto(M, t, "Calendário de setembro de 2026 a agosto de 2027", { fonte: "F2", size: 10, cor: C.vermelho });
  const lx = R - 215;
  pg.rect(lx, t - 7, 9, 8, C.ambar); pg.texto(lx + 12, t, "interrupção letiva", { size: 6.5 });
  pg.rect(lx + 78, t - 7, 9, 8, C.vermelho); pg.texto(lx + 90, t, "início ou fim de período", { size: 6.5 });
  t += 6;
  const interrup = new Set();
  for (const l of ordem.filter((x) => x.grupo === "interrupcoes")) for (let d = l.data_inicio; d <= l.data_fim; d = addDays(d, 1)) interrup.add(d);
  const marcos = new Set(ordem.filter((l) => l.grupo === "periodos" && !l.janela && !l.data_fim).map((l) => l.data_inicio));
  const gap = 14;
  const larg = (R - M - 2 * gap) / 3;
  const altura = Math.floor((A4.h - 52 - t) / 4);
  const ch = (altura - 26) / 6;
  if (ch < 8.5) throw new Error("Calendário escolar: sem espaço para os 12 meses");
  for (let i = 0; i < 12; i++) {
    const mes = (8 + i) % 12, ano = i < 4 ? 2026 : 2027;
    mesGrelha(pg, ano, mes, M + (i % 3) * (larg + gap), t + Math.floor(i / 3) * altura, larg, ch, { feriados: marcos, ferias: interrup });
  }
  const fim = t + 4 * altura;
  if (fim > A4.h - 50) throw new Error(`Calendário escolar: conteúdo passa a página (${Math.round(fim)} > ${Math.round(A4.h - 50)})`);
  rodape(pg, atualizado, base, "Diário da República, despachos 8368/2024, 10430/2026 e 15113-A/2026");
  return {
    pdf: montarPdf(pg, { titulo: "Calendário escolar 2026/27 — datalimite.pt", assunto: "Períodos letivos, interrupções e exames de 2026/27 nas escolas públicas do continente", data: atualizado }),
    textos: pg.textos,
    fim,
  };
}
