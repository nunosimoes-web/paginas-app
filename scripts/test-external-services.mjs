// Test-process preload only. No product flag or production bypass.
// Refuse external fetches; simulate only Turnstile for synthetic smoke tokens.
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (url.href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    const form = new URLSearchParams(init?.body);
    const accepted = form.get('secret') === 'synthetic-turnstile' && /^synthetic-smoke-[a-z0-9-]+$/.test(form.get('response') ?? '');
    return Response.json({ success: accepted, hostname: 'smoke.example.invalid', action: 'register' });
  }
  if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return originalFetch(input, init);
  throw new Error('External fetch is forbidden in the isolated HTTP smoke');
};
