import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/password";
import { Prisma, type User } from "@prisma/client";
import { guardPublicForm, guardRegisterFallback, takeVerificationQuota, readPublicBody, PublicFormError } from "@/lib/public-form-security";
import { EMAIL_VERIFICATION_TTL_MS, sendVerificationEmail } from "@/lib/email-verification";
import { individualSignup, parseEntry } from "@/lib/entry";

const emailTaken = () => NextResponse.json({ error: "email_taken" }, { status: 409 });

/** The visitor's browser never produced a human-check token and says so. */
function isFallbackRequest(json: Record<string, unknown>) {
  const token = json["cf-turnstile-response"];
  return json["turnstile-fallback"] === true && (token === undefined || token === "");
}

function guardError(error: unknown) {
  return NextResponse.json({ error: error instanceof PublicFormError ? error.code : "temporarily_unavailable" },
    { status: error instanceof PublicFormError ? error.status : 503 });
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

  const allowEmail = process.env.MINDWINK_SIGNUP_FALLBACK === "1" && individualSignup(json);
  const fallback = allowEmail && isFallbackRequest(json);
  try {
    if (fallback) await guardRegisterFallback(request, json);
    else await guardPublicForm(request, json, "register");
  } catch (error) { return guardError(error); }

  const { email, password, displayName, locale } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (!allowEmail || !pendingIndividual(existing)) return emailTaken();
    if (!fallback) {
      // A valid human-check token never confirms ownership of the mailbox.
      try { await takeVerificationQuota(request, json); }
      catch (error) { return guardError(error); }
    }
  }
  if (fallback || existing) return registerPending(json, parsed.data, existing);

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

function pendingIndividual(user: User) {
  return user.planSource === null && user.role === "INDIVIDUAL" &&
    user.signupTurnstileOk === false && !user.emailVerifiedAt && !!user.emailVerificationExpiresAt;
}

async function registerPending(json: Record<string, unknown>, data: ReturnType<typeof registerSchema.parse>, user: User | null) {
  const { email, password, displayName, locale } = data;
  const created = !user;
  const now = Date.now();
  const newExpiry = new Date(now + EMAIL_VERIFICATION_TTL_MS);
  if (user) {
    const expiresAt = user.emailVerificationExpiresAt;
    if (!expiresAt || !await verifyPassword(password, user.passwordHash)) return emailTaken();
    if (expiresAt.getTime() <= now) {
      const refreshed = await prisma.user.updateMany({
        where: {
          id: user.id, email, passwordHash: user.passwordHash, role: "INDIVIDUAL", planSource: null,
          signupTurnstileOk: false, emailVerifiedAt: null, emailVerificationExpiresAt: expiresAt,
        },
        data: { emailVerificationExpiresAt: newExpiry },
      });
      if (refreshed.count !== 1) return emailTaken();
    }
    // Re-check the recipient and eligibility after the password check or expiry refresh.
    const current = await prisma.user.findUnique({ where: { email } });
    if (!current || current.id !== user.id || current.passwordHash !== user.passwordHash) return emailTaken();
    user = current;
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

  if (!pendingIndividual(user) || !user.emailVerificationExpiresAt) return emailTaken();
  try {
    await sendVerificationEmail(user, user.emailVerificationExpiresAt, parseEntry(json));
  } catch {
    // The account stays pending; the same registration can retry the delivery.
    console.error("Mindwink verification email could not be sent");
    return NextResponse.json({ error: "verification_email_unavailable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, verification: "email" }, { status: created ? 201 : 200 });
}
