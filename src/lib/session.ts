import { getServerSession } from "next-auth/next";
import { redirect } from "@/i18n/navigation";
import { authOptions } from "./auth";
import { prisma } from "./prisma";
import { expirePioneer } from "./pioneers";

/** Utilizador da sessão atual (registo Prisma completo) ou null. */
export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  // «Terapeutas pioneiros»: o mês de Plus acaba aqui, sem esperar por um cron.
  // Para qualquer outra conta é só uma comparação em memória.
  return user ? expirePioneer(prisma, user) : user;
}

/** Exige sessão; caso contrário redireciona para o login (ciente do locale). */
export async function requireUser(locale: string) {
  const user = await getCurrentUser();
  if (!user) redirect({ href: "/login", locale });
  return user!;
}

/** Exige sessão E onboarding concluído. */
export async function requireOnboardedUser(locale: string) {
  const user = await requireUser(locale);
  if (!user.onboardedAt) redirect({ href: "/onboarding", locale });
  return user;
}
