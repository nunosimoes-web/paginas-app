// getCurrentUser devolve a conta a FREE quando o mês pioneiro acabou, e para
// qualquer outra conta devolve exatamente o mesmo registo, sem escritas.
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  row: null as null | Record<string, unknown>,
  findUnique: vi.fn(), updateMany: vi.fn(),
}));
vi.mock("next-auth/next", () => ({ getServerSession: async () => ({ user: { id: "u1" } }) }));
vi.mock("../src/lib/auth", () => ({ authOptions: {} }));
vi.mock("../src/lib/prisma", () => ({ prisma: { user: { findUnique: h.findUnique, updateMany: h.updateMany } } }));
vi.mock("../src/i18n/navigation", () => ({ redirect: vi.fn() }));
const { getCurrentUser } = await import("../src/lib/session");

const base = { id: "u1", plan: "FREE", planSource: null, planRenewsAt: null, createdAt: new Date("2026-12-09") };
beforeEach(() => {
  h.findUnique.mockReset().mockImplementation(async () => h.row);
  h.updateMany.mockReset().mockResolvedValue({ count: 1 });
});

describe("getCurrentUser e o mês pioneiro", () => {
  it.each([
    ["free", base],
    ["founder", { ...base, plan: "PLUS", planSource: "founder" }],
    ["stripe", { ...base, plan: "PLUS", planSource: "stripe", planRenewsAt: new Date(0) }],
    ["pioneiro a meio", { ...base, plan: "PLUS", planSource: "pioneer", planRenewsAt: new Date(Date.now() + 86400000) }],
  ])("%s: o mesmo objeto, nenhuma escrita", async (_n, row) => {
    h.row = row;
    expect(await getCurrentUser()).toBe(row);
    expect(h.updateMany).not.toHaveBeenCalled();
  });
  it("mês acabado: devolve FREE e grava uma só atualização condicionada", async () => {
    h.row = { ...base, plan: "PLUS", planSource: "pioneer", planRenewsAt: new Date(Date.now() - 1000) };
    expect(await getCurrentUser()).toMatchObject({ plan: "FREE", planSource: "pioneer_ended", planRenewsAt: null });
    expect(h.updateMany).toHaveBeenCalledTimes(1);
    expect(h.updateMany.mock.calls[0][0].data).toEqual({ plan: "FREE", planSource: "pioneer_ended", planRenewsAt: null });
  });
  it("sem sessão devolve null", async () => {
    h.row = null;
    expect(await getCurrentUser()).toBeNull();
  });
});
