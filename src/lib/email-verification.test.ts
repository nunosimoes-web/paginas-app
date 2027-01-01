import { afterEach, expect, it, vi } from "vitest";
import { sendVerificationEmail, validVerificationToken } from "./email-verification";
import { parseEntry } from "./entry";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it.each([
  { locale: "pt-PT", path: "/login", environment: "production", authUrl: "http://localhost:3000", origin: "https://mindwink.cognixhub.com" },
  { locale: "en", path: "/en/login", environment: "production", authUrl: "https://preview.example.invalid", origin: "https://mindwink.cognixhub.com" },
  { locale: "en", path: "/en/login", environment: "development", authUrl: "http://localhost:3109", origin: "http://localhost:3109" },
])("renders the verification link for $locale on $origin", async ({ locale, path, environment, authUrl, origin }) => {
  vi.stubEnv("NODE_ENV", environment);
  vi.stubEnv("NEXTAUTH_URL", authUrl);
  vi.stubEnv("NEXTAUTH_SECRET", "synthetic-signing-secret");
  vi.stubEnv("RESEND_API_KEY", "synthetic-mail-key");
  vi.stubEnv("EMAIL_FROM", "Mindwink <hello@mindwink.cognixhub.com>");
  vi.stubEnv("EMAIL_REPLY_TO", "wrong@example.invalid");
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 201 }));
  vi.stubGlobal("fetch", send);

  const user = { id: "pending-user", email: "pending@example.invalid", locale };
  const expiry = new Date(Date.now() + 86_400_000);
  await sendVerificationEmail(user, expiry, parseEntry({ perfil: "terapeuta" }));

  const [endpoint, request] = send.mock.calls[0];
  expect(endpoint).toBe("https://api.resend.com/emails");
  const message = JSON.parse(String(request?.body));
  expect(message).toMatchObject({
    from: "Mindwink <hello@mindwink.cognixhub.com>",
    to: user.email,
    reply_to: "hello@mindwink.cognixhub.com",
  });
  const href = message.html.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
  expect(message.text).toContain(href);
  const link = new URL(href);
  expect(link.origin).toBe(origin);
  expect(link.pathname).toBe(path);
  expect(link.searchParams.get("verify")).toBe("1");
  expect(link.searchParams.get("perfil")).toBe("terapeuta");
  const token = link.hash.slice(1);
  expect(validVerificationToken(user.id, expiry, token, new Date())).toBe(true);
  expect(validVerificationToken("another-user", expiry, token, new Date())).toBe(false);
  expect(validVerificationToken(user.id, expiry, token, expiry)).toBe(false);
});
