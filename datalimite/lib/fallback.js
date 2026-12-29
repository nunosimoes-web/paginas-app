// Only the public alert and T05 can opt in. Never weaken a personal access link.
export async function fallback(env, request, b, now, form, email) {
  if (b.turnstile_unavailable !== true || b.ts !== "" || b.personal === true) return null;
  return hold(env, request, now, form, email);
}

export async function hold(env, request, now, form, email) {
  if (!env.TURNSTILE_SECRET) return 503;
  const ip = request?.headers?.get("cf-connecting-ip") || "unknown";
  const bytes = new TextEncoder().encode(env.TURNSTILE_SECRET + ":" + ip);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const key = Array.from(digest, v => v.toString(16).padStart(2, "0")).join("");
  const slot = Math.floor(now.getTime() / 900000);
  // One rolling counter per digest. An atomic update also caps concurrent attempts.
  const result = await env.DB.prepare(
    "INSERT INTO form_nt_quota (ip,slot,n) VALUES (?1,?2,1) ON CONFLICT(ip) DO UPDATE SET slot=?2,n=CASE WHEN slot=?2 THEN n+1 ELSE 1 END WHERE slot<?2 OR (slot=?2 AND n<2)"
  ).bind(key,slot).run();
  if (result.meta.changes !== 1) return 429;
  await env.DB.prepare(
    "INSERT INTO form_nt_receipts (form,email,locale,notice,received_at) VALUES (?1,?2,'pt-PT','[SEM TURNSTILE]',?3) ON CONFLICT(form,email) DO NOTHING"
  ).bind(form,email,now.toISOString()).run();
  return 202;
}
