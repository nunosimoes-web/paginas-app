import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { create, findUnique, upsert, sendVerificationEmail, guard, fallbackGuard } = vi.hoisted(() => ({
  create: vi.fn(), findUnique: vi.fn(async (): Promise<unknown> => null), upsert: vi.fn(),
  sendVerificationEmail: vi.fn(), guard: vi.fn(), fallbackGuard: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique, create, updateMany: vi.fn() }, metricCounter: { upsert } } }));
vi.mock("@/lib/password", () => ({ hashPassword: async () => "hash", verifyPassword: async () => true }));
vi.mock("@/lib/email-verification", () => ({ EMAIL_VERIFICATION_TTL_MS: 86_400_000, sendVerificationEmail }));
vi.mock("@/lib/public-form-security", () => ({
  guardPublicForm: guard,
  guardRegisterFallback: fallbackGuard,
  takeVerificationQuota: async () => {},
  readPublicBody: (r: Request) => r.json(),
  PublicFormError: class PublicFormError extends Error {
    constructor(public status: number, public code: string) { super(code); }
  },
}));

const { POST } = await import("./route");
const { PublicFormError } = await import("@/lib/public-form-security");
const post = (body: object, headers: Record<string, string> = {}) => POST(new Request("http://localhost/api/register", {
  method: "POST", headers, body: JSON.stringify({ email: "a@example.com", password: "umaboapass", ...body }),
}));
const keys = () => upsert.mock.calls.map(([arg]) => arg.where.key_day.key);

beforeEach(() => {
  vi.stubEnv("MINDWINK_SIGNUP_FALLBACK", "1");
  vi.clearAllMocks();
  guard.mockResolvedValue(undefined); fallbackGuard.mockResolvedValue(undefined);
  findUnique.mockResolvedValue(null);
  create.mockImplementation(async ({ data }) => ({ id: "new-user", locale: "pt-PT", planSource: null, role: "INDIVIDUAL", ...data }));
  sendVerificationEmail.mockResolvedValue(undefined);
  upsert.mockResolvedValue({});
});
afterEach(() => vi.unstubAllEnvs());

describe("contadores agregados do registo", () => {
  it("conta o pedido e a conta criada (indivíduo), sem dados pessoais", async () => {
    expect((await post({ "cf-turnstile-response": "t" })).status).toBe(201);
    expect(keys()).toEqual(["register_submit", "register_created_individual"]);
    const arg = upsert.mock.calls[0][0];
    expect(Object.keys(arg.create).sort()).toEqual(["count", "day", "key"]);
    expect(JSON.stringify(upsert.mock.calls)).not.toMatch(/example\.com|umaboapass|localhost/);
    expect(arg.create.day).toBeInstanceOf(Date);
  });
  it("separa a conta de terapeuta", async () => {
    expect((await post({ "cf-turnstile-response": "t", perfil: "terapeuta" })).status).toBe(201);
    expect(keys()).toEqual(["register_submit", "register_created_therapist"]);
  });
  it("conta a recusa da verificação humana (403) e separa limites e falhas (429/503)", async () => {
    guard.mockRejectedValueOnce(new PublicFormError(403, "verification_required"));
    expect((await post({})).status).toBe(403);
    guard.mockRejectedValueOnce(new PublicFormError(429, "rate_limited"));
    expect((await post({})).status).toBe(429);
    expect(keys()).toEqual(["register_submit", "register_reject_turnstile", "register_submit", "register_reject_other"]);
    expect(create).not.toHaveBeenCalled();
  });
  it("conta validação (palavra-passe fraca e campos a mais) e email repetido", async () => {
    expect((await post({ password: "curta" })).status).toBe(400);
    expect(keys()).toEqual(["register_submit", "register_reject_validation"]);
    upsert.mockClear();
    findUnique.mockResolvedValueOnce({ id: "x", planSource: null });
    expect((await post({ "cf-turnstile-response": "t" })).status).toBe(409);
    expect(keys()).toEqual(["register_submit", "register_reject_duplicate"]);
  });
  it("conta o pedido malformado como validação", async () => {
    const r = await POST(new Request("http://localhost/api/register", { method: "POST", body: "{" }));
    expect(r.status).toBe(400);
    expect(keys()).toEqual(["register_reject_validation"]);
  });
  it("um teste marcado (X-Mindwink-QA) vai para o espaço qa_ e nunca para os totais reais", async () => {
    await post({ "cf-turnstile-response": "t" }, { "X-Mindwink-QA": "1" });
    expect(keys()).toEqual(["qa_register_submit", "qa_register_created_individual"]);
  });
  it("um erro a contar nunca impede o registo", async () => {
    upsert.mockRejectedValue(new Error("db down"));
    expect((await post({ "cf-turnstile-response": "t" })).status).toBe(201);
    expect(create).toHaveBeenCalledOnce();
  });
});

describe("terapeuta com a verificação humana falhada", () => {
  it("não fica num 403: cria conta pendente (email por confirmar) e envia o link com o perfil", async () => {
    const r = await post({ perfil: "terapeuta", "turnstile-fallback": true });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true, verification: "email" });
    expect(fallbackGuard).toHaveBeenCalledOnce(); expect(guard).not.toHaveBeenCalled();
    const data = create.mock.calls[0][0].data;
    expect(data).toMatchObject({ signupTurnstileOk: false, emailDaily: false, emailVerificationExpiresAt: expect.any(Date) });
    expect(data).not.toHaveProperty("role");
    expect(data).not.toHaveProperty("planSource");
    expect(sendVerificationEmail).toHaveBeenCalledOnce();
    expect(sendVerificationEmail.mock.calls[0][2]).toMatchObject({ therapist: true, invite: null });
    expect(keys()).toEqual(["register_submit", "register_pending_therapist"]);
  });
  it("mantém a mesma proteção: sem conta utilizável, mesmos limites e honeypot", async () => {
    fallbackGuard.mockRejectedValueOnce(new PublicFormError(429, "rate_limited"));
    expect((await post({ perfil: "terapeuta", "turnstile-fallback": true })).status).toBe(429);
    fallbackGuard.mockRejectedValueOnce(new PublicFormError(403, "verification_required"));
    expect((await post({ perfil: "terapeuta", "turnstile-fallback": true, website: "x" })).status).toBe(403);
    expect(create).not.toHaveBeenCalled(); expect(sendVerificationEmail).not.toHaveBeenCalled();
  });
  it("com convite continua sem alternativa: a verificação humana é obrigatória", async () => {
    guard.mockRejectedValueOnce(new PublicFormError(403, "verification_required"));
    const r = await post({ perfil: "terapeuta", convite: "ABCD-EFGH", "turnstile-fallback": true });
    expect(r.status).toBe(403);
    expect(fallbackGuard).not.toHaveBeenCalled(); expect(create).not.toHaveBeenCalled();
  });
  it("com a alternativa desligada (rollback por variável) o terapeuta volta a precisar do token", async () => {
    vi.stubEnv("MINDWINK_SIGNUP_FALLBACK", "0");
    guard.mockRejectedValueOnce(new PublicFormError(403, "verification_required"));
    expect((await post({ perfil: "terapeuta", "turnstile-fallback": true })).status).toBe(403);
    expect(fallbackGuard).not.toHaveBeenCalled();
  });
  it("contas amigas (founder) e contas ativas nunca são tocadas", async () => {
    for (const existing of [
      { id: "f", planSource: "founder", role: "THERAPIST", emailVerificationExpiresAt: null },
      { id: "n", planSource: null, role: "THERAPIST", emailVerificationExpiresAt: null },
    ]) {
      findUnique.mockResolvedValueOnce({ passwordHash: "hash", ...existing });
      expect((await post({ perfil: "terapeuta", "turnstile-fallback": true })).status).toBe(409);
    }
    expect(create).not.toHaveBeenCalled(); expect(sendVerificationEmail).not.toHaveBeenCalled();
  });
});
