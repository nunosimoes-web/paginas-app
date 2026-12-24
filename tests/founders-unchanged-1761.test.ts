// Job 1761 — prova de que os PRs #155, #135, #134 e #144 não mudam nada para os amigos
// (planSource="founder" e contas criadas antes de 27/11/2026): nenhum ecrã novo, preço,
// upsell nem email. O ficheiro é IDÊNTICO em todos os ramos da pilha e tem de passar em
// cada um: cada bloco corre a sua verificação só quando a superfície existe no ramo
// (p. ex. o #144 não tem pioneers.ts) e, quando existe, tem de cumprir sempre.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXISTING_ACCOUNTS_BEFORE, isFounderAccount, seesNewExperience } from "@/lib/audience";
import { hasPlusAccess, isFounder, showPaywall } from "@/lib/plan";

const NEW = new Date("2026-12-23T10:00:00Z");
const OLD = new Date(EXISTING_ACCOUNTS_BEFORE.getTime() - 24 * 3600 * 1000);
const PAST = new Date("2026-12-01T00:00:00Z");
const FUTURE = new Date("2027-02-01T00:00:00Z");

// Contas «amigas»: marcadas founder (com qualquer plano/data) ou criadas antes de 27/11.
const founders = [
  { plan: "FREE", planSource: "founder", createdAt: NEW, planRenewsAt: null },
  { plan: "FREE", planSource: "founder", createdAt: OLD, planRenewsAt: PAST },
  { plan: "PLUS", planSource: "founder", createdAt: OLD, planRenewsAt: FUTURE },
  { plan: "FREE", planSource: "pioneer", createdAt: OLD, planRenewsAt: FUTURE }, // conta antiga mesmo com rasto de pioneiro
] as const;

// Importação por variável: o módulo só existe nos ramos com o #134 (não entra no typecheck dos outros).
const PIONEERS = "../src/lib/pioneers";
type Pioneers = {
  pioneersEnabled(env?: Record<string, string | undefined>): boolean;
  pioneerEligible(client: unknown, therapist: unknown): boolean;
  grantPioneerMonth(db: unknown, id: string, now?: Date): Promise<unknown>;
  expireDuePioneers(db: unknown, now?: Date): Promise<unknown>;
};
const loadPioneers = async () => (await import(/* @vite-ignore */ PIONEERS)) as Pioneers;

const read = (p: string) => readFileSync(p, "utf8");
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const importsOf = (p: string) => code(p).split("\n").filter((l) => /^\s*(import|export)\b.*\bfrom\b/.test(l)).join("\n");

describe("amigos: plano e audiência nunca mudam", () => {
  it("founder tem sempre acesso, nunca vê paywall, e a data de fim de um mês pioneiro não lhe retira nada", () => {
    for (const f of founders.filter((x) => x.planSource === "founder")) {
      expect(isFounder(f)).toBe(true);
      expect(hasPlusAccess(f)).toBe(true);
      expect(showPaywall(f)).toBe(false);
    }
  });
  it("contas antigas e founders não veem a experiência nova; visitantes e contas novas veem", () => {
    for (const f of founders) {
      expect(isFounderAccount(f)).toBe(true);
      expect(seesNewExperience(f)).toBe(false);
    }
    expect(seesNewExperience(null)).toBe(true);
    expect(seesNewExperience({ createdAt: NEW, planSource: null })).toBe(true);
  });
});

describe("#134 pioneiros: bandeira desligada e founders fora", () => {
  const has = existsSync("src/lib/pioneers.ts");
  it("a bandeira MW_PIONEERS_ENABLED não está ligada em nenhum ficheiro de configuração do repo", () => {
    for (const f of [".env", ".env.example", ".env.production", "docker-compose.yml", "docker-compose.yaml", "Dockerfile", "coolify.json", "package.json"]) {
      if (existsSync(f)) expect(read(f), f).not.toMatch(/MW_PIONEERS_ENABLED\s*[=:]\s*["']?1/);
    }
  });
  it.skipIf(!has)("sem a bandeira a oferta está desligada e nenhum founder (conta ou terapeuta) é elegível", async () => {
    const p = await loadPioneers();
    expect(p.pioneersEnabled({})).toBe(false);
    expect(p.pioneersEnabled({ MW_PIONEERS_ENABLED: "true" })).toBe(false);
    const fresh = { plan: "FREE", planSource: null, createdAt: NEW, stripeSubscriptionId: null } as never;
    const therapistNew = { planSource: null, createdAt: NEW } as never;
    expect(p.pioneerEligible(fresh, therapistNew)).toBe(true); // controlo: a regra funciona para contas novas
    for (const f of founders) {
      const asClient = { ...f, stripeSubscriptionId: null } as never;
      expect(p.pioneerEligible(asClient, therapistNew)).toBe(false);
      expect(p.pioneerEligible(fresh, { planSource: f.planSource, createdAt: f.createdAt } as never)).toBe(false); // convite de terapeuta founder
    }
  });
  it.skipIf(!has)("a concessão e a expiração só tocam em contas sem origem de plano / com origem pioneer (founder nunca casa)", async () => {
    const p = await loadPioneers();
    const calls: Array<{ where: Record<string, unknown> }> = [];
    const db = { user: { updateMany: async (a: { where: Record<string, unknown> }) => (calls.push(a), { count: 0 }) } } as never;
    await p.grantPioneerMonth(db, "u1", NEW);
    await p.expireDuePioneers(db, NEW);
    expect(calls[0].where.planSource).toBeNull(); // «founder» ≠ null
    expect(calls[1].where.planSource).toBe("pioneer"); // «founder» ≠ «pioneer»
  });
});

describe("#134 pioneiros: a ligação por convite só concede o mês via pioneerEligible", () => {
  const f = "src/app/[locale]/(app)/connect/actions.ts";
  it.skipIf(!existsSync("src/lib/pioneers.ts"))("connectWithCode passa por pioneersEnabled() e pioneerEligible()", () => {
    expect(code(f)).toMatch(/pioneersEnabled\(\)/);
    expect(code(f)).toMatch(/pioneerEligible\(/);
  });
});

describe("#155 diáspora: a migração é aditiva e deixa os amigos a NULL", () => {
  const mig = "prisma/migrations/20261223120000_signup_attribution/migration.sql";
  const down = "prisma/rollbacks/20261223120000_signup_attribution.down.sql";
  it.skipIf(!existsSync(mig))("só acrescenta duas colunas opcionais à tabela User (sem DEFAULT, UPDATE, INSERT, DELETE, DROP)", () => {
    const stmts = code(mig).replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
    expect(stmts.length).toBe(2);
    for (const s of stmts) expect(s).toMatch(/^ALTER TABLE "User" ADD COLUMN "(signupSource|signupCampaign)" TEXT$/);
  });
  it.skipIf(!existsSync(down))("o .down.sql só retira essas duas colunas e a linha da migração", () => {
    const stmts = read(down).replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
    expect(stmts).toEqual([
      'ALTER TABLE "User" DROP COLUMN "signupSource"',
      'ALTER TABLE "User" DROP COLUMN "signupCampaign"',
      `DELETE FROM "_prisma_migrations" WHERE migration_name = '20261223120000_signup_attribution'`,
    ]);
  });
});

describe("ecrãs novos: protegidos para os amigos, sem preço novo e sem email novo", () => {
  // [ficheiro novo ou alterado por um dos PRs, tem de decidir por audiência?]
  const gated: Array<[string, RegExp]> = [
    ["src/app/[locale]/a-viver-fora/page.tsx", /isFounder\(|isFounderAccount\(|seesNewExperience\(/],
    ["src/app/[locale]/terapeutas/metaforas/page.tsx", /seesNewExperience\(/],
    ["src/app/[locale]/guias/[slug]/page.tsx", /seesNewExperience\(/],
  ];
  it.each(gated)("%s decide pela audiência", (file, rule) => {
    if (!existsSync(file)) return; // o PR que o traz não está neste ramo
    expect(code(file)).toMatch(rule);
  });

  const semEmail = [
    "src/lib/pioneers.ts",
    "src/lib/attribution.ts",
    "src/lib/metaforas-kit.ts",
    "src/lib/therapist-practice-guides.ts",
    "src/app/api/cron/pioneers-expire/route.ts",
    "src/app/[locale]/a-viver-fora/page.tsx",
    "src/app/[locale]/a-viver-fora/cta.tsx",
    "src/app/[locale]/terapeutas/metaforas/page.tsx",
    "src/app/[locale]/terapeutas/metaforas/kit-links.tsx",
  ];
  it.each(semEmail)("%s não envia email nem fala com a Stripe", (file) => {
    if (!existsSync(file)) return;
    expect(importsOf(file)).not.toMatch(/@\/lib\/(email|stripe|stripe-sync|stripe-cancellation)|nodemailer|resend|sendgrid|listmonk|brevo|from "stripe"/i);
  });

  it("os textos novos dos PRs não acrescentam preços aos founders: os preços da página /a-viver-fora estão atrás de isFounder", () => {
    const f = "src/app/[locale]/a-viver-fora/page.tsx";
    if (!existsSync(f)) return;
    expect(code(f)).toMatch(/showPrices\s*=\s*!\(\s*user\s*&&\s*isFounder\(user\)\s*\)/);
  });
});
