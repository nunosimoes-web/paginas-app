// Smoke E2E (HTTP) do caminho feliz — corre contra o servidor local.
// Executar com `node scripts/test-http-isolated.mjs`, que inicia a app,
// PostgreSQL em memória e um capturador de email antes dos testes.
import { describe, it, expect } from "vitest";

const BASE = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const ORIGIN = process.env.SMOKE_FORM_ORIGIN ?? BASE;
const MAIL = process.env.SMOKE_MAIL_URL;
const challenge = (suffix: string) => `${process.env.SMOKE_TURNSTILE_TOKEN ?? ""}-${suffix}`;

class Jar {
  private cookies = new Map<string, string>();
  store(res: Response) {
    const setCookie = res.headers.getSetCookie?.() ?? [];
    for (const c of setCookie) {
      const pair = c.split(";")[0];
      const idx = pair.indexOf("=");
      if (idx > 0)
        this.cookies.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
    }
  }
  header() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
}

async function login(jar: Jar, email: string, password: string, verificationToken = "") {
  const csrfRes = await fetch(BASE + "/api/auth/csrf");
  jar.store(csrfRes);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
  const loginRes = await fetch(BASE + "/api/auth/callback/credentials", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: jar.header(),
    },
    body: new URLSearchParams({ csrfToken, email, password, json: "true", verificationToken }),
    redirect: "manual",
  });
  jar.store(loginRes);
  const sessionRes = await fetch(BASE + "/api/auth/session", { headers: { Cookie: jar.header() } });
  return await sessionRes.json() as { user?: { email?: string; id?: string } };
}

async function serverUp(): Promise<boolean> {
  try {
    const r = await fetch(BASE + "/", { redirect: "manual" });
    return r.status > 0 && r.status < 500;
  } catch {
    return false;
  }
}

const up = Boolean(MAIL) && await serverUp();
if (process.env.SMOKE_BASE_URL && !up) throw new Error("Explicit smoke server or local mail catcher is unavailable");

describe.skipIf(!up)("smoke: caminho feliz", () => {
  const email = `smoke_${Date.now()}@example.invalid`;
  const password = "paginas-smoke-123";
  const jar = new Jar();

  it("a landing responde em pt-PT e en", async () => {
    const pt = await fetch(BASE + "/", { redirect: "manual" });
    const en = await fetch(BASE + "/en", { redirect: "manual" });
    expect(pt.status).toBe(200);
    expect(en.status).toBe(200);
  });

  it("regista uma conta nova", async () => {
    const res = await fetch(BASE + "/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ email, password, displayName: "Smoke", "cf-turnstile-response": challenge("register") }),
    });
    expect(res.status).toBe(201);
    console.log("POST /api/register → HTTP 201");
  });

  it("recusa registo duplicado", async () => {
    const res = await fetch(BASE + "/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ email, password: "different-pending-password", "cf-turnstile-response": challenge("duplicate") }),
    });
    expect(res.status).toBe(409);
  });

  it("blocks early sign-in and opens the rendered verification link", async () => {
    expect((await login(new Jar(), email, password)).user).toBeUndefined();
    const inbox = await fetch(`${MAIL}/?to=${encodeURIComponent(email)}`);
    const messages = await inbox.json() as Array<{ html: string; text: string; from: string; reply_to: string; subject: string }>;
    expect(messages).toHaveLength(1);
    const [message] = messages;
    expect(message.from).toBe("Mindwink <hello@mindwink.cognixhub.com>");
    expect(message.reply_to).toBe("hello@mindwink.cognixhub.com");
    const href = message.html.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
    expect(href).toBeTruthy();
    expect(message.text).toContain(href);
    const link = new URL(href!);
    expect(link.origin).toBe(process.env.SMOKE_EXPECT_LINK_ORIGIN);
    console.log(`Local catcher → 1 HTML/text message; rendered origin ${link.origin}; sign-in without link blocked`);

    // The production-build fixture checks the canonical origin above, then
    // uses the identical link path, query and fragment on the local server.
    const page = await fetch(new URL(link.pathname + link.search, BASE), { redirect: "manual" });
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(html).toContain("Confirmar email e entrar");
    expect(html).toMatch(/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/);
    expect(html).not.toContain("Gymboree");
    const token = link.hash.slice(1);
    expect((await login(new Jar(), email, "wrong-password", token)).user).toBeUndefined();
    expect((await login(new Jar(), email, password, "a".repeat(64))).user).toBeUndefined();
    const session = await login(jar, email, password, token);
    expect(session.user?.email).toBe(email);
    expect(session.user?.id).toBeTruthy();
    expect((await login(new Jar(), email, password)).user?.id).toBe(session.user?.id);
    console.log("GET /login?verify=1 → HTTP 200, noindex; wrong password/token blocked; valid link → authenticated session");
  });

  it("inicia sessão por credenciais", async () => {
    const signedIn = await login(new Jar(), email, password);
    expect(signedIn.user?.email).toBe(email);
    expect(signedIn.user?.id).toBeTruthy();
  });

  it("lets a legacy founder sign in and hides prices, upsell and signup mail", async () => {
    const email = "smoke_founder@example.invalid";
    const password = "founder-synthetic-pass";
    const founder = new Jar();
    expect((await login(founder, email, password)).user?.email).toBe(email);
    const attempted = await fetch(BASE + "/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ email, password, "cf-turnstile-response": challenge("founder") }),
    });
    expect(attempted.status).toBe(409);
    const response = await fetch(BASE + "/precos", {
      headers: { Cookie: founder.header() }, redirect: "manual",
    });
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).not.toMatch(/>\s*(?:4,99|39\s*€|Assinar)(?=\s|<)/u);
    const mailbox = await fetch(`${MAIL}/?to=${encodeURIComponent(email)}`);
    expect(await mailbox.json()).toEqual([]);
    console.log("Synthetic founder → credentials accepted, registration HTTP 409, pricing route HTTP 200 with no prices or subscribe action, zero messages");
  });

  it("acede a rota protegida quando autenticado", async () => {
    const res = await fetch(BASE + "/onboarding", {
      headers: { Cookie: jar.header() },
      redirect: "manual",
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Vamos conhecer-te");
    console.log("First authenticated screen /onboarding → HTTP 200, Vamos conhecer-te");
  });

  it("shows both approved Plus prices to the verified non-founder", async () => {
    const response = await fetch(BASE + "/precos", { headers: { Cookie: jar.header() }, redirect: "manual" });
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("4,99");
    expect(html).toContain("39 €");
    console.log("Verified non-founder /precos → HTTP 200, EUR 4.99/month and EUR 39/year");
  });

  it("um utilizador sem onboarding é encaminhado a partir de /today", async () => {
    const res = await fetch(BASE + "/today", {
      headers: { Cookie: jar.header() },
      redirect: "manual",
    });
    expect(res.status).toBe(307);
    expect(res.headers.get("location") ?? "").toContain("/onboarding");
  });

  it("rotas protegidas redirecionam visitantes anónimos", async () => {
    const res = await fetch(BASE + "/onboarding", { redirect: "manual" });
    expect(res.status).toBe(307);
    expect(res.headers.get("location") ?? "").toContain("/login");
  });
});
