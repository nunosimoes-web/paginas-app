import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/password";
import { Prisma } from "@prisma/client";
import { guardPublicForm, guardRegisterFallback, readPublicBody, PublicFormError } from "@/lib/public-form-security";
import { EMAIL_VERIFICATION_TTL_MS, sendVerificationEmail } from "@/lib/email-verification";
import { parseEntry } from "@/lib/entry";

const emailTaken = () => NextResponse.json({ error: "email_taken" }, { status: 409 });

/** The visitor's browser never produced a human-check token and says so. */
function isFallbackRequest(json: Record<string, unknown>) {
  return json["turnstile-fallback"] === true && !json["cf-turnstile-response"];
}

export async function POST(request: Request) {
  let json: Record<string, unknown>;
  try {
    json = await readPublicBody(request, "json");
  } catch (error) {
    return NextResponse.json({ error: "bad_request" }, { status: error instanceof PublicFormError ? error.status : 400 });
  }

  const parsed = registerSchema.safeParse(json);
  if (!parsed.success) {
    const weakPassword = parsed.error.issues.some(
      (i) => i.path[0] === "password",
    );
    return NextResponse.json(
      { error: weakPassword ? "weak_password" : "bad_request" },
      { status: 400 },
    );
  }

  const fallback = isFallbackRequest(json);
  try { await (fallback ? guardRegisterFallback(request, json) : guardPublicForm(request, json, "register")); }
  catch (error) { return NextResponse.json({ error: error instanceof PublicFormError ? error.code : "temporarily_unavailable" }, { status: error instanceof PublicFormError ? error.status : 503 }); }

  const { email, password, displayName, locale } = parsed.data;

  if (fallback) return registerPending(json, parsed.data);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return emailTaken();
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.create({
    data: {
      email,
      passwordHash,
      ...parsed.data.origin,
      displayName: displayName ? displayName : null,
      // O idioma do registo decide o idioma do email diário.
      ...(locale ? { locale } : {}),
      // Só recebe email depois de o escolher, no onboarding.
      emailDaily: false,
    },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}

/**
 * Fallback path: no human-check token. The account is created PENDING (emailVerificationExpiresAt set)
 * and auth.ts refuses to sign it in until the emailed link is used. An existing account is never
 * touched unless it is itself a pending fallback account and the same password is sent (resend).
 * Founders (planSource "founder") and every other existing account answer email_taken.
 */
async function registerPending(json: Record<string, unknown>, data: ReturnType<typeof registerSchema.parse>) {
  const { email, password, displayName, locale } = data;
  let user = await prisma.user.findUnique({ where: { email } });
  const created = !user;
  const now = Date.now();
  const newExpiry = new Date(now + EMAIL_VERIFICATION_TTL_MS);
  if (user) {
    const expiresAt = user.emailVerificationExpiresAt;
    if (user.planSource !== null || !expiresAt || user.signupTurnstileOk !== false || !await verifyPassword(password, user.passwordHash)) return emailTaken();
    if (expiresAt.getTime() <= now) {
      await prisma.user.updateMany({
        where: { id: user.id, planSource: null, emailVerificationExpiresAt: expiresAt },
        data: { emailVerificationExpiresAt: newExpiry },
      });
      user = await prisma.user.findUnique({ where: { email } });
    }
  } else {
    try {
      user = await prisma.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          ...data.origin,
          displayName: displayName ? displayName : null,
          ...(locale ? { locale } : {}),
          emailDaily: false,
          emailVerificationExpiresAt: newExpiry,
          signupTurnstileOk: false,
        },
      });
      console.info("mindwink register turnstile_ok=0");
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return emailTaken();
      throw error;
    }
  }

  if (!user || user.planSource !== null || !user.emailVerificationExpiresAt) return emailTaken();
  try {
    await sendVerificationEmail(user, user.emailVerificationExpiresAt, parseEntry(json));
  } catch {
    // The account stays pending; the same registration can retry the delivery.
    console.error("Mindwink verification email could not be sent");
    return NextResponse.json({ error: "verification_email_unavailable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, verification: "email" }, { status: created ? 201 : 200 });
}
