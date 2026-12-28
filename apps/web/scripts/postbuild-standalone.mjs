import { cpSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const webDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const standaloneApp = join(webDir, '.next', 'standalone', 'apps', 'web');

if (!existsSync(standaloneApp)) {
  console.log('[postbuild] standalone output not found, skipping');
  process.exit(0);
}

// Next.js standalone output does not include .next/static or public/;
// the server returns HTML fallbacks for every asset without them.
cpSync(join(webDir, '.next', 'static'), join(standaloneApp, '.next', 'static'), { recursive: true });
if (existsSync(join(webDir, 'public'))) {
  cpSync(join(webDir, 'public'), join(standaloneApp, 'public'), { recursive: true });
}
writeFileSync(join(standaloneApp, 'package.json'), JSON.stringify({ type: 'commonjs' }));
console.log('[postbuild] standalone static assets + commonjs marker installed');
