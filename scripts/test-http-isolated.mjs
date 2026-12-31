// Run after npm run build. Creates only an in-memory PostgreSQL database and
// local processes. No env files, real services, email or production data.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { readFile, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:http';
import { hash } from 'bcryptjs';

const db = await PGlite.create();
const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0, maxConnections: 20 });
const messages = [];
const catcher = createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const message = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!/^smoke_[a-z0-9_]+@example\.invalid$/.test(message.to)) return res.writeHead(422).end();
    messages.push(message);
    return res.writeHead(201, { 'content-type': 'application/json' }).end('{"id":"local"}');
  }
  const recipient = new URL(req.url, 'http://localhost').searchParams.get('to');
  res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(messages.filter(message => message.to === recipient)));
});
let app;
try {
  for (const migration of (await readdir('prisma/migrations')).filter(n => /^\d/.test(n)).sort()) {
    await db.exec(await readFile(`prisma/migrations/${migration}/migration.sql`, 'utf8'));
  }
  await db.query(
    `INSERT INTO "User" ("id", "email", "passwordHash", "planSource", "plan", "onboardedAt")
     VALUES ('smoke-founder','smoke_founder@example.invalid',$1,'founder','PLUS',now())`,
    [await hash('founder-synthetic-pass', 10)],
  );
  const founderBefore = await db.query(`SELECT row_to_json(u) FROM "User" u WHERE id = 'smoke-founder'`);
  await server.start();
  catcher.listen(0, '127.0.0.1');
  await once(catcher, 'listening');
  const mailUrl = `http://127.0.0.1:${catcher.address().port}`;
  const dev = process.argv.includes('--dev');
  const port = process.env.SMOKE_PORT ?? '3109';
  const base = `http://localhost:${port}`;
  // Deliberately allowlist env values; never inherit external service credentials.
  const env = {
    PATH: process.env.PATH,
    TMPDIR: process.env.TMPDIR,
    NODE_ENV: dev ? 'development' : 'production',
    ...(dev ? { WATCHPACK_POLLING: 'true' } : {}),
    NEXT_TELEMETRY_DISABLED: '1',
    NEXTAUTH_URL: base,
    NEXTAUTH_SECRET: randomBytes(32).toString('hex'),
    DATABASE_URL: `postgresql://postgres@${server.getServerConn()}/postgres`,
    TURNSTILE_SECRET: 'synthetic-turnstile',
    TURNSTILE_HOSTNAMES: 'smoke.example.invalid',
    EMAIL_FROM: 'Mindwink <hello@mindwink.cognixhub.com>',
    EMAIL_REPLY_TO: 'hello@mindwink.cognixhub.com',
    RESEND_API_KEY: 'synthetic-no-network',
    SMOKE_MAIL_URL: mailUrl,
    NODE_OPTIONS: `--import=${resolve('scripts/test-external-services.mjs')}`,
  };
  const command = dev ? ['dev', '--webpack'] : ['start'];
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next', ...command, '--hostname', 'localhost', '--port', port], { env, stdio: 'inherit' });
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (app.exitCode !== null) throw new Error(`Local app exited: ${app.exitCode}`);
    try { if ((await fetch(base + '/robots.txt')).ok) { ready = true; break; } } catch { /* wait for startup only */ }
    await delay(100);
  }
  if (!ready) throw new Error('Local app did not become ready');
  const tests = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run'], {
    env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, CI: '1', SMOKE_BASE_URL: base, SMOKE_FORM_ORIGIN: 'https://smoke.example.invalid', SMOKE_TURNSTILE_TOKEN: 'synthetic-smoke', SMOKE_MAIL_URL: mailUrl, SMOKE_EXPECT_LINK_ORIGIN: dev ? base : 'https://mindwink.cognixhub.com' },
    stdio: 'inherit',
  });
  const [code] = await once(tests, 'exit');
  if (code !== 0) throw new Error(`Full test suite including HTTP failed: ${code}`);
  const founderAfter = await db.query(`SELECT row_to_json(u) FROM "User" u WHERE id = 'smoke-founder'`);
  if (JSON.stringify(founderBefore.rows) !== JSON.stringify(founderAfter.rows) ||
      messages.some(message => message.to === 'smoke_founder@example.invalid')) {
    throw new Error('Founder row or mailbox changed during HTTP smoke');
  }
  console.log('G5 isolated founder: row unchanged and zero verification emails');
  for (const [path, key] of [
    ['/precos', 'Para sempre, para todos.'],
    ['/en/precos', 'Forever, for everyone.'],
    ['/terapeutas', 'só fica ligada depois de marcar a autorização'],
    ['/en/terapeutas', 'only connected after ticking the permission box'],
    ['/convite/ABCD-EFGH', 'O teu terapeuta convidou-te'],
    ['/en/convite/ABCD-EFGH', 'Your therapist invited you'],
  ]) {
    const response = await fetch(base + path);
    const html = await response.text();
    const noindex = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(html) || /noindex/.test(response.headers.get('x-robots-tag') ?? '');
    if (response.status !== 200 || !html.includes(key) || !noindex) throw new Error(`G1 failed: ${path}; status=${response.status}; text=${html.includes(key)}; noindex=${noindex}`);
    const protectedBrandCount = (html.match(/Gymboree/gi) || []).length;
    if (protectedBrandCount !== 0) throw new Error(`Protected brand count increased: ${path}; count=${protectedBrandCount}; baseline=0`);
    console.log(`G1 ${path}: HTTP 200; key text present; noindex; Gymboree=${protectedBrandCount}`);
  }
  const unavailable = await fetch(base + '/api/stripe/checkout', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ plan: 'plus_month', locale: 'pt-PT' }),
  });
  if (unavailable.status !== 503 || (await unavailable.json()).error !== 'stripe_not_configured') {
    throw new Error('Checkout without credentials must fail closed');
  }
  console.log('G1 checkout: HTTP 503 stripe_not_configured without external credentials; mocked handler paths covered in Vitest');
  for (const path of ['/connect', '/en/connect', '/settings', '/en/settings']) {
    const response = await fetch(base + path, { redirect: 'manual' });
    if (response.status !== 307 || !response.headers.get('location')?.includes('/login')) throw new Error(`Protected page failed: ${path}`);
    console.log(`G1 ${path}: HTTP 307 to login for anonymous visitor`);
  }
  for (const [path, type] of [
    ['/manifest.webmanifest', 'application/manifest+json'],
    ['/apple-touch-icon.png', 'image/png'],
    ['/icon-192.png', 'image/png'],
    ['/icon-512.png', 'image/png'],
    ['/icon-maskable-512.png', 'image/png'],
  ]) {
    const response = await fetch(base + path, { redirect: 'manual' });
    if (response.status !== 200 || !(response.headers.get('content-type') ?? '').startsWith(type)) {
      throw new Error(`G1 failed: ${path}; status=${response.status}; type=${response.headers.get('content-type')}`);
    }
    console.log(`G1 ${path}: HTTP 200 ${type}`);
  }
  for (const [path, title] of [
    ['/', 'Mindwink — um minuto por dia, entre sessões de terapia'],
    ['/en', 'Mindwink — a minute a day, between therapy sessions'],
  ]) {
    const html = await (await fetch(base + path)).text();
    const ok = html.includes(`<title>${title}</title>`)
      && html.includes('rel="manifest" href="/manifest.webmanifest"')
      && /rel="apple-touch-icon" href="\/apple-touch-icon.png"/.test(html);
    if (!ok) throw new Error(`G1 failed: ${path}; descriptive title, manifest or apple-touch-icon link missing`);
    console.log(`G1 ${path}: title "${title}"; manifest and apple-touch-icon linked`);
  }
  for (const language of ["en", "pt-PT"]) {
    const guide = await fetch(base + "/guias/como-fazer-um-diario-de-emocoes", {
      redirect: "manual", headers: { "accept-language": language },
    });
    if (guide.status !== 200 || guide.headers.get("link")?.includes("/en/guias/")
      || !(await guide.text()).includes("Como fazer um diário de emoções?")) {
      throw new Error("Unexpected guide locale for " + language);
    }
    console.log("Guide PT 200 for " + language);
  }

  const pieces = await fetch(base + '/therapist/pecas', { redirect: 'manual' });
  if (pieces.status !== 307 || !pieces.headers.get('location')?.includes('/login')) throw new Error('Protected page failed: /therapist/pecas');
  console.log('G1 /therapist/pecas: HTTP 307 to login for anonymous visitor');
} finally {
  if (app && app.exitCode === null) {
    app.kill('SIGTERM');
    await once(app, 'exit');
  }
  if (catcher.listening) await new Promise(resolve => catcher.close(resolve));
  await server.stop();
  await db.close();
}
