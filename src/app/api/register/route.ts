import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { hashPassword, verifyPassword } from "@/lib/password";
import { guardPublicForm, readPublicBody, PublicFormError } from "@/lib/public-form-security";
import { EMAIL_VERIFICATION_TTL_MS, sendVerificationEmail } from "@/lib/email-verification";
import { parseEntry } from "@/lib/entry";

const emailTaken = () => NextResponse.json({ error: "email_taken" }, { status: 409 });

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

  try { await guardPublicForm(request, json, "register"); }
  catch (error) { return NextResponse.json({ error: error instanceof PublicFormError ? error.code : "temporarily_unavailable" }, { status: error instanceof PublicFormError ? error.status : 503 }); }

  const { email, password, displayName, locale } = parsed.data;

  let user = await prisma.user.findUnique({ where: { email } });
  const created = !user;
  const now = Date.now();
  const newExpiry = new Date(now + EMAIL_VERIFICATION_TTL_MS);
  if (user) {
    const expiresAt = user.emailVerificationExpiresAt;
    if (user.planSource !== null || !expiresAt || !await verifyPassword(password, user.passwordHash)) return emailTaken();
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
          ...parsed.data.origin,
          displayName: displayName || null,
          ...(locale ? { locale } : {}),
          emailDaily: false,
          emailVerificationExpiresAt: newExpiry,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return emailTaken();
      throw error;
    }
  }

  if (!user || user.planSource !== null || !user.emailVerificationExpiresAt) return emailTaken();
  try {
    await sendVerificationEmail(user, user.emailVerificationExpiresAt, parseEntry(json));
  } catch {
    // Keep the account pending. The same registration can retry delivery.
    console.error("Mindwink verification email could not be sent");
    return NextResponse.json({ error: "verification_email_unavailable" }, { status: 503 });
  }

  return NextResponse.json({ ok: true }, { status: created ? 201 : 200 });
}
