/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
// Job 1749: o ficheiro commitado tem de ser o que está no ar.
// (A) sha256 de cada ficheiro-fonte == o registado no *.LIVE.json (falha se alguém edita a fonte sem registar/deployar).
// (B) o build local (wrangler --dry-run, sem deploy) == sha256 do live registado (ignora espaços finais); salta se não houver wrangler.
// (C) opcional: com CF_API_TOKEN (ou CF_API_TOKEN_FILE) lê o live e compara com o registo (falha se alguém fez deploy sem commit). O token nunca é impresso.
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LIVES = ["datalimite/mailer/LIVE.json", "ops/traffic-hub/LIVE.json"];
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const trimmed = (buf) => Buffer.from(Buffer.from(buf).toString("utf8").replace(/\s+$/, ""));
const hasWrangler = () => {
  const local = join(REPO, "node_modules/.bin/wrangler");
  if (existsSync(local)) return local;
  return spawnSync("wrangler", ["--version"], { stdio: "ignore" }).status === 0 ? "wrangler" : null;
};
const WRANGLER = hasWrangler();
const TOKEN = process.env.CF_API_TOKEN || (process.env.CF_API_TOKEN_FILE ? readFileSync(process.env.CF_API_TOKEN_FILE, "utf8").trim() : "");
const VITEST = true;

for (const lj of LIVES) {
  const live = JSON.parse(readFileSync(join(REPO, lj), "utf8"));
  describe(`live-sha ${live.worker}`, () => {
    const t = (name, fn, skip) => (VITEST ? (skip ? it.skip : it)(name, fn, 60000) : it(name, { skip: !!skip }, fn));
    const eq = (a, b, msg) => (VITEST ? expect(a, msg).toBe(b) : assert.equal(a, b, msg));

    t("fonte commitada == registo do live (sha256 por ficheiro)", () => {
      for (const [p, h] of Object.entries(live.source_files)) {
        eq(sha(readFileSync(join(REPO, p))), h, `${p} mudou sem atualizar ${lj} (deploy + registo no mesmo commit)`);
      }
    });

    t(
      "build local (dry-run, sem deploy) == live registado",
      () => {
        const b = live.build;
        const tmp = mkdtempSync(join(tmpdir(), "live-sha-"));
        const made = [];
        try {
          let cwd = b.cwd ? join(REPO, b.cwd) : tmp;
          if (b.copy_src) {
            copyFileSync(join(REPO, b.copy_src), join(tmp, b.copy_as));
            cwd = tmp;
          }
          for (const d of b.ensure_dirs || []) {
            const p = join(cwd, d);
            if (!existsSync(p)) {
              mkdirSync(p, { recursive: true });
              made.push(p);
            }
          }
          const out = join(tmp, "out");
          const r = spawnSync(WRANGLER, [...b.args.slice(0, 2), "--outdir", out, ...b.args.slice(2)], {
            cwd,
            encoding: "utf8",
            env: { ...process.env, WRANGLER_LOG_PATH: join(tmp, "log"), WRANGLER_SEND_METRICS: "false", CI: "1" },
          });
          eq(r.status, 0, `wrangler dry-run falhou: ${(r.stderr || "").slice(0, 300)}`);
          eq(sha(trimmed(readFileSync(join(out, "worker.js")))), live.live.sha256_sem_espacos_finais, `build de ${live.worker} difere do live registado`);
        } finally {
          for (const p of made) rmSync(p, { recursive: true, force: true });
          rmSync(tmp, { recursive: true, force: true });
        }
      },
      !live.build || !WRANGLER,
    );

    t(
      "fonte sem build: sha256 do ficheiro == live registado",
      () => {
        const [p] = Object.keys(live.source_files);
        eq(sha(readFileSync(join(REPO, p))), live.live.sha256, `${p} difere do live registado`);
      },
      !!live.build,
    );

    t(
      "live atual na Cloudflare == registo (só com CF_API_TOKEN)",
      async () => {
        const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${live.account_id}/workers/scripts/${live.worker}/content/v2`, {
          headers: { authorization: `Bearer ${TOKEN}` },
        });
        eq(res.status, 200, "leitura do live falhou");
        const entry = res.headers.get("cf-entrypoint");
        const form = await res.formData();
        const file = form.get(entry) || [...form.values()].find((v) => typeof v !== "string" && v.name === entry);
        const body = Buffer.from(await file.arrayBuffer());
        eq(sha(trimmed(body)), live.live.sha256_sem_espacos_finais, `o live de ${live.worker} mudou sem commit: voltar a ler e registar`);
      },
      !TOKEN,
    );
  });
}
