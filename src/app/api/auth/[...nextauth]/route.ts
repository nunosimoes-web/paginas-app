import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";

type Context = { params: Promise<{ nextauth: string[] }> };

const handler = NextAuth(authOptions) as (req: NextRequest, ctx: Context) => Promise<Response>;

/**
 * The credentials callback only exists as POST. NextAuth answers a GET there with a 500
 * ("Callback for provider type credentials not supported"), which scanners and prefetches
 * hit every day. A plain 405 says what is wrong and is not counted as a server error.
 */
export function GET(req: NextRequest, ctx: Context) {
  if (new URL(req.url).pathname.endsWith("/callback/credentials")) {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  return handler(req, ctx);
}

export { handler as POST };
