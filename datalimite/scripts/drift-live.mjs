#!/usr/bin/env node
// datalimite.pt: deriva live vs main (G2). Só pedidos GET ao live; não publica nada.
//
// Uso (antes de qualquer deploy a partir do main):
//   BUILD_DATE=$(date +%F) DIST_DIR=/tmp/dl-hoje node datalimite/build.mjs
//   BUILD_DATE=<dia do último build do live> DIST_DIR=/tmp/dl-antes node datalimite/build.mjs
//   node datalimite/scripts/drift-live.mjs --dist /tmp/dl-hoje --dist /tmp/dl-antes --out /tmp/dl-live [--base https://www.datalimite.pt] [--strict]
// O primeiro --dist é a referência (o que um deploy publicaria hoje); os seguintes são builds do MESMO main com outras datas.
//
// Classes por ficheiro (comparação byte a byte, sem normalizar nada):
//   identico   igual ao build de referência
//   build      igual a um build do mesmo main noutra data: só diferem datas e contadores de construção
//   feed-link  igual a um dos builds sem as 2 ligações <link rel="alternate"> RSS/JSON Feed
//   diferente  qualquer outra diferença: o main está à frente do live, ou o live tem edições que o main não tem (rever)
//   so-live    o live serve o ficheiro e o main não o gera: um deploy completo apagava-o (parar)
// Código de saída: 1 se houver «so-live»; com --strict também se houver «diferente».
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const FEED = /<link rel="alternate" type="application\/(?:rss\+xml|feed\+json)" href="\/feed\.(?:xml|json)" title="[^"]*">\n?/g;

/** Classifica um ficheiro do live. `refs` = conteúdos do mesmo ficheiro nos builds do main (o primeiro é a referência; null se não existir). */
export function classificar(live, refs) {
  const presentes = refs.filter((r) => r !== null && r !== undefined);
  if (!presentes.length) return "so-live";
  if (refs[0] && Buffer.compare(live, refs[0]) === 0) return "identico";
  if (presentes.some((r) => Buffer.compare(live, r) === 0)) return "build";
  const l = live.toString("latin1");
  if (presentes.some((r) => { const t = r.toString("latin1"); return t.replace(FEED, "") !== t && t.replace(FEED, "") === l; })) return "feed-link";
  return "diferente";
}

/** Ficheiro do disco que o Cloudflare Pages serve para um caminho de URL. */
export function ficheiroDoUrl(url) {
  const p = decodeURIComponent(url.split("?")[0]);
  return p.endsWith("/") ? p.slice(1) + "index.html" : p.slice(1);
}

function listar(dir, base = dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listar(p, base, acc);
    else acc.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return acc.sort();
}

async function obter(base, p) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(base + p, { redirect: "manual", signal: AbortSignal.timeout(25000), headers: { "user-agent": "drift-live/1.0 (leitura)", "accept-encoding": "identity" } });
      return { status: r.status, type: (r.headers.get("content-type") || "").split(";")[0], buf: Buffer.from(await r.arrayBuffer()), loc: r.headers.get("location") || "" };
    } catch (e) {
      if (i === 2) return { status: 0, type: "", buf: Buffer.alloc(0), loc: "", err: String(e.message || e) };
    }
  }
}

export async function rastejar(base, dist, out) {
  const host = new URL(base).host;
  const vistos = new Map();
  const fila = [];
  const juntar = (p) => { if (p && !vistos.has(p) && !fila.includes(p)) fila.push(p); };
  const norm = (href, de) => {
    try {
      const u = new URL(href, base + de);
      if (u.host !== host && "www." + u.host !== host) return null;
      return /^https?:$/.test(u.protocol) ? u.pathname : null;
    } catch { return null; }
  };
  const ligacoes = (t, de) => {
    const r = new Set();
    for (const m of t.matchAll(/(?:href|src|data-src|poster)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/gi)) { const p = norm(m[1] || m[2], de); if (p) r.add(p); }
    for (const m of t.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)) { const p = norm(m[1], de); if (p) r.add(p); }
    return r;
  };
  async function trabalhador() {
    while (fila.length) {
      const p = fila.shift();
      if (vistos.has(p)) continue;
      vistos.set(p, 0);
      const r = await obter(base, p);
      vistos.set(p, r.status);
      if (r.status === 200) {
        let rel = ficheiroDoUrl(p);
        if (!p.endsWith("/") && !path.extname(rel) && /html/.test(r.type)) rel += ".html";
        const destino = path.join(out, rel);
        if (destino.startsWith(out + path.sep)) { fs.mkdirSync(path.dirname(destino), { recursive: true }); fs.writeFileSync(destino, r.buf); }
        if (/html|css|xml|text\/plain|javascript/.test(r.type)) for (const q of ligacoes(r.buf.toString("utf8"), p)) juntar(q);
      } else if (r.status >= 300 && r.status < 400 && r.loc) juntar(norm(r.loc, p));
    }
  }
  fs.mkdirSync(out, { recursive: true });
  ["/", "/robots.txt", "/sitemap.xml", "/llms.txt", "/prazos.json", "/calendario.ics"].forEach(juntar);
  await Promise.all(Array.from({ length: 8 }, trabalhador));
  // sondar cada URL que o main gera (apanha ficheiros do main que o live não serve e ficheiros sem ligação)
  for (const f of listar(dist)) {
    if (f === "_headers" || f === "_redirects") continue;
    juntar(f === "index.html" ? "/" : f.endsWith("/index.html") ? "/" + f.slice(0, -"index.html".length) : "/" + f);
  }
  await Promise.all(Array.from({ length: 8 }, trabalhador));
  return vistos;
}

export function comparar(liveDir, distDirs) {
  const live = listar(liveDir), main = new Set(listar(distDirs[0]));
  const linhas = [];
  for (const f of live) {
    const refs = distDirs.map((d) => (fs.existsSync(path.join(d, f)) ? fs.readFileSync(path.join(d, f)) : null));
    linhas.push({ ficheiro: f, classe: classificar(fs.readFileSync(path.join(liveDir, f)), refs) });
  }
  const soMain = [...main].filter((f) => !live.includes(f) && f !== "_headers" && f !== "_redirects");
  return { linhas, soMain };
}

async function principal() {
  const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
  const dists = process.argv.flatMap((a, i) => (a === "--dist" ? [path.resolve(process.argv[i + 1] || "")] : []));
  const dist = dists[0];
  const out = path.resolve(arg("out", ""));
  const base = arg("base", "https://www.datalimite.pt").replace(/\/$/, "");
  if (!dists.length || !arg("out")) { console.error("uso: drift-live.mjs --dist <dist do main> [--dist <outro build do main>] --out <pasta vazia para o live> [--base URL] [--strict]"); process.exit(2); }
  if (fs.existsSync(out) && fs.readdirSync(out).length) { console.error("--out tem de ser uma pasta nova ou vazia: " + out); process.exit(2); }
  await rastejar(base, dist, out);
  const { linhas, soMain } = comparar(out, dists);
  const n = {};
  for (const l of linhas) n[l.classe] = (n[l.classe] || 0) + 1;
  const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 12);
  console.log(JSON.stringify({ base, ficheiros_live: linhas.length, ...n, so_main: soMain.length }));
  for (const l of linhas) if (l.classe === "so-live" || l.classe === "diferente") console.log(l.classe.padEnd(9), l.ficheiro, sha(path.join(out, l.ficheiro)));
  for (const f of soMain) console.log("so-main  ", f);
  const falha = (n["so-live"] || 0) > 0 || (process.argv.includes("--strict") && (n.diferente || 0) > 0);
  process.exit(falha ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) principal();
