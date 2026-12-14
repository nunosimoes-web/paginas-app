// Atualiza lib/descartaveis.js a partir de listas públicas mantidas de domínios de email descartáveis:
//  - disposable-email-domains/disposable-email-domains (CC0): disposable_email_blocklist.conf
//  - 7c/fakefilter (MIT): txt/data.txt
// mais scripts/descartaveis-extra.txt (domínios vistos por nós). Uso: node scripts/atualizar-descartaveis.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FONTES = [
  "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf",
  "https://raw.githubusercontent.com/7c/fakefilter/main/txt/data.txt",
];
const clean = (txt) => txt.split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim().toLowerCase()).filter((l) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(l));
const set = new Set();
for (const u of FONTES) {
  const r = await fetch(u);
  if (!r.ok) throw new Error(`${u}: ${r.status}`);
  const lst = clean(await r.text());
  if (lst.length < 1000) throw new Error(`${u}: lista curta demais (${lst.length})`);
  lst.forEach((d) => set.add(d));
}
clean(fs.readFileSync(path.join(ROOT, "scripts/descartaveis-extra.txt"), "utf8")).forEach((d) => set.add(d));
// Nunca bloquear fornecedores comuns, mesmo que apareçam numa lista por engano.
for (const d of ["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "sapo.pt", "icloud.com", "me.com", "yahoo.com", "proton.me", "protonmail.com", "gmx.com", "gmx.net", "mail.pt", "clix.pt", "netcabo.pt", "iol.pt", "aeiou.pt"]) set.delete(d);
const list = [...set].sort();
const out = `// GERADO por scripts/atualizar-descartaveis.mjs a ${new Date().toISOString().slice(0, 10)} — não editar à mão.
// ${list.length} domínios de email descartáveis (listas públicas: disposable-email-domains, fakefilter; mais extras próprios).
const LISTA = ${JSON.stringify(list.join("\n"))};
export const DESCARTAVEIS = new Set(LISTA.split("\\n"));
// true se o domínio do email (ou um domínio-pai dele) é descartável.
export function isDisposable(email) {
  const dom = String(email || "").toLowerCase().trim().split("@").pop() || "";
  const parts = dom.split(".");
  for (let i = 0; i < parts.length - 1; i++) if (DESCARTAVEIS.has(parts.slice(i).join("."))) return true;
  return false;
}
`;
fs.writeFileSync(path.join(ROOT, "lib/descartaveis.js"), out);
console.log(`lib/descartaveis.js: ${list.length} domínios`);
