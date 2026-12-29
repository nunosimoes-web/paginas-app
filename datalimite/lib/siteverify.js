// Shared by the package and subscription endpoints. Never log the body or a thrown message.
const known = new Set([
  "missing-input-secret", "invalid-input-secret", "missing-input-response", "invalid-input-response",
  "bad-request", "timeout-or-duplicate", "internal-error",
]);
const service = new Set(["missing-input-secret", "invalid-input-secret", "internal-error", "http-5xx", "transport-or-json"]);

export async function check(env, token, ip, action, fetchImpl) {
  if (!token || typeof token !== "string" || token.length > 2048) return { ok: false, reason: "sem-token" };
  function refused(codes) {
    console.warn({ event: "siteverify_failed", action, "error-codes": codes });
    if (codes.length === 1 && codes[0] === "timeout-or-duplicate") return { ok: false, reason: "refresh" };
    return { ok: false, reason: codes.every(code => service.has(code)) ? "config" : "falhou" };
  }
  if (!env.TURNSTILE_SECRET) return refused(["missing-input-secret"]);
  const fd = new FormData();
  fd.append("secret", env.TURNSTILE_SECRET);
  fd.append("response", token);
  if (ip) fd.append("remoteip", ip);
  try {
    const r = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: fd, signal: AbortSignal.timeout(8000),
    });
    if (r.status >= 500) return refused(["http-5xx"]);
    const j = await r.json();
    if (r.ok === false || j?.success !== true) {
      const codes = j?.["error-codes"];
      return refused(Array.isArray(codes) && codes.length
        ? codes.slice(0, 10).map(code => known.has(code) ? code : "unknown") : ["unknown"]);
    }
    if (j.action && j.action !== action) return refused(["wrong-action"]);
    return { ok: true };
  } catch {
    return refused(["transport-or-json"]);
  }
}
