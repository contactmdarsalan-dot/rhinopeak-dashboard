import { cpSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = existsSync(join(root, '.next-build'))
  ? join(root, '.next-build')
  : join(root, '.next');
const standaloneDir = join(distDir, 'standalone');

if (!existsSync(standaloneDir)) {
  console.log('No standalone output found, skipping asset copy.');
  process.exit(0);
}

// Copy public/ into standalone/public
const publicSrc = join(root, 'public');
const publicDest = join(standaloneDir, 'public');
if (existsSync(publicSrc)) {
  cpSync(publicSrc, publicDest, { recursive: true, force: true });
  console.log(`Copied public/ to standalone/public`);
}

// Copy static chunks into standalone/.next-build/static
const staticSrc = join(distDir, 'static');
const staticDest = join(standaloneDir, distDir.split('\\').pop() || '.next-build', 'static');
if (existsSync(staticSrc)) {
  cpSync(staticSrc, staticDest, { recursive: true, force: true });
  console.log(`Copied static/ to standalone output`);
}

console.log('Standalone assets ready.');
