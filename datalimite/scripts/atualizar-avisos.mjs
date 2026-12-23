// Atualiza datalimite/avisos/avisos.json a partir da API pública de avisos do Portugal 2030.
// Uso: node scripts/atualizar-avisos.mjs   (≈110 pedidos, 1 por segundo; só em atualização, nunca por visitante)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { obterAvisos } from "../avisos.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hoje = process.env.BUILD_DATE || new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon" }).format(new Date());
const dados = await obterAvisos({ hoje, log: (m) => console.log(m) });
if (dados.total < 1) throw new Error("Nenhum aviso aberto: não escrevo ficheiro vazio");
const destino = path.join(ROOT, "avisos", "avisos.json");
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(dados, null, 1) + "\n");
console.log(`OK: ${dados.total} avisos abertos a ${hoje} → ${path.relative(process.cwd(), destino)}`);
