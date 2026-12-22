// =============================================================================
//  POST /api/terapeutas/interesse — pedido de acesso antecipado de terapeutas.
// -----------------------------------------------------------------------------
//  Turnstile + quotas (guardPublicForm). Guarda o pedido e avisa a equipa pela
//  rota interna de suporte. Responde por email, em texto simples, só à pessoa
//  que fez o pedido. Se o email já pertence a uma conta (amigos incluídos) ou
//  a um pedido anterior, não escreve nada de novo e a resposta é igual, para
//  não revelar quem tem conta.
// =============================================================================

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { guardPublicForm, readPublicBody, PublicFormError, privateDigest } from "@/lib/public-form-security";
import { acknowledgement, CONSENT_VERSION, consentText, therapistInterestSchema } from "@/lib/therapist-interest";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let data: Record<string, unknown>;
  let parsed: ReturnType<typeof therapistInterestSchema.safeParse>;
  try {
    data = await readPublicBody(request, "form");
    parsed = therapistInterestSchema.safeParse(data);
    if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    await guardPublicForm(request, data, "therapist_interest");
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof PublicFormError ? error.code : "temporarily_unavailable" },
      { status: error instanceof PublicFormError ? error.status : 503 },
    );
  }

  const input = parsed.data;
  const locale = input.locale === "en" ? "en" : "pt-PT";
  const base = (process.env.NEXTAUTH_URL || new URL(request.url).origin).replace(/\/$/, "");
  const redirectTo = `${base}${locale === "en" ? "/en" : ""}/terapeutas/obrigado`;
  const respond = () => request.headers.get("accept")?.includes("application/json")
    ? NextResponse.json({ ok: true, redirectTo }) : NextResponse.redirect(redirectTo, 303);

  let created: { id: string } | null = null;
  try {
    // Guarda de exclusão: conta existente (amigos incluídos) ou pedido anterior → nada de novo.
    const account = await prisma.user.findFirst({
      where: { email: { equals: input.email, mode: "insensitive" } },
      select: { id: true },
    });
    if (account) return respond();
    const previous = await prisma.therapistInterest.findUnique({ where: { email: input.email }, select: { id: true } });
    if (previous) return respond();
    created = await prisma.therapistInterest.create({
      data: {
        email: input.email,
        name: input.name,
        profession: input.profession,
        orderNumber: input.orderNumber || null,
        practice: input.practice,
        locale,
        source: input.src || null,
        consentText: `${CONSENT_VERSION}: ${consentText[locale]}`,
      },
      select: { id: true },
    });
  } catch (error) {
    // Pedido simultâneo do mesmo email (chave única): trata-se como duplicado.
    if (typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002") return respond();
    return NextResponse.json({ error: "temporarily_unavailable" }, { status: 503 });
  }

  const key = privateDigest("therapist-interest", input.email);
  // Aviso à equipa: só pela rota interna existente (a mesma do suporte).
  try {
    const to = process.env.SUPPORT_EMAIL || process.env.REPORT_EMAIL || "nuno.simoes@paginasemetaforas.pt";
    await sendEmail({
      to,
      replyTo: input.email,
      subject: "Mindwink — pedido de acesso de terapeuta",
      idempotencyKey: `therapist-interest-notify:${key}`,
      text: [
        "Novo pedido de acesso antecipado (terapeutas).",
        `Nome: ${input.name}`,
        `Profissão: ${input.profession}`,
        `Cédula: ${input.orderNumber || "(não indicada)"}`,
        `Email: ${input.email}`,
        `Prática: ${input.practice}`,
        `Idioma: ${locale}`,
        `Origem: ${input.src || "(direta)"}`,
      ].join("\n"),
    });
  } catch {
    console.error("therapist-interest: internal notification failed", created.id);
  }
  // Resposta transacional ao próprio pedido, em texto simples, só marca Mindwink.
  try {
    const ack = acknowledgement(locale, input.name);
    await sendEmail({
      to: input.email,
      subject: ack.subject,
      text: ack.text,
      idempotencyKey: `therapist-interest-ack:${key}`,
    });
    await prisma.therapistInterest.update({ where: { id: created.id }, data: { ackSentAt: new Date() } });
  } catch {
    console.error("therapist-interest: acknowledgement failed", created.id);
  }
  return respond();
}
