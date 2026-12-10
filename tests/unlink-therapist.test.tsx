// «Desligar do terapeuta» (Definições): só o próprio cliente apaga a sua
// ligação; depois disso o terapeuta deixa de a ver e de semear temas, e o
// motor deixa de usar os temas semeados (a peça já escolhida para hoje fica).
// Amigos sem ligação continuam a ver as páginas de sempre.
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
  inviteCode: string;
  status: string;
  seededThemes: Record<string, string> | null;
  createdAt: Date;
};
type Where = Partial<Pick<Link, "id" | "clientId" | "therapistId" | "status">>;
type U = { id: string; email: string; displayName: string | null; role: string; createdAt: Date };

const db = vi.hoisted(() => ({
  user: null as null | Record<string, unknown>,
  links: [] as Link[],
  users: {} as Record<string, U>,
}));

function matches(l: Link, where: Where): boolean {
  return Object.entries(where).every(
    ([k, v]) => (l as unknown as Record<string, unknown>)[k] === v,
  );
}
const withPeople = (l: Link) => ({
  ...l,
  therapist: db.users[l.therapistId],
  client: l.clientId ? db.users[l.clientId] : null,
});

const clientLink = {
  deleteMany: vi.fn(async ({ where }: { where: Where }) => {
    const before = db.links.length;
    db.links = db.links.filter((l) => !matches(l, where));
    return { count: before - db.links.length };
  }),
  findMany: vi.fn(async ({ where }: { where: Where }) =>
    db.links.filter((l) => matches(l, where)).map(withPeople),
  ),
  findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
    const l = db.links.find((x) => x.id === where.id);
    return l ? withPeople(l) : null;
  }),
  update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<Link> }) => {
    const l = db.links.find((x) => x.id === where.id);
    if (!l) throw new Error("P2025: registo não encontrado");
    Object.assign(l, data);
    return l;
  }),
};

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => db.user,
  requireOnboardedUser: async () => db.user,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    clientLink, theme: { findMany: async () => [] },
    // Existing fixtures predate C2 and have no proof to withdraw.
    $transaction: async (run: (tx: unknown) => Promise<unknown>) => run({
      clientLink, therapistConsent: { updateMany: async () => ({ count: 0 }) },
    }),
  },
}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "pt-PT",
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
  redirect: ({ href }: { href: unknown }) => {
    throw new Error(`redirect ${JSON.stringify(href)}`);
  },
  useRouter: () => ({ refresh() {}, replace() {}, push() {} }),
  usePathname: () => "/settings",
}));
vi.mock("next-auth/react", () => ({ signOut: async () => {} }));
vi.mock("@/components/SettingsForm", () => ({ SettingsForm: () => null }));

const { unlinkTherapist } = await import("../src/app/[locale]/(app)/settings/actions");
const { seedThemes } = await import("../src/app/[locale]/(app)/therapist/actions");
const { default: Settings } = await import("../src/app/[locale]/(app)/settings/page");
const { default: TherapistList } = await import("../src/app/[locale]/(app)/therapist/page");
const { default: TherapistClient } = await import("../src/app/[locale]/(app)/therapist/[clientId]/page");
const { default: Connect } = await import("../src/app/[locale]/(app)/connect/page");

const NEW = new Date("2026-12-01");
const CLIENT: U = { id: "client1", email: "cliente@example.com", displayName: "Rita Cliente", role: "INDIVIDUAL", createdAt: NEW };
const OTHER: U = { id: "other1", email: "outra@example.com", displayName: null, role: "INDIVIDUAL", createdAt: NEW };
const THERAPIST: U = { id: "ther1", email: "terapeuta@example.com", displayName: "Ana Terapeuta", role: "THERAPIST", createdAt: NEW };
const DAY = new Date("2026-12-02T10:00:00.000Z");
const NEXT_DAY = new Date("2026-12-03T10:00:00.000Z");

const session = (u: U, extra: Record<string, unknown> = {}) => ({
  ...u,
  onboardedAt: NEW,
  promptHour: 8,
  emailDaily: false,
  ...extra,
});

beforeEach(() => {
  db.users = { client1: CLIENT, other1: OTHER, ther1: THERAPIST };
  db.links = [
    { id: "link1", therapistId: "ther1", clientId: "client1", inviteCode: "AAAA-1111", status: "active", seededThemes: { anxiety: "2026-12-02" }, createdAt: NEW },
    { id: "pend1", therapistId: "ther1", clientId: null, inviteCode: "BBBB-2222", status: "pending", seededThemes: null, createdAt: NEW },
  ];
  db.user = null;
  clientLink.deleteMany.mockClear();
});

const props = (extra: Record<string, string> = {}) => ({
  params: Promise.resolve({ locale: "pt-PT", ...extra }),
  searchParams: Promise.resolve({}),
});
async function html(page: (p: never) => unknown, p = props()): Promise<string> {
  const tree = (await page(p as never)) as ReactElement;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="pt-PT" messages={pt}>
      {tree}
    </NextIntlClientProvider>,
  );
}

describe("unlinkTherapist (action)", () => {
  it("o próprio cliente desliga: só a sua linha ClientLink é apagada", async () => {
    db.user = session(CLIENT);
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ ok: true });
    expect(db.links.map((l) => l.id)).toEqual(["pend1"]);
    // O filtro de autorização vai no próprio DELETE.
    expect(clientLink.deleteMany).toHaveBeenCalledWith({
      where: { id: "link1", clientId: "client1", status: "active" },
    });
  });

  it("outra pessoa não consegue apagar a ligação de um cliente", async () => {
    db.user = session(OTHER);
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
    expect(db.links).toHaveLength(2);
  });

  it("o terapeuta não usa esta ação para apagar o cliente nem convites pendentes", async () => {
    db.user = session(THERAPIST);
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
    expect(await unlinkTherapist({ linkId: "pend1" })).toEqual({ error: "invalid" });
    expect(db.links).toHaveLength(2);
  });

  it("sem sessão ou com dados inválidos, nada é apagado", async () => {
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "unauthorized" });
    db.user = session(CLIENT);
    expect(await unlinkTherapist({})).toEqual({ error: "invalid" });
    expect(await unlinkTherapist({ linkId: { not: null } })).toEqual({ error: "invalid" });
    expect(await unlinkTherapist({ linkId: "x".repeat(65) })).toEqual({ error: "invalid" });
    expect(clientLink.deleteMany).not.toHaveBeenCalled();
    expect(db.links).toHaveLength(2);
  });

  it("desligar duas vezes não apaga mais nada", async () => {
    db.user = session(CLIENT);
    await unlinkTherapist({ linkId: "link1" });
    expect(await unlinkTherapist({ linkId: "link1" })).toEqual({ error: "invalid" });
    expect(db.links).toHaveLength(1);
  });
});

describe("terapeuta depois de desligar", () => {
  it("deixa de ver a pessoa na lista e a página dela dá 404", async () => {
    db.user = session(THERAPIST);
    expect(await html(TherapistList)).toContain("Rita Cliente");
    await expect(html(TherapistClient, props({ clientId: "link1" }))).resolves.toContain("Rita Cliente");

    db.user = session(CLIENT);
    await unlinkTherapist({ linkId: "link1" });

    db.user = session(THERAPIST);
    expect(await html(TherapistList)).not.toContain("Rita Cliente");
    await expect(html(TherapistClient, props({ clientId: "link1" }))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("já não consegue semear temas", async () => {
    db.user = session(THERAPIST);
    expect(await seedThemes({ clientId: "link1", themeSlugs: ["grief"] })).toEqual({ ok: true });
    db.user = session(CLIENT);
    await unlinkTherapist({ linkId: "link1" });
    db.user = session(THERAPIST);
    expect(await seedThemes({ clientId: "link1", themeSlugs: ["grief"] })).toEqual({ error: "not_found" });
  });
});

describe("motor depois de desligar", () => {
  // Duas peças de ansiedade (tema semeado) e uma de luto (tema da pessoa).
  const pieces = [
    { id: "p_anx", externalId: "p_anx", day: 1, type: "REMINDER", principle: "x", theme: { slug: "anxiety" }, moodFit: ["any"], depth: 1, bodyI18n: { "pt-PT": "A1" } },
    { id: "p_anx2", externalId: "p_anx2", day: 2, type: "REMINDER", principle: "x", theme: { slug: "anxiety" }, moodFit: ["any"], depth: 1, bodyI18n: { "pt-PT": "A2" } },
    { id: "p_grief", externalId: "p_grief", day: 3, type: "METAPHOR", principle: "y", theme: { slug: "grief" }, moodFit: ["any"], depth: 1, bodyI18n: { "pt-PT": "G" } },
  ];
  function enginePrisma() {
    const deliveries: Array<{ userId: string; date: Date; pieceId: string }> = [];
    const piece = (id: string) => pieces.find((p) => p.id === id)!;
    return {
      promptDelivery: {
        findFirst: async ({ where }: { where: { userId: string; date: { gte: Date; lte: Date } } }) => {
          const d = deliveries.find((x) => x.userId === where.userId && x.date >= where.date.gte && x.date <= where.date.lte);
          return d ? { ...d, piece: piece(d.pieceId) } : null;
        },
        findMany: async () => deliveries.map((d) => ({ piece: { externalId: piece(d.pieceId).externalId } })),
        create: async ({ data }: { data: { userId: string; date: Date; pieceId: string } }) => {
          deliveries.push(data);
          return data;
        },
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
  }

  it("ligado: o tema semeado ganha prioridade hoje e amanhã (controlo)", async () => {
    const p = enginePrisma();
    expect((await selectDailyPiece(p, "client1", DAY)).externalId).toBe("p_anx");
    expect((await selectDailyPiece(p, "client1", NEXT_DAY)).externalId).toBe("p_anx2");
  });

  it("desligado: a peça de hoje mantém-se; amanhã o tema semeado já não conta", async () => {
    const p = enginePrisma();
    expect((await selectDailyPiece(p, "client1", DAY)).externalId).toBe("p_anx");
    db.user = session(CLIENT);
    await unlinkTherapist({ linkId: "link1" });
    expect((await selectDailyPiece(p, "client1", DAY)).externalId).toBe("p_anx");
    expect((await selectDailyPiece(p, "client1", NEXT_DAY)).externalId).toBe("p_grief");
  });
});

describe("ecrãs", () => {
  it("Definições: quem tem ligação ativa vê o terapeuta e o botão Desligar", async () => {
    db.user = session(CLIENT);
    const out = await html(Settings);
    expect(out).toContain(pt.settings.therapistSection);
    expect(out).toContain("Estás ligado a Ana Terapeuta.");
    expect(out).toContain(">Desligar<");
  });

  it("Definições: sem ligação (amigos, conta antiga), nada novo", async () => {
    db.links = [];
    db.user = session(CLIENT, { createdAt: new Date("2026-06-13") });
    const out = await html(Settings);
    expect(out).not.toContain(pt.settings.therapistSection);
    expect(out).not.toContain("Desligar");
  });

  it("/connect: contas novas leem antes de ligar que podem desligar-se; amigos não veem nada novo", async () => {
    db.user = session(CLIENT);
    expect(await html(Connect)).toContain(pt.connect.withdrawNote);
    db.user = session(CLIENT, { createdAt: new Date("2026-06-13") });
    expect(await html(Connect)).not.toContain(pt.connect.withdrawNote);
    db.user = session(CLIENT, { planSource: "founder" });
    const founder = await html(Connect);
    expect(founder).not.toContain(pt.connect.withdrawNote);
    expect(founder).not.toContain(pt.connect.reviewInvite);
    expect(founder).toContain(pt.connect.submit);
  });

  it("PT e EN descrevem a nova opção e já não mandam escrever ao suporte", () => {
    expect(pt.forTherapists.a4).toMatch(/«Desligar»/);
    expect(en.forTherapists.a4).toMatch(/“Disconnect”/);
    for (const m of [pt, en]) {
      expect(m.forTherapists.a4).not.toMatch(/suporte|support/i);
      expect(JSON.stringify(m.forTherapists)).not.toMatch(/Desligar do terapeuta dentro da app|Disconnecting from the therapist inside the app/);
    }
  });
});
