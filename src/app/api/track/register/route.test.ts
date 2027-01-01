import { beforeEach, describe, expect, it, vi } from "vitest";

const { upsert, session } = vi.hoisted(() => ({ upsert: vi.fn(), session: vi.fn(async (): Promise<unknown> => null) }));
vi.mock("@/lib/prisma", () => ({ prisma: { metricCounter: { upsert } } }));
vi.mock("next-auth/next", () => ({ getServerSession: session }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));

const { POST } = await import("./route");
const send = (headers: Record<string, string>) => POST(new Request("http://localhost/api/track/register", { method: "POST", headers }));
const keys = () => upsert.mock.calls.map(([a]) => a.where.key_day.key);

beforeEach(() => { vi.clearAllMocks(); session.mockResolvedValue(null); upsert.mockResolvedValue({}); });

describe("/api/track/register", () => {
  it("conta a vista anónima e a vista do caminho de terapeuta, sempre 204", async () => {
    expect((await send({ "X-Register-Event": "view" })).status).toBe(204);
    expect((await send({ "X-Register-Event": "view_therapist" })).status).toBe(204);
    expect(keys()).toEqual(["register_view", "register_view_therapist"]);
  });
  it("sem cabeçalho ou com valor desconhecido não conta", async () => {
    expect((await send({})).status).toBe(204);
    expect((await send({ "X-Register-Event": "click" })).status).toBe(204);
    expect(upsert).not.toHaveBeenCalled();
  });
  it("com sessão (incluindo contas amigas) não conta", async () => {
    session.mockResolvedValue({ user: { id: "f" } });
    expect((await send({ "X-Register-Event": "view" })).status).toBe(204);
    expect(upsert).not.toHaveBeenCalled();
  });
  it("marcado como QA vai para o espaço qa_", async () => {
    await send({ "X-Register-Event": "view", "X-Mindwink-QA": "1" });
    expect(keys()).toEqual(["qa_register_view"]);
  });
  it("erro da base de dados nunca vira erro para a página", async () => {
    upsert.mockRejectedValue(new Error("down"));
    expect((await send({ "X-Register-Event": "view" })).status).toBe(204);
  });
});
