import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import { verifyPassword } from "./password";
import { validVerificationToken } from "./email-verification";

// Auth.js (NextAuth v4) — credenciais email/password, sessão por JWT.
// Sem adapter de BD: as credenciais exigem estratégia JWT e o User vive no
// nosso próprio modelo Prisma.
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: "/login", error: "/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        verificationToken: { label: "Verification token", type: "hidden" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) return null;

        const expiresAt = user.emailVerificationExpiresAt;
        if (user.planSource !== "founder" && expiresAt) {
          const now = new Date();
          if (!validVerificationToken(user.id, expiresAt, credentials.verificationToken, now)) return null;
          const confirmed = await prisma.user.updateMany({
            where: { id: user.id, planSource: null, emailVerificationExpiresAt: expiresAt, passwordHash: user.passwordHash },
            data: { emailVerificationExpiresAt: null, emailVerifiedAt: now },
          });
          if (confirmed.count !== 1) return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.displayName ?? undefined,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.uid = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.uid && session.user) {
        session.user.id = token.uid as string;
      }
      return session;
    },
  },
};
