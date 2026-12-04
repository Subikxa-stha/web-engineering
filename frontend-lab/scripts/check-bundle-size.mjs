// Fails the build (exit 1) when any emitted JS chunk exceeds the budget.
// Usage: node scripts/check-bundle-size.mjs [maxKb]
import { readdir, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ASSETS_DIR = path.resolve(process.cwd(), 'dist/assets');
const MAX_KB = Number(process.argv[2] ?? process.env.MAX_JS_CHUNK_KB ?? 250);

function kb(bytes) {
  // Match Vite's output: 1 kB = 1000 bytes.
  return (bytes / 1000).toFixed(2);
}

const entries = await readdir(ASSETS_DIR);
const jsFiles = entries.filter((name) => name.endsWith('.js'));

if (jsFiles.length === 0) {
  console.error('No JS chunks found in dist/assets. Run `npm run build` first.');
  process.exit(1);
}

const rows = [];
for (const name of jsFiles) {
  const file = path.join(ASSETS_DIR, name);
  const { size } = await stat(file);
  const gzip = gzipSync(readFileSync(file)).length;
  rows.push({ name, size, gzip });
}

rows.sort((a, b) => b.size - a.size);

console.log(`\nJS chunk budget: ${MAX_KB} kB (raw, per chunk)\n`);
console.log('Chunk'.padEnd(34), 'Raw (kB)'.padStart(9), 'Gzip (kB)'.padStart(10));
for (const row of rows) {
  console.log(row.name.padEnd(34), kb(row.size).padStart(9), kb(row.gzip).padStart(10));
}

const totalRaw = rows.reduce((sum, row) => sum + row.size, 0);
const totalGzip = rows.reduce((sum, row) => sum + row.gzip, 0);
console.log('-'.repeat(56));
console.log('Total'.padEnd(34), kb(totalRaw).padStart(9), kb(totalGzip).padStart(10));

const overBudget = rows.filter((row) => row.size > MAX_KB * 1000);
if (overBudget.length > 0) {
  console.error('\nBUDGET FAILED:');
  for (const row of overBudget) {
    console.error(`  ${row.name} is ${kb(row.size)} kB (limit ${MAX_KB} kB)`);
  }
  process.exit(1);
}

console.log(`\nBudget OK — all ${rows.length} JS chunks are below ${MAX_KB} kB.\n`);
