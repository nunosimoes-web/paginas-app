import { beforeEach, describe, expect, it, vi } from "vitest";

const { create, findUnique, updateMany, sendVerificationEmail } = vi.hoisted(() => ({
  create: vi.fn(), findUnique: vi.fn(async (): Promise<unknown> => null),
  updateMany: vi.fn(), sendVerificationEmail: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique, create, updateMany } },
}));
vi.mock("@/lib/password", () => ({
  hashPassword: async () => "hash",
  verifyPassword: async (password: string) => password === "umaboapass",
}));
vi.mock("@/lib/email-verification", () => ({ EMAIL_VERIFICATION_TTL_MS: 86_400_000, sendVerificationEmail }));
vi.mock("@/lib/public-form-security", () => ({
  guardPublicForm: async () => {},
  readPublicBody: (r: Request) => r.json(),
  PublicFormError: class extends Error {},
}));

const { POST } = await import("./route");
beforeEach(() => {
  vi.clearAllMocks();
  create.mockImplementation(async ({ data }) => ({ id: "new-user", locale: "pt-PT", planSource: null, ...data }));
  sendVerificationEmail.mockResolvedValue(undefined);
});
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
  expect(sendVerificationEmail).not.toHaveBeenCalled();
  expect(updateMany).not.toHaveBeenCalled();
});

it("keeps a failed delivery pending and retries without recreating the account", async () => {
  sendVerificationEmail.mockRejectedValueOnce(new Error("provider offline"));
  const first = await post({ perfil: "terapeuta" });
  expect(first.status).toBe(503);
  expect(await first.json()).toEqual({ error: "verification_email_unavailable" });
  const [user, expiry] = sendVerificationEmail.mock.calls[0];
  findUnique.mockResolvedValueOnce(user);
  expect((await post({ perfil: "terapeuta" })).status).toBe(200);
  expect(create).toHaveBeenCalledTimes(1);
  expect(sendVerificationEmail).toHaveBeenLastCalledWith(user, expiry, { therapist: true, invite: null, pricing: false });
});

it("renews an expired link without changing the saved password or preferences", async () => {
  const expired = { id: "pending", planSource: null, emailVerificationExpiresAt: new Date(0) };
  findUnique.mockResolvedValueOnce(expired).mockResolvedValueOnce({
    ...expired, emailVerificationExpiresAt: new Date(Date.now() + 86_400_000),
  });
  expect((await post({})).status).toBe(200);
  expect(updateMany).toHaveBeenCalledWith({
    where: { id: expired.id, planSource: null, emailVerificationExpiresAt: expired.emailVerificationExpiresAt },
    data: { emailVerificationExpiresAt: expect.any(Date) },
  });
  expect(sendVerificationEmail).toHaveBeenCalledOnce();
});
