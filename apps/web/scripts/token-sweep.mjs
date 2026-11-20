#!/usr/bin/env node
/**
 * Consul token sweep — migrates Tailwind palette literals to --consul-* tokens.
 * Hue is semantic in this system: amber→pending, emerald/green→settled,
 * rose/red→rejected, cyan/sky→attested, indigo/purple/violet→agent.
 * Gradients are a brand NEVER — stripped to flat consul-panel surfaces.
 * Usage: node scripts/token-sweep.mjs [--dry]
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const HUE = {
  attested: ['cyan', 'sky'],
  pending: ['amber', 'yellow', 'orange'],
  settled: ['emerald', 'green', 'lime', 'teal'],
  rejected: ['rose', 'red', 'pink'],
  agent: ['indigo', 'violet', 'purple', 'fuchsia', 'blue'],
};

const hueOf = (name) => Object.keys(HUE).find((h) => HUE[name] && false) ||
  Object.entries(HUE).find(([, names]) => names.includes(name))?.[0];

function semanticShade(prefix, shade, suffix) {
  const n = parseInt(shade, 10);
  if (prefix === 'bg' && n >= 800) return `/10`;   // dark tint surface
  if (prefix === 'border' && n >= 800) return `/40`; // tint hairline
  return suffix || '';
}

function sweep(source) {
  let out = source;

  // 1. Strip gradient utilities → flat panel (brand NEVER)
  out = out.replace(/\bbg-gradient-to-(r|l|t|b|tr|tl|br|bl)\b/g, 'bg-consul-panel');
  out = out.replace(/\b(from|via|to)-[a-z]+-\d{3}(\/[\d.]+)?\b/g, '');

  // 2. Semantic hues — prefix-aware: (bg|border|text|ring|divide|shadow|placeholder|accent|decoration|fill|stroke)-HUE-NNN(/op)?
  out = out.replace(
    /\b(bg|border|text|ring|divide|shadow|placeholder|accent|decoration|fill|stroke|caret|outline)-(cyan|sky|amber|yellow|orange|emerald|green|lime|teal|rose|red|pink|indigo|violet|purple|fuchsia|blue)-(\d{2,3})(\/[\d.]+)?\b/g,
    (m, prefix, hue, shade, suffix) => {
      const semantic = Object.entries(HUE).find(([, names]) => names.includes(hue))?.[0];
      if (!semantic) return m;
      const n = parseInt(shade, 10);
      // dark-tint backgrounds/borders collapse to the brand's two tint tiers
      if (prefix === 'bg' && n >= 800) return `bg-consul-${semantic}/10`;
      if (prefix === 'border' && n >= 800) return `border-consul-${semantic}/40`;
      if (prefix === 'divide' && n >= 800) return `divide-consul-${semantic}/40`;
      return `${prefix}-consul-${semantic}${suffix || ''}`;
    }
  );

  // 3. Neutral slate/zinc/gray/neutral ramp → obsidian tokens (prefix-aware)
  const neutralMap = (prefix, n) => {
    switch (prefix) {
      case 'bg':
        if (n >= 950) return 'bg-consul-void';
        if (n >= 900) return 'bg-consul-panel';
        if (n >= 700) return 'bg-consul-raised';
        return 'bg-consul-raised';
      case 'border': case 'divide': case 'ring': case 'outline': case 'accent':
        if (n >= 700) return `${prefix}-consul-hairline`;
        return `${prefix}-consul-hairline`;
      case 'text': case 'placeholder': case 'caret': case 'decoration':
        if (n <= 200) return `${prefix}-consul-ink`;
        if (n <= 400) return `${prefix}-consul-secondary`;
        return `${prefix}-consul-muted`;
      case 'shadow': return `${prefix}-consul-hairline`;
      case 'fill': case 'stroke': return `${prefix}-consul-muted`;
      default: return null;
    }
  };
  out = out.replace(
    /\b(bg|border|text|ring|divide|shadow|placeholder|accent|decoration|fill|stroke|caret|outline)-(slate|zinc|gray|neutral|stone)-(\d{2,3})(\/[\d.]+)?\b/g,
    (m, prefix, _fam, shade, suffix) => {
      const mapped = neutralMap(prefix, parseInt(shade, 10));
      if (!mapped) return m;
      // drop literal opacity on tokens already carrying a designed value
      if (mapped.includes('hairline') || mapped.includes('void')) return mapped;
      return mapped + (suffix || '');
    }
  );

  // 4. text-white/black + bg-black → ink/void
  out = out.replace(/\btext-white\b/g, 'text-consul-ink');
  out = out.replace(/\btext-black\b/g, 'text-consul-day-ink');
  out = out.replace(/\bbg-black(\/[\d.]+)?\b/g, 'bg-consul-void$1');

  // 5. collapse duplicate spaces left by stripped gradient stops
  out = out.replace(/className="([^"]*)"/g, (m, cls) => `className="${cls.replace(/[ \t]+/g, ' ').trim()}"`);

  return out;
}

function* walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (['.tsx', '.ts', '.jsx', '.js'].includes(extname(p))) yield p;
  }
}

const dry = process.argv.includes('--dry');
const root = new URL('../app', import.meta.url).pathname;
let touched = 0;
for (const file of walk(root)) {
  const src = readFileSync(file, 'utf8');
  const next = sweep(src);
  if (next !== src) {
    touched++;
    if (!dry) writeFileSync(file, next);
    console.log(`${dry ? '[dry] ' : ''}swept ${file}`);
  }
}
console.log(`${touched} files ${dry ? 'would be ' : ''}swept`);
