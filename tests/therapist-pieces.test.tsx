// «Peças por tema»: o terapeuta lê as peças que vai propor, só em leitura.
// - só contas de terapeuta novas; os amigos (founders) não veem nada novo;
// - a página só consulta temas e peças, nunca dados de clientes;
// - sem formulários nem botões (não altera nada).
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";

const state = vi.hoisted(() => ({
  user: null as unknown,
  calls: [] as string[],
  pieceArgs: [] as unknown[],
}));

const THEMES = [
  { id: "th-a", slug: "ansiedade", nameI18n: { "pt-PT": "Ansiedade", en: "Anxiety" } },
  { id: "th-b", slug: "limites", nameI18n: { "pt-PT": "Limites", en: "Boundaries" } },
  { id: "th-c", slug: "vazio", nameI18n: { "pt-PT": "Tema sem peças", en: "Empty theme" } },
];
const PIECES = [
  { id: "p1", themeId: "th-a", type: "METAPHOR", bodyI18n: { "pt-PT": "A ansiedade é um alarme sensível.", en: "Anxiety is a sensitive alarm." } },
  { id: "p2", themeId: "th-a", type: "EXERCISE", bodyI18n: { "pt-PT": "Respira em quatro tempos.", en: "Breathe in four counts." } },
  { id: "p3", themeId: "th-b", type: "REFLECTION", bodyI18n: { "pt-PT": "Um não também é cuidado.", en: "A no is also care." } },
];

vi.mock("next-intl/server", () => ({
  getLocale: async () => "pt-PT",
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: "pt-PT", messages: pt, namespace: namespace as never }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)}>{children}</a>
  ),
  redirect: ({ href }: { href: unknown }) => {
    throw new Error(`redirect ${JSON.stringify(href)}`);
  },
  usePathname: () => "/therapist",
  useRouter: () => ({ refresh() {}, replace() {} }),
}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => state.user,
  requireOnboardedUser: async () => state.user,
}));
vi.mock("@/app/[locale]/(app)/therapist/actions", () => ({}));
vi.mock("@/lib/prisma", () => {
  // Qualquer modelo além de theme/contentPiece/clientLink fica registado:
  // a página de peças não pode tocar em dados de clientes.
  const models: Record<string, unknown> = {
    theme: {
      findMany: async () => {
        state.calls.push("theme.findMany");
        return THEMES;
      },
    },
    contentPiece: {
      findMany: async (args: unknown) => {
        state.calls.push("contentPiece.findMany");
        state.pieceArgs.push(args);
        return PIECES;
      },
    },
    clientLink: {
      findMany: async () => {
        state.calls.push("clientLink.findMany");
        return [];
      },
      findUnique: async () => {
        state.calls.push("clientLink.findUnique");
        return {
          id: "l1",
          therapistId: "t1",
          status: "active",
          seededThemes: {},
          client: { displayName: "Cliente", email: "c@example.invalid" },
        };
      },
    },
  };
  return {
    prisma: new Proxy(models, {
      get(target, prop: string) {
        if (prop in target) return target[prop];
        state.calls.push(`FORBIDDEN:${prop}`);
        return new Proxy({}, { get: () => async () => [] });
      },
    }),
  };
});

const { default: Pieces } = await import("../src/app/[locale]/(app)/therapist/pecas/page");
const { default: Therapist } = await import("../src/app/[locale]/(app)/therapist/page");
const { default: SeedClient } = await import("../src/app/[locale]/(app)/therapist/[clientId]/page");

type Page = (p: never) => Promise<ReactElement>;
async function html(page: Page, user: unknown, search: Record<string, string> = {}): Promise<string> {
  state.user = user;
  const props = {
    params: Promise.resolve({ locale: "pt-PT", clientId: "l1" }),
    searchParams: Promise.resolve(search),
  };
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="pt-PT" messages={pt}>
      {await page(props as never)}
    </NextIntlClientProvider>,
  );
}

const base = {
  id: "t1",
  email: "terapeuta@example.invalid",
  displayName: "Terapeuta",
  role: "THERAPIST",
  onboardedAt: new Date("2026-12-05"),
  plan: "FREE",
};
const NEW = { ...base, createdAt: new Date("2026-12-05"), planSource: null };
const FOUNDERS = [
  { ...base, createdAt: new Date("2026-06-13"), planSource: null },
  { ...base, createdAt: new Date("2026-12-05"), planSource: "founder" },
];

beforeEach(() => {
  state.calls = [];
  state.pieceArgs = [];
});

describe("Peças por tema (terapeuta novo)", () => {
  it("mostra os temas com peças e as peças do primeiro tema, no idioma da conta", async () => {
    const out = await html(Pieces as Page, NEW);
    expect(out).toContain(pt.therapistPieces.title);
    expect(out).toContain(pt.therapistPieces.readOnlyNote);
    expect(out).toContain("Ansiedade");
    expect(out).toContain("Limites");
    expect(out).not.toContain("Tema sem peças");
    expect(out).toContain("A ansiedade é um alarme sensível.");
    expect(out).toContain("Respira em quatro tempos.");
    expect(out).toContain(pt.pieceType.METAPHOR);
    expect(out).not.toContain("Um não também é cuidado.");
    expect(out).toContain('href="/therapist/pecas?tema=limites"');
  });

  it("?tema= escolhe o tema; um tema desconhecido volta ao primeiro", async () => {
    const chosen = await html(Pieces as Page, NEW, { tema: "limites" });
    expect(chosen).toContain("Um não também é cuidado.");
    expect(chosen).not.toContain("A ansiedade é um alarme sensível.");
    const unknown = await html(Pieces as Page, NEW, { tema: "nao-existe" });
    expect(unknown).toContain("A ansiedade é um alarme sensível.");
  });

  it("é só de leitura: sem formulários nem botões", async () => {
    const out = await html(Pieces as Page, NEW);
    expect(out).not.toMatch(/<form|<button|<input|<textarea/);
  });

  it("só lê temas e peças: nada de clientes, entregas, diário ou humor", async () => {
    await html(Pieces as Page, NEW);
    expect(state.calls.sort()).toEqual(["contentPiece.findMany", "theme.findMany"]);
    const args = state.pieceArgs[0] as { select?: Record<string, boolean>; include?: unknown };
    expect(args.include).toBeUndefined();
    expect(Object.keys(args.select ?? {}).sort()).toEqual(["bodyI18n", "id", "themeId", "type"]);
  });

  it("não mostra preços nem upsell", async () => {
    const out = await html(Pieces as Page, NEW);
    expect(out).not.toMatch(/€|\/precos|\bPlus\b|Gymboree/i);
  });
});

describe("Peças por tema: quem não pode entrar", () => {
  it.each(FOUNDERS)("amigo terapeuta volta à página de clientes", async (founder) => {
    await expect(html(Pieces as Page, founder)).rejects.toThrow('redirect "/therapist"');
    expect(state.calls).toEqual([]);
  });

  it("conta sem papel de terapeuta vai para /today", async () => {
    await expect(html(Pieces as Page, { ...NEW, role: "INDIVIDUAL" })).rejects.toThrow(
      'redirect "/today"',
    );
    expect(state.calls).toEqual([]);
  });
});

describe("ligações para a página", () => {
  it("terapeuta novo vê o link na página de clientes e na de semear", async () => {
    expect(await html(Therapist as Page, NEW)).toContain('href="/therapist/pecas"');
    expect(await html(SeedClient as Page, NEW)).toContain('href="/therapist/pecas"');
  });

  it.each(FOUNDERS)("amigo não vê nenhum link novo", async (founder) => {
    const list = await html(Therapist as Page, founder);
    const seed = await html(SeedClient as Page, founder);
    expect(list).not.toContain("/therapist/pecas");
    expect(seed).not.toContain("/therapist/pecas");
    expect(list).not.toContain(pt.therapist.piecesLink);
  });
});

describe("textos", () => {
  it("EN está em inglês e nenhum dos dois idiomas fala de preços", () => {
    const enText = JSON.stringify(en.therapistPieces);
    expect(enText).not.toMatch(/[ãõçáéíóúâêô]|\b(peças|tema|terapeuta|leitura)\b/i);
    for (const m of [pt, en]) {
      const all = JSON.stringify(m.therapistPieces) + m.therapist.piecesLink + m.therapist.piecesHelp;
      expect(all).not.toMatch(/€|\bPlus\b|Gymboree/i);
    }
  });
});
