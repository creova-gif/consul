#!/usr/bin/env node
/**
 * Deterministic Consul agent-sigil SVG exporter.
 * Mirrors app/components/brand/Sigil.tsx exactly — keep the two in sync.
 * Usage: node apps/web/brand/generate-sigils.mjs "Chief Financial Officer" "Ops Lead" ...
 * Writes brand/sigil-<MONO>.svg next to this script.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));

function monogram(name) {
  const words = name.trim().split(/[\s&/-]+/).filter(Boolean);
  if (words.length === 0) return '??';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function sigilSvg(name, size = 40) {
  const fontSize = Math.max(6.5, size * 0.34);
  const mono = monogram(name);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Agent sigil ${mono}">
  <!-- Consul agent sigil — ${mono}. Indigo = WHO (identity), never a status. -->
  <rect x="0.5" y="0.5" width="${size - 1}" height="${size - 1}" fill="#101220" stroke="#6366F1" stroke-width="1"/>
  <text x="50%" y="50%" dy="0.36em" text-anchor="middle" font-family="'JetBrains Mono', ui-monospace, monospace" font-weight="700" font-size="${fontSize}" fill="#A5B4FC">${mono}</text>
</svg>
`;
}

const names = process.argv.slice(2);
if (names.length === 0) {
  console.error('usage: generate-sigils.mjs "Agent Name" [...]');
  process.exit(1);
}
for (const name of names) {
  const file = join(dir, `sigil-${monogram(name)}.svg`);
  writeFileSync(file, sigilSvg(name));
  console.log(`wrote ${file}`);
}
