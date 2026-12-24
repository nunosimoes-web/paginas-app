// Mindwink: cabeçalhos de segurança e X-Powered-By desligado (auditoria de segurança 22/12/2026).
import { describe, it, expect } from "vitest";
import config, { securityHeaders } from "../next.config";

describe("next.config: cabeçalhos de segurança", () => {
  it("não anuncia a framework", () => {
    expect(config.poweredByHeader).toBe(false);
  });

  it("aplica HSTS, nosniff, X-Frame-Options, Referrer-Policy e Permissions-Policy a todas as rotas", async () => {
    const rules = await config.headers!();
    const all = rules.find((r) => r.source === "/:path*");
    expect(all).toBeDefined();
    const keys = Object.fromEntries(all!.headers.map((h) => [h.key, h.value]));
    expect(keys["Strict-Transport-Security"]).toMatch(/^max-age=\d{7,}/);
    expect(keys["X-Content-Type-Options"]).toBe("nosniff");
    expect(keys["X-Frame-Options"]).toBe("SAMEORIGIN");
    expect(keys["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(keys["Permissions-Policy"]).toContain("camera=()");
    expect(all!.headers).toEqual(securityHeaders);
  });
});
