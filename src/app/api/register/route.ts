import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/password";
import { guardPublicForm, readPublicBody, PublicFormError } from "@/lib/public-form-security";

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await readPublicBody(request, "json");
  } catch (error) {
    return NextResponse.json({ error: "bad_request" }, { status: error instanceof PublicFormError ? error.status : 400 });
  }

  // The pending path cannot create a user, authenticate, join a list or retain a password.
  const input = json as Record<string, unknown>;
  if (input?.turnstile_unavailable === true && input["cf-turnstile-response"] === "") {
    const contact = registerSchema.pick({ email: true, locale: true }).safeParse(input);
    if (!contact.success || contact.data.email.length > 200) return NextResponse.json({error:"bad_request"}, {status:400});
    try {
      await guardPublicForm(request, input, "register");
      const {email, locale} = contact.data;
      await prisma.$executeRaw`INSERT INTO "PendingRegistration" ("email","locale","notice")
        SELECT ${email},${locale ?? "pt-PT"},'[SEM TURNSTILE]'
        WHERE NOT EXISTS (SELECT 1 FROM "User" WHERE lower("email") = ${email})
        ON CONFLICT ("email") DO NOTHING`;
      return NextResponse.json({ok:true, unverified:true, registered:false}, {status:202});
    } catch (error) {
      return NextResponse.json({error:"temporarily_unavailable"}, {status:error instanceof PublicFormError ? error.status : 503});
    }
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

  try { await guardPublicForm(request, json as Record<string, unknown>, "register"); }
  catch (error) { return NextResponse.json({ error: error instanceof PublicFormError ? error.code : "temporarily_unavailable" }, { status: error instanceof PublicFormError ? error.status : 503 }); }

  const { email, password, displayName, locale } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "email_taken" }, { status: 409 });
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
