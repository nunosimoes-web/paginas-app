import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  output: "standalone",
  // Garante que o cliente Prisma gerado entra no bundle standalone.
  outputFileTracingIncludes: {
    "*": ["./node_modules/.prisma/client/**/*"],
  },
  // Ficha para colegas (public/colegas): ativo público sem ligação a partir do site; fora dos motores de pesquisa.
  async headers() {
    return [{ source: "/colegas/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default withNextIntl(nextConfig);
