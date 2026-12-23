import { beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: async () => null, create } },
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
  beforeEach(() => create.mockReset());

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
});
