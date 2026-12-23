// Verificação de rastreio dos cartões «Prazos desta semana» (independente do gerador: não importa cartoes.mjs).
// Para cada PNG: lê as dimensões (IHDR), faz OCR ao próprio PNG (macOS Vision, scripts/ocr-png.swift) e
// confirma que cada data e cada rótulo visíveis têm uma linha no prazos.json (ocorrência, título/descrição,
// fonte, ligação) com citação oficial; e que cada linha do .json do cartão aparece no PNG. Órfãos = falhas.
// Uso: node scripts/rastrear-cartoes.mjs --pasta cartoes/2027-03 --prazos <live.json> [--prazos-build dist/prazos.json]
//        [--ocr /caminho/ocr] [--fontes] [--saida rastreio.json]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > -1 ? process.argv[i + 1] : d; };
const pasta = path.resolve(arg("pasta", "cartoes/2027-03"));
const prazosPaths = [arg("prazos", "dist/prazos.json"), arg("prazos-build", null)].filter(Boolean).map((p) => path.resolve(p));
const ocrBin = arg("ocr", null);
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const norm = (s) => String(s).normalize("NFKC").toLowerCase().replace(/[”“"«»'’]/g, "").replace(/\s+/g, " ").trim();
// O OCR troca por vezes acentos («dedutiveis»); a igualdade exata dos rótulos com o prazos.json já está verificada acima, por isso aqui compara-se sem acentos.
// O OCR lê o ordinal «º» (4.º) como o sinal de grau «°»; NFKC já reduz «º» a «o», por isso «°» passa a «o» também (abril de 2027, job 1710).
const compacto = (s) => norm(s).replace(/°/g, "o").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "");
const rotuloData = (iso) => { const d = new Date(iso + "T12:00:00Z"); const t = `${DIAS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`; return t[0].toUpperCase() + t.slice(1); };

const fontes = prazosPaths.map((p) => ({ nome: p, mapa: new Map(JSON.parse(fs.readFileSync(p, "utf8")).prazos.map((x) => [x.id, x])) }));
const falhas = [];
const falha = (png, msg) => falhas.push({ png, msg });
const relatorio = { pasta, prazos: prazosPaths, pngs: [], fontes_http: [] };
const urlsFonte = new Map();

const pngs = fs.readdirSync(pasta).filter((f) => f.endsWith(".png")).sort();
if (!pngs.length) falha("-", "nenhum PNG na pasta");
for (const f of pngs) {
  const base = f.replace(/\.png$/, "");
  const quad = base.endsWith("-quadrado");
  const buf = fs.readFileSync(path.join(pasta, f));
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const reg = { png: f, dim: `${w}x${h}`, itens: [], ocr: null };
  if (w !== 1080 || h !== (quad ? 1080 : 1350)) falha(f, `dimensões ${w}x${h}`);
  const jp = path.join(pasta, base + ".json");
  if (!fs.existsSync(jp)) { falha(f, "sem .json do cartão"); relatorio.pngs.push(reg); continue; }
  const j = JSON.parse(fs.readFileSync(jp, "utf8"));
  let ocr = null;
  if (ocrBin) {
    const r = spawnSync(ocrBin, [path.join(pasta, f)], { encoding: "utf8" });
    if (r.status !== 0) falha(f, "OCR falhou"); else ocr = r.stdout;
  }
  reg.ocr = ocr ? "sim" : "não corrido";
  const ocrC = ocr ? compacto(ocr) : null;
  for (const it of j.itens) {
    const r = { id: it.id, data: it.data, ok: true, notas: [] };
    const bad = (m) => { r.ok = false; r.notas.push(m); falha(f, `${it.id} ${it.data}: ${m}`); };
    for (const fo of fontes) {
      const p = fo.mapa.get(it.id);
      const tag = path.basename(fo.nome);
      if (!p) { bad(`sem linha no ${tag}`); continue; }
      if (!(p.ocorrencias || []).includes(it.data)) bad(`data fora das ocorrências (${tag})`);
      const d = (p.datas || []).find((x) => x && typeof x === "object" && x.data === it.data && x.descricao && x.ambito);
      const esperado = d ? `${d.descricao} · ${d.ambito}` : p.titulo;
      if (it.titulo !== esperado) bad(`rótulo «${it.titulo}» ≠ «${esperado}» (${tag})`);
      if (it.fonte !== p.entidade) bad(`entidade «${it.fonte}» ≠ «${p.entidade}» (${tag})`);
      if (it.url !== p.url) bad(`ligação ${it.url} ≠ ${p.url} (${tag})`);
      if (it.verificado !== p.verificado) bad(`verificado ${it.verificado} ≠ ${p.verificado} (${tag})`);
      if (!p.verificado) bad("sem data de verificação");
      if (!/^https:\/\//.test(p.fonte_url || "")) bad("sem URL de fonte oficial");
      if (!p.citacao || !p.fonte_nome) bad("sem citação/nome da fonte");
      if (fo === fontes[0]) { r.fonte_nome = p.fonte_nome; r.fonte_url = p.fonte_url; r.citacao = p.citacao; r.lido = p.verificado; urlsFonte.set(p.fonte_url, p.citacao); }
      const fim = fo.mapa.get(it.id);
      if (fim && j.intervalo && !(it.data >= j.semana && it.data <= new Date(new Date(j.semana + "T12:00:00Z").getTime() + 6 * 86400000).toISOString().slice(0, 10))) bad("data fora da semana do cartão");
    }
    if (ocrC) {
      if (!ocrC.includes(compacto(rotuloData(it.data)))) bad(`data «${rotuloData(it.data)}» não visível no PNG`);
      if (!ocrC.includes(compacto(it.titulo))) bad(`rótulo «${it.titulo}» não visível no PNG`);
    }
    reg.itens.push(r);
  }
  if (ocr) {
    // Órfãos no sentido inverso: cada data visível no PNG («Quarta-feira, 31 de março») tem de ser uma data de item do .json.
    const visiveis = [...ocr.matchAll(/(Segunda-feira|Terça-feira|Quarta-feira|Quinta-feira|Sexta-feira|Sábado|Domingo), (\d{1,2}) de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)/g)].map((m) => `${m[1]}, ${m[2]} de ${m[3]}`);
    const esperadas = j.itens.map((i) => rotuloData(i.data));
    if (visiveis.length !== esperadas.length) falha(f, `${visiveis.length} datas no PNG ≠ ${esperadas.length} itens no json`);
    for (const v of visiveis) if (!esperadas.includes(v)) falha(f, `data «${v}» visível no PNG sem item no json`);
    const extra = ocr.match(/\+ (\d+) prazos?/);
    if (j.extra > 0 && (!extra || Number(extra[1]) !== j.extra)) falha(f, `«+ N prazos» do PNG (${extra ? extra[1] : "ausente"}) ≠ extra do json (${j.extra})`);
    if (!j.extra && extra) falha(f, "PNG mostra «+ N prazos» mas o json não tem extra");
    reg.datas_png = visiveis;
  }
  relatorio.pngs.push(reg);
}

if (process.argv.includes("--fontes")) {
  for (const [url, citacao] of urlsFonte) {
    const r = spawnSync("curl", ["-sS", "-L", "-m", "40", "-A", "Mozilla/5.0 (verificacao de fontes datalimite)", "-o", "/tmp/rastreio-fonte.bin", "-w", "%{http_code}", url], { encoding: "utf8" });
    const codigo = r.stdout.trim();
    let literal = "n/d";
    if (codigo === "200") {
      const bin = fs.readFileSync("/tmp/rastreio-fonte.bin");
      let texto = bin.toString("utf8");
      if (bin.subarray(0, 4).toString() === "%PDF") { const pt = spawnSync("pdftotext", ["-layout", "/tmp/rastreio-fonte.bin", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }); if (pt.status === 0) texto = pt.stdout; }
      const t = compacto(texto);
      literal = t.includes(compacto(citacao)) ? "citação literal encontrada" : "citação literal não encontrada no HTML/PDF descarregado";
    }
    relatorio.fontes_http.push({ url, http: codigo, literal, lido: new Date().toISOString().slice(0, 10) });
  }
}
relatorio.orfaos = falhas.length;
relatorio.falhas = falhas;
const saida = arg("saida", null);
if (saida) fs.writeFileSync(saida, JSON.stringify(relatorio, null, 1));
console.log(JSON.stringify({ pngs: relatorio.pngs.length, itens: relatorio.pngs.reduce((a, p) => a + p.itens.length, 0), orfaos: relatorio.orfaos, falhas }, null, 1));
process.exit(falhas.length ? 1 : 0);
