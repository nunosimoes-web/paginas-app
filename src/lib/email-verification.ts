import { timingSafeEqual } from "node:crypto";
import { sendEmail } from "./email";
import { entryQuery, type Entry } from "./entry";
import { privateDigest } from "./public-form-security";
import { CANONICAL_URL } from "./site";

export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const REPLY_TO = "hello@mindwink.cognixhub.com";

function verificationToken(userId: string, expiresAt: Date) {
  return privateDigest("register:verify-email", `${userId}:${expiresAt.getTime()}`);
}

export function validVerificationToken(userId: string, expiresAt: Date, token: string | undefined, now: Date) {
  if (expiresAt <= now || !token || !/^[a-f0-9]{64}$/.test(token)) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(verificationToken(userId, expiresAt)));
}

const COPY = {
  "pt-PT": {
    action: "Confirmar o email",
    instruction: "Abre este link e entra com o email e a palavra-passe que escolheste. Se o prazo de 24 horas tiver terminado, volta ao registo para pedir outro link.",
    ignore: "Se não criaste uma conta no Mindwink, podes ignorar esta mensagem.",
  },
  en: {
    action: "Verify your email",
    instruction: "Open this link and sign in with the email and password you chose. If the 24-hour window has ended, return to sign-up to request another link.",
    ignore: "If you didn’t create a Mindwink account, you can ignore this message.",
  },
};

function verificationOrigin() {
  const configured = process.env.NEXTAUTH_URL;
  if (process.env.NODE_ENV === "development" && configured && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/?$/.test(configured)) {
    return configured;
  }
  return CANONICAL_URL;
}

export async function sendVerificationEmail(user: { id: string; email: string; locale: string }, expiresAt: Date, entry: Entry) {
  // This message needs a sender on the approved domain before we accept signup.
  const from = process.env.EMAIL_FROM?.trim();
  if (from !== REPLY_TO && !from?.endsWith(` <${REPLY_TO}>`)) throw new Error("Mindwink verification sender is not configured");
  const locale = user.locale === "en" ? "en" : "pt-PT";
  const link = new URL(locale === "en" ? "/en/login" : "/login", verificationOrigin());
  link.search = new URLSearchParams({ verify: "1", ...entryQuery(entry) }).toString();
  // Fragments stay out of server access logs and HTTP referrers.
  link.hash = verificationToken(user.id, expiresAt);
  const c = COPY[locale];
  await sendEmail({
    to: user.email,
    subject: `${c.action} · Mindwink`,
    replyTo: REPLY_TO,
    html: `<html lang="${locale}"><body><h1>${c.action}</h1><p>${c.instruction}</p><p><a href="${link.href.replaceAll("&", "&amp;")}">${c.action}</a></p><p>${c.ignore}</p></body></html>`,
    text: `${c.action}\n\n${c.instruction}\n\n${link.href}\n\n${c.ignore}`,
    signal: AbortSignal.timeout(10_000),
  });
}
