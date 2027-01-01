import { describe, expect, it, vi } from "vitest";

const handler = vi.hoisted(() => vi.fn(async () => new Response("next-auth", { status: 200 })));
vi.mock("next-auth", () => ({ default: () => handler }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));

const route = await import("./route");
const ctx = { params: Promise.resolve({ nextauth: ["callback", "credentials"] }) } as never;

describe("/api/auth/[...nextauth]", () => {
  it("GET /callback/credentials devolve 405 com Allow: POST, não 500, e nem chega ao NextAuth", async () => {
    const r = await route.GET(new Request("https://mindwink.cognixhub.com/api/auth/callback/credentials") as never, ctx);
    expect(r.status).toBe(405);
    expect(r.headers.get("Allow")).toBe("POST");
    expect(handler).not.toHaveBeenCalled();
  });
  it("também com query string", async () => {
    const r = await route.GET(new Request("https://mindwink.cognixhub.com/api/auth/callback/credentials?x=1") as never, ctx);
    expect(r.status).toBe(405);
  });
  it("o resto do NextAuth fica igual: GET /session e POST do callback passam ao handler", async () => {
    expect((await route.GET(new Request("https://mindwink.cognixhub.com/api/auth/session") as never, ctx)).status).toBe(200);
    expect(handler).toHaveBeenCalledOnce();
    expect(route.POST).toBe(handler);
  });
});
