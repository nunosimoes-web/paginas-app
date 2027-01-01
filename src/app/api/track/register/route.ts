// =============================================================================
//  POST /api/track/register — conta uma vista do formulário de registo.
// -----------------------------------------------------------------------------
//  Mesmo domínio (não depende de metrics.cognixhub.com), sem cookies, sem
//  utilizador, IP nem user-agent guardados. Só incrementa um contador diário
//  agregado. Com sessão (inclui as contas amigas) não conta. Responde sempre 204.
// =============================================================================

import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { countRegister } from "@/lib/register-metrics";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const event = request.headers.get("X-Register-Event");
    if (event !== "view" && event !== "view_therapist") return new Response(null, { status: 204 });
    if (await getServerSession(authOptions)) return new Response(null, { status: 204 });
    await countRegister(event === "view" ? "register_view" : "register_view_therapist", request.headers.get("X-Mindwink-QA") === "1");
  } catch {
    // contar nunca bloqueia a página
  }
  return new Response(null, { status: 204 });
}
