import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/password";
import { Prisma, type User } from "@prisma/client";
import { guardPublicForm, guardRegisterFallback, takeVerificationQuota, readPublicBody, PublicFormError } from "@/lib/public-form-security";
import { EMAIL_VERIFICATION_TTL_MS, sendVerificationEmail } from "@/lib/email-verification";
import { emailSignupAllowed, parseEntry, THERAPIST_PROFILE } from "@/lib/entry";
import { countRegister } from "@/lib/register-metrics";

// Aggregate daily counters only (no email, IP or user agent). `qa` keeps marked tests out of the real totals.
async function emailTaken(qa: boolean) {
  await countRegister("register_reject_duplicate", qa);
  return NextResponse.json({ error: "email_taken" }, { status: 409 });
}

/** The visitor's browser never produced a human-check token and says so. */
function isFallbackRequest(json: Record<string, unknown>) {
  const token = json["cf-turnstile-response"];
  return json["turnstile-fallback"] === true && (token === undefined || token === "");
}

async function guardError(error: unknown, qa: boolean) {
  // 403 = the human check (or honeypot / origin) failed; anything else is a limit or an outage.
  await countRegister(error instanceof PublicFormError && error.status === 403 ? "register_reject_turnstile" : "register_reject_other", qa);
  return NextResponse.json({ error: error instanceof PublicFormError ? error.code : "temporarily_unavailable" },
    { status: error instanceof PublicFormError ? error.status : 503 });
}

export async function POST(request: Request) {
  const qa = request.headers.get("X-Mindwink-QA") === "1";
  let json: Record<string, unknown>;
  try {
    json = await readPublicBody(request, "json");
  } catch (error) {
    await countRegister("register_reject_validation", qa);
    return NextResponse.json({ error: "bad_request" }, { status: error instanceof PublicFormError ? error.status : 400 });
  }

  await countRegister("register_submit", qa);
  const kind = json.perfil === THERAPIST_PROFILE && json.convite === undefined ? "therapist" : "individual";
  const parsed = registerSchema.safeParse(json);
  if (!parsed.success) {
    await countRegister("register_reject_validation", qa);
    const weakPassword = parsed.error.issues.some(
      (i) => i.path[0] === "password",
    );
    return NextResponse.json(
      { error: weakPassword ? "weak_password" : "bad_request" },
      { status: 400 },
    );
  }

  const allowEmail = process.env.MINDWINK_SIGNUP_FALLBACK === "1" && emailSignupAllowed(json);
  const fallback = allowEmail && isFallbackRequest(json);
  try {
    if (fallback) await guardRegisterFallback(request, json);
    else await guardPublicForm(request, json, "register");
  } catch (error) { return guardError(error, qa); }

  const { email, password, displayName, locale } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (!allowEmail || !pendingIndividual(existing)) return emailTaken(qa);
    if (!fallback) {
      // A valid human-check token never confirms ownership of the mailbox.
      try { await takeVerificationQuota(request, json); }
      catch (error) { return guardError(error, qa); }
    }
  }
  if (fallback || existing) return registerPending(json, parsed.data, existing, { qa, kind });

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

  await countRegister(kind === "therapist" ? "register_created_therapist" : "register_created_individual", qa);
  return NextResponse.json({ ok: true }, { status: 201 });
}

function pendingIndividual(user: User) {
  return user.planSource === null && user.role === "INDIVIDUAL" &&
    user.signupTurnstileOk === false && !user.emailVerifiedAt && !!user.emailVerificationExpiresAt;
}

async function registerPending(json: Record<string, unknown>, data: ReturnType<typeof registerSchema.parse>, user: User | null, count: { qa: boolean; kind: "individual" | "therapist" }) {
  const { email, password, displayName, locale } = data;
  const created = !user;
  const now = Date.now();
  const newExpiry = new Date(now + EMAIL_VERIFICATION_TTL_MS);
  if (user) {
    const expiresAt = user.emailVerificationExpiresAt;
    if (!expiresAt || !await verifyPassword(password, user.passwordHash)) return emailTaken(count.qa);
    if (expiresAt.getTime() <= now) {
      const refreshed = await prisma.user.updateMany({
        where: {
          id: user.id, email, passwordHash: user.passwordHash, role: "INDIVIDUAL", planSource: null,
          signupTurnstileOk: false, emailVerifiedAt: null, emailVerificationExpiresAt: expiresAt,
        },
        data: { emailVerificationExpiresAt: newExpiry },
      });
      if (refreshed.count !== 1) return emailTaken(count.qa);
    }
    // Re-check the recipient and eligibility after the password check or expiry refresh.
    const current = await prisma.user.findUnique({ where: { email } });
    if (!current || current.id !== user.id || current.passwordHash !== user.passwordHash) return emailTaken(count.qa);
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
      await countRegister(count.kind === "therapist" ? "register_pending_therapist" : "register_pending_individual", count.qa);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return emailTaken(count.qa);
      throw error;
    }
  }

  if (!pendingIndividual(user) || !user.emailVerificationExpiresAt) return emailTaken(count.qa);
  try {
    await sendVerificationEmail(user, user.emailVerificationExpiresAt, parseEntry(json));
  } catch {
    // The account stays pending; the same registration can retry the delivery.
    console.error("Mindwink verification email could not be sent");
    return NextResponse.json({ error: "verification_email_unavailable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, verification: "email" }, { status: created ? 201 : 200 });
}
