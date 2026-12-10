// Official release archives, pinned by SHA-256 from the release checksums.
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
export const version = '0.197.0';
const checksums = {
  darwin_arm64: '32bd1b3477a14fd3e0e23a77b37a3728ba251d27b2ffb9745f16eb4339d30bd0',
  darwin_amd64: '1077f45da47d741b7d0f9b40ab33be979ed53ad68dd9310bdfa3b261e7531a11',
  linux_amd64: '9e0a74e9d5fbab3d94ab0f32ab62f48e3f541a4c4b4e4ed27b156ac0e4e831cc',
  linux_arm64: '9b3d34c2946f8b3160ecc792eda88b38b02524374d0cb60e73e47f3662d36976',
};
const platform = `${process.platform}_${process.arch === 'x64' ? 'amd64' : process.arch}`;
export const checksum = checksums[platform];
if (!checksum) throw new Error(`Unsupported stripe-mock platform: ${platform}`);
export const directory = resolve('.cache/stripe-mock');
export const filename = `stripe-mock_${version}_${platform}.tar.gz`;
export const archive = resolve(directory, filename);
export function verify(bytes) {
  if (createHash('sha256').update(bytes).digest('hex') !== checksum) throw new Error('stripe-mock archive checksum mismatch');
}
export async function binary() {
  const bytes = await readFile(archive).catch(() => { throw new Error('Run npm run setup:stripe-mock first (download only); integration tests never download'); });
  verify(bytes);
  await mkdir(directory, { recursive: true });
  // Re-extract only the executable from the verified archive on every run.
  execFileSync('tar', ['-xzf', archive, '-C', directory, 'stripe-mock']);
  return resolve(directory, 'stripe-mock');
}
