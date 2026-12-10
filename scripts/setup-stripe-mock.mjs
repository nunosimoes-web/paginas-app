// The only network-enabled setup step. No Stripe account/key is needed.
import { mkdir, writeFile } from 'node:fs/promises';
import { archive, directory, filename, version, verify } from './stripe-mock-artifact.mjs';
const response = await fetch(`https://github.com/stripe/stripe-mock/releases/download/v${version}/${filename}`, { signal: AbortSignal.timeout(60000) });
if (!response.ok) throw new Error(`Official stripe-mock download failed: ${response.status}`);
const bytes = Buffer.from(await response.arrayBuffer());
verify(bytes);
await mkdir(directory, { recursive: true });
await writeFile(archive, bytes);
console.log(`Verified official stripe-mock ${version} archive (SHA-256); ready for offline tests`);
