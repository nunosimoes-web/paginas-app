import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { binary } from './stripe-mock-artifact.mjs';
const executable = await binary();
const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.stripe-mock.config.ts'], {
  // No inherited credentials, DB, proxies, dotenv files or product flags.
  env: {
    PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, CI: '1', NODE_ENV: 'test',
    STRIPE_MOCK_BINARY: executable,
    NODE_OPTIONS: `--import=${resolve('scripts/test-loopback-only.mjs')}`,
  },
  stdio: 'inherit',
});
const [code] = await once(child, 'exit');
process.exitCode = code ?? 1;
