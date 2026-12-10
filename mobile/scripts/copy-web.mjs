import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const mobileRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = path.resolve(mobileRoot, '..');
const output = path.join(mobileRoot, 'www');

const allowed = new Set([
  '.html', '.htm', '.js', '.mjs', '.css', '.json', '.webmanifest',
  '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.avif',
  '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.wav', '.ogg', '.mp4', '.webm'
]);
const excluded = new Set([
  '.git', '.github', 'node_modules', 'android', 'ios', 'mobile',
  'supabase', 'coverage', 'dist', 'target', 'vendor'
]);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

async function copyAssets(source, destination) {
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      await mkdir(to, { recursive: true });
      await copyAssets(from, to);
    } else if (entry.isFile() && allowed.has(path.extname(entry.name).toLowerCase())) {
      await cp(from, to);
    }
  }
}

await copyAssets(repoRoot, output);

const required = ['index.html'];
for (const file of required) {
  try {
    await cp(path.join(output, file), path.join(output, file));
  } catch {
    throw new Error(`Required AZi Wish web entry point is missing: ${file}`);
  }
}

console.log('AZi Wish web assets copied into the mobile bundle.');
