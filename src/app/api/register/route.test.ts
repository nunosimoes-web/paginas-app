import { beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
const findUnique = vi.hoisted(() => vi.fn(async (): Promise<unknown> => null));
const writes = vi.hoisted(() => ({ update: vi.fn(), updateMany: vi.fn(), upsert: vi.fn(), delete: vi.fn(), deleteMany: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique, create, ...writes } },
}));
vi.mock("@/lib/password", () => ({ hashPassword: async () => "hash" }));
vi.mock("@/lib/public-form-security", () => ({
  guardPublicForm: async () => {},
  readPublicBody: (r: Request) => r.json(),
  PublicFormError: class extends Error {},
}));

const { POST } = await import("./route");
const post = (body: object) =>
  POST(
    new Request("http://localhost/api/register", {
      method: "POST",
      body: JSON.stringify({
        email: "a@example.com",
        password: "umaboapass",
        ...body,
      }),
    }),
  );

describe("registo", () => {
  beforeEach(() => { create.mockReset(); findUnique.mockReset(); findUnique.mockImplementation(async () => null); Object.values(writes).forEach((f) => f.mockReset()); });

  it("guarda o idioma e não liga o email diário sem escolha", async () => {
    expect((await post({ locale: "en" })).status).toBe(201);
    expect(create.mock.calls[0][0].data).toMatchObject({
      locale: "en",
      emailDaily: false,
    });
  });

  it("sem idioma usa o valor por omissão da base de dados", async () => {
    expect((await post({})).status).toBe(201);
    expect(create.mock.calls[0][0].data).not.toHaveProperty("locale");
  });

  it("guarda a campanha diaspora e a fonte, e nada mais", async () => {
    expect((await post({ utmSource: "Lusojornal", utmCampaign: "diaspora" })).status).toBe(201);
    expect(create.mock.calls[0][0].data).toMatchObject({ signupSource: "lusojornal", signupCampaign: "diaspora" });
  });

  it("sem fonte válida guarda «pagina»", async () => {
    expect((await post({ utmSource: "https://evil.example", utmCampaign: "diaspora" })).status).toBe(201);
    expect(create.mock.calls[0][0].data).toMatchObject({ signupSource: "pagina", signupCampaign: "diaspora" });
  });

  it("ignora campanhas desconhecidas sem recusar o registo", async () => {
    expect((await post({ utmSource: "x", utmCampaign: "outra" })).status).toBe(201);
    expect(create.mock.calls[0][0].data).not.toHaveProperty("signupCampaign");
    expect(create.mock.calls[0][0].data).not.toHaveProperty("signupSource");
  });

  it("recusa idiomas desconhecidos", async () => {
    expect((await post({ locale: "xx" })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("1661: terapeutas-ficha chega à conta nova, só com fonte e campanha", async () => {
    expect((await post({ utmSource: "Ficha", utmCampaign: "terapeutas-ficha" })).status).toBe(201);
    const data = create.mock.calls[0][0].data;
    expect(data).toMatchObject({ signupSource: "ficha", signupCampaign: "terapeutas-ficha" });
    // Só estes campos de atribuição; nunca plano, origem do plano ou papel.
    expect(Object.keys(data).filter((k) => /plan|role|founder/i.test(k))).toEqual([]);
  });

  it("1661: capterra (ainda fora da lista) é ignorada sem recusar o registo", async () => {
    expect((await post({ utmSource: "capterra", utmCampaign: "capterra" })).status).toBe(201);
    expect(create.mock.calls[0][0].data).not.toHaveProperty("signupCampaign");
  });

  it("1661: um amigo (planSource=founder) com a ligação da ficha não é tocado: 409, nada escrito", async () => {
    findUnique.mockImplementation(async () => ({ id: "f", email: "a@example.com", planSource: "founder", signupSource: null, signupCampaign: null }));
    const res = await post({ utmSource: "ficha", utmCampaign: "terapeutas-ficha" });
    expect(res.status).toBe(409);
    expect(create).not.toHaveBeenCalled();
    for (const f of Object.values(writes)) expect(f).not.toHaveBeenCalled();
  });

  it("1661: nenhum registo com atribuição escreve noutra linha (sem update/upsert/delete)", async () => {
    await post({ utmSource: "ficha", utmCampaign: "terapeutas-ficha" });
    await post({ utmSource: "x", utmCampaign: "diaspora" });
    for (const f of Object.values(writes)) expect(f).not.toHaveBeenCalled();
  });
});
