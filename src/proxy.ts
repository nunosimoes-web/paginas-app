import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { isCanonicalDeploy } from "./lib/site";

// Next.js 16: o antigo "middleware" chama-se agora "proxy".
// Aqui trata apenas do encaminhamento por locale (next-intl).
// A proteção de rotas autenticadas é feita server-side nas próprias páginas.
const localeMiddleware = createMiddleware(routing);
// Guides declare their own language alternates. Do not advertise missing translations or redirect crawlers.
const guideMiddleware = createMiddleware({ ...routing, localeDetection: false, alternateLinks: false });

// Keep old email links usable, including their signed query parameters.
// API routes stay on both hosts so existing scheduled jobs keep working.
export default function proxy(request: NextRequest) {
  const response = route(request);
  // Prévias e cópias locais nunca se indexam, em nenhuma rota (o domínio canónico não muda).
  if (!isCanonicalDeploy()) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

function route(request: NextRequest): NextResponse {
  const host = request.headers.get("host")?.split(":")[0];
  if (host === "paginas.paginasemetaforas.pt" || host === "paginas.178.104.201.64.sslip.io") {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, "https://mindwink.cognixhub.com");
    return NextResponse.redirect(target, 307);
  }
  if (request.nextUrl.pathname === "/guias/indice") {
    const target = request.nextUrl.clone();
    target.pathname = "/guias";
    return NextResponse.redirect(target, 308);
  }
  if (request.nextUrl.pathname === "/guias") {
    const target = request.nextUrl.clone();
    target.pathname = "/pt-PT/guias/indice";
    return NextResponse.rewrite(target);
  }
  // Guides and the Portuguese-only /a-viver-fora declare no automatic language alternates.
  if (/^\/(en\/)?(guias\/|a-viver-fora\/?$)/.test(request.nextUrl.pathname)) return guideMiddleware(request);
  return localeMiddleware(request);
}

export const config = {
  // Corre em tudo exceto API, assets internos e ficheiros estáticos.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
