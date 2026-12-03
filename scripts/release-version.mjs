import { readFileSync, writeFileSync } from 'node:fs';

const manifestPath = 'public/manifest.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const parts = manifest.version.split('.').map(Number);
const run = Number(process.env.RELEASE_RUN_NUMBER);
if (parts.length !== 3 || !parts.every(Number.isInteger) || !Number.isInteger(run) || run < 1) {
  throw new Error('Expected a three-part source version and a positive release run number');
}
// The checked-in patch is the baseline; workflow run numbers increase across releases.
parts[2] += run;
if (parts.some(part => part < 0 || part > 65535)) {
  throw new Error('Chrome version component limit reached; increment the source minor version');
}
const version = parts.join('.');
for (const path of ['public/manifest.json', 'package.json']) {
  const source = readFileSync(path, 'utf8');
  writeFileSync(path, source.replace(/("version"\s*:\s*")[^"]+(")/, (_, before, after) => before + version + after));
}
console.log(`Release version: ${version}`);
