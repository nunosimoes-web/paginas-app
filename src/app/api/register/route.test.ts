import { beforeEach, describe, expect, it, vi } from "vitest";

const { create, findUnique } = vi.hoisted(() => ({ create: vi.fn(), findUnique: vi.fn(async (): Promise<unknown> => null) }));
vi.mock("@/lib/prisma", () => ({
  prisma: { $executeRaw: vi.fn(), user: { findUnique, create } },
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

  it("recusa idiomas desconhecidos", async () => {
    expect((await post({ locale: "xx" })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
});

it("persiste apenas campos permitidos no create, sem aceitar plano ou convite", async () => {
  create.mockClear();
  const origin = { utmSource: " Terapeutas ", utmMedium: "internal", utmCampaign: "therapist_acquisition", landingReferrer: "google.pt" };
  const response = await post({ origin: { ...origin, planSource: "founder", convite: "ABCD-EFGH" }, planSource: "founder" });
  expect(await response.json()).toEqual({ ok: true });
  expect(create).toHaveBeenCalledTimes(1);
  const data = create.mock.calls[0][0].data;
  expect(data).toMatchObject({ ...origin, utmSource: "terapeutas" });
  expect(data).not.toHaveProperty("planSource");
  expect(data).not.toHaveProperty("convite");
});

it.each([null, "livre", {
  utmSource: "ABCD-EFGH", utmMedium: ["email"], utmCampaign: "private@example.invalid",
  landingReferrer: "https://google.pt/path?private",
}])("origem ausente ou não permitida fica nula sem impedir registo", async (origin) => {
  create.mockClear();
  expect((await post({ origin })).status).toBe(201);
  expect(create.mock.calls[0][0].data).toMatchObject({
    utmSource: null, utmMedium: null, utmCampaign: null, landingReferrer: null,
  });
});

it("nunca atribui uma origem a uma conta founder existente", async () => {
  create.mockClear();
  findUnique.mockResolvedValueOnce({ planSource: "founder" });
  expect((await post({ origin: { utmSource: "guia" } })).status).toBe(409);
  expect(create).not.toHaveBeenCalled();
});

it("contacto pendente não cria conta nem guarda credenciais", async () => {
  create.mockClear();
  const { prisma } = await import("@/lib/prisma");
  const res = await post({ turnstile_unavailable:true, "cf-turnstile-response":"" });
  expect(res.status).toBe(202);
  expect((await res.json()).registered).toBe(false);
  expect(create).not.toHaveBeenCalled();
  expect(prisma.$executeRaw).toHaveBeenCalledWith(expect.anything(), "a@example.com", "pt-PT", "a@example.com");
  const sql = vi.mocked(prisma.$executeRaw).mock.calls.at(-1)?.[0] as TemplateStringsArray;
  expect(sql.join("?")).toContain('WHERE NOT EXISTS (SELECT 1 FROM "User" WHERE lower("email") = ?)');
  expect(sql.join("?")).not.toMatch(/password|displayName|origin|session/i);
});
