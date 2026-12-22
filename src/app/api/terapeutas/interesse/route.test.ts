import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  $queryRaw: vi.fn(), $executeRaw: vi.fn(),
  user: { findFirst: vi.fn() },
  therapistInterest: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
}));
const mail = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/email", () => ({ sendEmail: mail }));
import { POST } from "./route";

const host = "https://mindwink.cognixhub.com";
const valid = {
  name: "Ana Teste", profession: "psicologo", orderNumber: "12345", email: "Ana+teste@Example.org",
  practice: "ambos", consent: "on", locale: "pt-PT", src: "guia-terapeuta",
  "cf-turnstile-response": "valid-token",
};
function request(values: Record<string, string> = {}, origin = host) {
  const body = new URLSearchParams({ ...valid, ...values });
  for (const [k, v] of Object.entries(values)) if (v === "__omit__") body.delete(k);
  return new Request(`${host}/api/terapeutas/interesse`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
  });
}
beforeEach(() => {
  vi.stubEnv("TURNSTILE_SECRET", "test-secret"); vi.stubEnv("TURNSTILE_HOSTNAMES", "mindwink.cognixhub.com");
  vi.stubEnv("NEXTAUTH_SECRET", "test-hmac-secret"); vi.stubEnv("NEXTAUTH_URL", host);
  vi.stubEnv("SUPPORT_EMAIL", "hello@mindwink.example");
  db.$queryRaw.mockReset().mockResolvedValue([{ count: 1 }]); db.$executeRaw.mockReset().mockResolvedValue(0);
  db.user.findFirst.mockReset().mockResolvedValue(null);
  db.therapistInterest.findUnique.mockReset().mockResolvedValue(null);
  db.therapistInterest.create.mockReset().mockResolvedValue({ id: "ti1" });
  db.therapistInterest.update.mockReset().mockResolvedValue({});
  mail.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response(JSON.stringify({ success: true, action: "therapist_interest", hostname: "mindwink.cognixhub.com" }))));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const nothingWritten = () => {
  expect(db.therapistInterest.create).not.toHaveBeenCalled(); expect(mail).not.toHaveBeenCalled();
};

describe("validação", () => {
  it.each([
    ["sem consentimento", { consent: "__omit__" }],
    ["consentimento recusado", { consent: "off" }],
    ["email inválido", { email: "nao-é-email" }],
    ["profissão desconhecida", { profession: "mago" }],
    ["modo de trabalho desconhecido", { practice: "lua" }],
    ["nome curto", { name: "A" }],
    ["cédula com símbolos", { orderNumber: "<script>" }],
    ["origem com maiúsculas", { src: "GUIA terapeuta" }],
  ])("recusa %s com 400 e não escreve nada", async (_n, values) => {
    expect((await POST(request(values))).status).toBe(400);
    nothingWritten();
  });
  it("aceita a cédula vazia (opcional)", async () => {
    expect((await POST(request({ orderNumber: "" }))).status).toBe(200);
    expect(db.therapistInterest.create.mock.calls[0][0].data.orderNumber).toBeNull();
  });
});

describe("Turnstile e proteções", () => {
  it("sem desafio: 403 antes de base de dados e email", async () => {
    expect((await POST(request({ "cf-turnstile-response": "" }))).status).toBe(403);
    nothingWritten(); expect(db.user.findFirst).not.toHaveBeenCalled();
  });
  it.each([
    { success: false },
    { success: true, action: "support", hostname: "mindwink.cognixhub.com" },
    { success: true, action: "therapist_interest", hostname: "localhost" },
  ])("resposta do Turnstile inválida %j: 403", async result => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify(result)));
    expect((await POST(request())).status).toBe(403); nothingWritten();
  });
  it("falha fechada se o Turnstile estiver em baixo", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error("offline"));
    expect((await POST(request())).status).toBe(503); nothingWritten();
  });
  it("recusa origem de outro site e o campo isco", async () => {
    expect((await POST(request({}, "https://attacker.example"))).status).toBe(403);
    expect((await POST(request({ website: "https://spam.example" }))).status).toBe(403); nothingWritten();
  });
  it("recusa quando passa a quota", async () => {
    db.$queryRaw.mockResolvedValue([]);
    expect((await POST(request())).status).toBe(429); nothingWritten();
  });
});

describe("pedido válido", () => {
  it("guarda com o consentimento e envia o aviso interno e a resposta em texto simples", async () => {
    const r = await POST(request());
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, redirectTo: `${host}/terapeutas/obrigado` });
    const data = db.therapistInterest.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ email: "ana+teste@example.org", profession: "psicologo", practice: "ambos", source: "guia-terapeuta" });
    expect(data.consentText).toContain("contacte por email");
    expect(mail).toHaveBeenCalledTimes(2);
    const [notify, ack] = mail.mock.calls.map(c => c[0]);
    expect(notify.to).toBe("hello@mindwink.example");
    expect(ack.to).toBe("ana+teste@example.org");
    expect(ack).not.toHaveProperty("html");
    expect(ack.text).toContain("Mindwink");
    for (const forbidden of ["Prospermelody", "Gymboree", "LeadShortcut", "http"]) expect(ack.text).not.toContain(forbidden);
    expect(ack.idempotencyKey).toMatch(/^therapist-interest-ack:/);
    expect(db.therapistInterest.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "ti1" } }));
  });
  it("em inglês redireciona para /en e responde em inglês", async () => {
    const r = await POST(request({ locale: "en" }));
    expect((await r.json()).redirectTo).toBe(`${host}/en/terapeutas/obrigado`);
    expect(mail.mock.calls[1][0].subject).toContain("We received");
  });
  it("falha do email não perde o pedido nem mostra erro", async () => {
    mail.mockRejectedValue(new Error("provider down")); vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(request())).status).toBe(200);
    expect(db.therapistInterest.create).toHaveBeenCalledTimes(1);
    expect(db.therapistInterest.update).not.toHaveBeenCalled();
  });
});

describe("guarda de exclusão", () => {
  it("conta existente (amigo ou outra): mesma resposta, nada escrito, nada enviado", async () => {
    db.user.findFirst.mockResolvedValue({ id: "founder1" });
    const r = await POST(request());
    expect(r.status).toBe(200); expect((await r.json()).redirectTo).toBe(`${host}/terapeutas/obrigado`);
    nothingWritten(); expect(db.therapistInterest.findUnique).not.toHaveBeenCalled();
    expect(db.user.findFirst.mock.calls[0][0].where.email).toEqual({ equals: "ana+teste@example.org", mode: "insensitive" });
  });
  it("pedido duplicado do mesmo email: não escreve nem envia segunda vez", async () => {
    expect((await POST(request({ "cf-turnstile-response": "t1" }))).status).toBe(200);
    expect(db.therapistInterest.create).toHaveBeenCalledTimes(1); expect(mail).toHaveBeenCalledTimes(2);
    db.therapistInterest.findUnique.mockResolvedValue({ id: "ti1" });
    expect((await POST(request({ "cf-turnstile-response": "t2" }))).status).toBe(200);
    expect(db.therapistInterest.create).toHaveBeenCalledTimes(1); expect(mail).toHaveBeenCalledTimes(2);
  });
  it("duas submissões em simultâneo: a chave única apanha a segunda sem erro nem email", async () => {
    db.therapistInterest.create.mockRejectedValue(Object.assign(new Error("unique"), { code: "P2002" }));
    expect((await POST(request())).status).toBe(200); expect(mail).not.toHaveBeenCalled();
  });
  it("erro de base de dados: 503, sem email", async () => {
    db.therapistInterest.create.mockRejectedValue(new Error("db down"));
    expect((await POST(request())).status).toBe(503); expect(mail).not.toHaveBeenCalled();
  });
});
