// «Desligar do terapeuta» (Definições): só o próprio cliente apaga a sua
// ligação; depois disso o terapeuta deixa de a ver e o motor deixa de usar os
// temas semeados. Amigos sem ligação continuam a ver a página de sempre.
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider, createTranslator } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import pt from "../src/messages/pt-PT.json";
import en from "../src/messages/en.json";
import { selectDailyPiece } from "../src/lib/engine";

type Link = {
  id: string;
  therapistId: string;
  clientId: string | null;
  status: string;
  seededThemes: Record<string, string> | null;
  createdAt: Date;
};
type Where = Partial<Pick<Link, "id" | "clientId" | "therapistId" | "status">>;

const db = vi.hoisted(() => ({
  user: null as null | Record<string, unknown>,
  links: [] as Link[],
  users: {} as Record<string, { displayName: string | null; email: string }>,
}));

function matches(l: Link, where: Where): boolean {
  return Object.entries(where).every(
    ([k, v]) => (l as unknown as Record<string, unknown>)[k] === v,
  );
}

const clientLink = {
  deleteMany: vi.fn(async ({ where }: { where: Where }) => {
    const before = db.links.length;
    db.links = db.links.filter((l) => !matches(l, where));
    return { count: before - db.links.length };
  }),
  findMany: vi.fn(async ({ where }: { where: Where }) =>
    db.links
      .filter((l) => matches(l, where))
      .map((l) => ({ ...l, therapist: db.users[l.therapistId] })),
  ),
};

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => db.user,
  requireOnboardedUser: async () => db.user,
}));
vi.mock("@/lib/prisma", () => ({ prisma: { clientLink } }));
vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({
      locale: "pt-PT",
      messages: pt,
      namespace: namespace as never,
    }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
  useRouter: () => ({ refresh() {}, replace() {} }),
  usePathname: () => "/settings",
}));
vi.mock("next-auth/react", () => ({ signOut: async () => {} }));
vi.mock("@/components/SettingsForm", () => ({ SettingsForm: () => null }));

const { unlinkTherapist } = await import(
  "../src/app/[locale]/(app)/settings/actions"
);
const { default: Settings } = await import(
  "../src/app/[locale]/(app)/settings/page"
);

const CLIENT = { id: "client1", email: "cliente@example.com", createdAt: new Date("2026-12-01") };
const OTHER = { id: "other1", email: "outra@example.com", createdAt: new Date("2026-12-01") };
const THERAPIST = { id: "ther1", email: "terapeuta@example.com", createdAt: new Date("2026-12-01") };

function seed() {
  db.users = {
    ther1: { displayName: "Ana Terapeuta", email: "terapeuta@example.com" },
  };
  db.links = [
    {
      id: "link1",
      therapistId: "ther1",
      clientId: "client1",
      status: "active",
      seededThemes: { anxiety: new Date().toISOString() },
      createdAt: new Date("2026-12-01"),
    },
  ];
}

beforeEach(() => {
  seed();
  db.user = null;
  clientLink.deleteMany.mockClear();
});

describe("unlinkTherapist (action)", () => {
  it("o próprio cliente desliga: a linha ClientLink é apagada", async () => {
    db.user = CLIENT;
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ ok: true });
    expect(db.links).toHaveLength(0);
    // O filtro de autorização vai no próprio DELETE.
    expect(clientLink.deleteMany).toHaveBeenCalledWith({
      where: { id: "link1", clientId: "client1", status: "active" },
    });
  });

  it("outra pessoa não consegue apagar a ligação de um cliente", async () => {
    db.user = OTHER;
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
    expect(db.links).toHaveLength(1);
  });

  it("o terapeuta não usa esta ação para apagar o cliente", async () => {
    db.user = THERAPIST;
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
    expect(db.links).toHaveLength(1);
  });

  it("sem sessão ou com dados inválidos, nada é apagado", async () => {
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "unauthorized" });
    db.user = CLIENT;
    expect(await unlinkTherapist({})).toEqual({ error: "invalid" });
    expect(await unlinkTherapist({ linkId: { not: null } })).toEqual({ error: "invalid" });
    expect(clientLink.deleteMany).not.toHaveBeenCalled();
    expect(db.links).toHaveLength(1);
  });

  it("desligar duas vezes não apaga mais nada", async () => {
    db.user = CLIENT;
    await unlinkTherapist({ linkId: "link1" });
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
  });
});

describe("motor depois de desligar", () => {
  const pieces = [
    { id: "p_anx", externalId: "p_anx", day: 1, type: "REMINDER", principle: "x", theme: { slug: "anxiety" }, moodFit: ["any"], depth: 1, bodyI18n: { "pt-PT": "A" } },
    { id: "p_grief", externalId: "p_grief", day: 2, type: "METAPHOR", principle: "y", theme: { slug: "grief" }, moodFit: ["any"], depth: 1, bodyI18n: { "pt-PT": "G" } },
  ];
  const enginePrisma = {
    promptDelivery: {
      findFirst: async () => null,
      findMany: async () => [],
      create: async ({ data }: { data: unknown }) => data,
    },
    user: { findUnique: async () => ({ id: "client1", locale: "pt-PT" }) },
    userTheme: { findMany: async () => [{ theme: { slug: "grief" }, weight: 1 }] },
    moodCheckIn: { findFirst: async () => null },
    clientLink,
    contentPiece: {
      findMany: async () => pieces,
      findUnique: async ({ where }: { where: { externalId: string } }) =>
        pieces.find((p) => p.externalId === where.externalId),
    },
  };

  it("os temas semeados por esse terapeuta deixam de contar", async () => {
    const before = await selectDailyPiece(enginePrisma, "client1");
    expect(before.externalId).toBe("p_anx"); // tema semeado ganha prioridade

    db.user = CLIENT;
    await unlinkTherapist({ linkId: "link1" });
    const after = await selectDailyPiece(enginePrisma, "client1");
    expect(after.externalId).toBe("p_grief");
  });
});

describe("Definições → «O teu terapeuta»", () => {
  const props = { params: Promise.resolve({ locale: "pt-PT" }) };
  async function html(): Promise<string> {
    const tree = (await Settings(props as never)) as ReactElement;
    return renderToStaticMarkup(
      <NextIntlClientProvider locale="pt-PT" messages={pt}>
        {tree}
      </NextIntlClientProvider>,
    );
  }

  it("quem tem ligação ativa vê o terapeuta e o botão Desligar", async () => {
    db.user = { ...CLIENT, displayName: null, promptHour: 8, emailDaily: false, role: "INDIVIDUAL" };
    const out = await html();
    expect(out).toContain(pt.settings.therapistSection);
    expect(out).toContain("Ana Terapeuta");
    expect(out).toContain(">Desligar<");
  });

  it("amigos sem ligação (conta antiga) veem a página de sempre", async () => {
    db.links = [];
    db.user = { ...CLIENT, createdAt: new Date("2026-06-13"), displayName: "Amiga", promptHour: 8, emailDaily: true, role: "INDIVIDUAL" };
    const out = await html();
    expect(out).not.toContain(pt.settings.therapistSection);
    expect(out).not.toContain("Desligar");
  });

  it("PT e EN descrevem a nova opção e já não mandam escrever ao suporte", () => {
    expect(pt.forTherapists.a4).toMatch(/Desligar/);
    expect(en.forTherapists.a4).toMatch(/Disconnect/);
    for (const m of [pt, en]) {
      expect(m.forTherapists.a4).not.toMatch(/suporte|support/i);
      expect(JSON.stringify(m.forTherapists)).not.toMatch(/Desligar do terapeuta dentro da app|Disconnecting from the therapist inside the app/);
    }
  });
});
