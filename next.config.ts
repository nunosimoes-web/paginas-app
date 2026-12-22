import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

// Cabeçalhos de segurança em todas as respostas (auditoria de segurança 22/12/2026).
// Sem CSP por agora: exige inventário de scripts de terceiros (Stripe, analytics) antes de ativar.
export const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // Não anunciar a framework (X-Powered-By: Next.js).
  poweredByHeader: false,
  // Garante que o cliente Prisma gerado entra no bundle standalone.
  outputFileTracingIncludes: {
    "*": ["./node_modules/.prisma/client/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
