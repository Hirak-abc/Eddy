/**
 * Generates src/styles/dark.css: the dark palette for the owner and customer apps.
 *
 * App components use light-first Tailwind classes (bg-white, text-slate-900, ...).
 * Instead of adding `dark:` variants everywhere, this maps each light colour class
 * to a dark equivalent under `html.dark`. Text on coloured fills (text-white) and
 * translucent overlays (bg-white/10, bg-black/60) are left alone on purpose.
 *
 * Only classes found in src/ are emitted, so re-run after adding new colour classes:
 *   npm run dark-css
 */
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');
const outFile = join(srcDir, 'styles', 'dark.css');

const SURFACE = '#111a2b';
const BRAND_RGB = '95 130 175';

const NEUTRAL_BG = { 50: '#162033', 100: '#1b263b', 200: '#243149', 300: '#2f3d57', 400: '#475569', 600: '#3a4a66', 700: '#33425c', 800: '#2a3850', 900: '#24324a' };
const NEUTRAL_TEXT = { 950: '#e7ecf4', 900: '#e7ecf4', 800: '#d6dde8', 700: '#c3ccda', 600: '#a6b2c4', 500: '#8c99ae', 400: '#6e7c93', 300: '#7a879d', 200: '#9aa6b8' };
const NEUTRAL_BORDER = { 50: '#1a2539', 100: '#1e2a40', 200: '#26344d', 300: '#33425e', 400: '#475569', 800: '#3a4a66', 900: '#3a4a66' };
const BRAND_BG = { 50: `rgb(${BRAND_RGB} / 0.14)`, 100: `rgb(${BRAND_RGB} / 0.22)`, 200: `rgb(${BRAND_RGB} / 0.32)` };
const BRAND_TEXT = { 500: '#9fb6d6', 600: '#a9c0e0', 700: '#b7cbe6', 800: '#c6d6ec', 900: '#d3e0f1', 950: '#e0e9f6' };
const BRAND_BORDER = { 50: `rgb(${BRAND_RGB} / 0.18)`, 100: `rgb(${BRAND_RGB} / 0.25)`, 200: `rgb(${BRAND_RGB} / 0.35)`, 300: `rgb(${BRAND_RGB} / 0.5)`, 400: `rgb(${BRAND_RGB} / 0.65)` };

// Status colours: [Tailwind 500 as RGB, Tailwind 300 hex].
const STATUS = {
  emerald: ['16 185 129', '#6ee7b7'], green: ['34 197 94', '#86efac'], amber: ['245 158 11', '#fcd34d'],
  yellow: ['234 179 8', '#fde047'], orange: ['249 115 22', '#fdba74'], rose: ['244 63 94', '#fda4af'],
  red: ['239 68 68', '#fca5a5'], pink: ['236 72 153', '#f9a8d4'], blue: ['59 130 246', '#93c5fd'],
  sky: ['14 165 233', '#7dd3fc'], indigo: ['99 102 241', '#a5b4fc'], violet: ['139 92 246', '#c4b5fd'],
  purple: ['168 85 247', '#d8b4fe'], teal: ['20 184 166', '#5eead4'], cyan: ['6 182 212', '#67e8f9'],
  fuchsia: ['217 70 239', '#f0abfc'],
};

/** Light class (without variant) -> CSS declaration. */
const map = new Map();
const set = (cls, css, value) => map.set(cls, `${css}: ${value}`);
const family = (prefix, css, name, table) => {
  for (const [shade, value] of Object.entries(table)) set(`${prefix}-${name}-${shade}`, css, value);
};

for (const name of ['slate', 'gray']) {
  family('bg', 'background-color', name, NEUTRAL_BG);
  family('text', 'color', name, NEUTRAL_TEXT);
  family('border', 'border-color', name, NEUTRAL_BORDER);
  family('divide', 'border-color', name, NEUTRAL_BORDER);
  family('ring', '--tw-ring-color', name, NEUTRAL_BORDER);
}
family('bg', 'background-color', 'brand', BRAND_BG);
family('text', 'color', 'brand', BRAND_TEXT);
family('border', 'border-color', 'brand', BRAND_BORDER);
family('ring', '--tw-ring-color', 'brand', BRAND_BORDER);
for (const [name, [rgb, light]] of Object.entries(STATUS)) {
  family('bg', 'background-color', name, { 50: `rgb(${rgb} / 0.1)`, 100: `rgb(${rgb} / 0.16)`, 200: `rgb(${rgb} / 0.24)` });
  family('text', 'color', name, { 600: light, 700: light, 800: light, 900: light, 950: light });
  family('border', 'border-color', name, { 100: `rgb(${rgb} / 0.25)`, 200: `rgb(${rgb} / 0.3)`, 300: `rgb(${rgb} / 0.4)` });
  family('ring', '--tw-ring-color', name, { 100: `rgb(${rgb} / 0.25)`, 200: `rgb(${rgb} / 0.3)` });
}
// White/black only as surfaces; translucent white overlays (bg-white/10 ...) are not mapped.
set('bg-white', 'background-color', SURFACE);
set('text-black', 'color', NEUTRAL_TEXT[900]);
set('border-white', 'border-color', SURFACE);
set('ring-white', '--tw-ring-color', SURFACE);

const GRADIENT_STOPS = {
  'from-white': ['from', SURFACE], 'via-white': ['via', SURFACE], 'to-white': ['to', SURFACE],
  'from-brand-50': ['from', BRAND_BG[50]], 'to-brand-50': ['to', BRAND_BG[50]],
  'from-slate-50': ['from', NEUTRAL_BG[50]], 'to-slate-50': ['to', NEUTRAL_BG[50]],
};

const withAlpha = (value, opacity) => {
  const factor = opacity / 100;
  if (value.startsWith('rgb(')) {
    const [rgb, base = '1'] = value.slice(4, -1).split('/').map((part) => part.trim());
    return `rgb(${rgb} / ${Math.round(Number(base) * factor * 1000) / 1000})`;
  }
  const hex = value.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r} ${g} ${b} / ${factor})`;
};

const walk = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(tsx?|jsx?)$/.test(entry) ? [path] : [];
  });

const tokenPattern = /(?:(hover|focus|group-hover|active):)?((?:bg|text|border|divide|ring|from|via|to)-[a-z]+(?:-\d+)?)(?:\/(\d+))?(?![\w-])/g;
const used = new Set();
for (const file of walk(srcDir)) {
  for (const match of readFileSync(file, 'utf8').matchAll(tokenPattern)) used.add(match[0]);
}

const escape = (cls) => cls.replace(/[:/.]/g, (ch) => `\\${ch}`);
const selectorFor = (variant, cls) => {
  // Tailwind colours the borders between children, not the divide-* element itself.
  if (cls.startsWith('divide-')) return `html.dark .${escape(cls)} > :not([hidden]) ~ :not([hidden])`;
  if (!variant) return `html.dark .${escape(cls)}`;
  if (variant === 'group-hover') return `html.dark .group:hover .${escape(`group-hover:${cls}`)}`;
  return `html.dark .${escape(`${variant}:${cls}`)}:${variant}`;
};

const rules = new Map();
const gradientRules = [];
for (const token of [...used].sort()) {
  const [, variant, base, opacity] = token.match(/^(?:(hover|focus|group-hover|active):)?([^/]+)(?:\/(\d+))?$/);
  const cls = opacity ? `${base}/${opacity}` : base;
  if (GRADIENT_STOPS[base] && !variant) {
    const [stop, color] = GRADIENT_STOPS[base];
    const body =
      stop === 'from'
        ? `--tw-gradient-from: ${color} var(--tw-gradient-from-position);\n\t--tw-gradient-to: transparent var(--tw-gradient-to-position);\n\t--tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to);`
        : stop === 'via'
          ? `--tw-gradient-to: transparent var(--tw-gradient-to-position);\n\t--tw-gradient-stops: var(--tw-gradient-from), ${color} var(--tw-gradient-via-position), var(--tw-gradient-to);`
          : `--tw-gradient-to: ${color} var(--tw-gradient-to-position);`;
    gradientRules.push(`${selectorFor('', cls)} {\n\t${body}\n}`);
    continue;
  }
  const decl = map.get(base);
  if (!decl) continue;
  // Faint white overlays on coloured panels stay as they are.
  if (opacity && /-(white|black)$/.test(base) && Number(opacity) < 80) continue;
  const [css, value] = decl.split(': ');
  const finalDecl = opacity ? `${css}: ${withAlpha(value, Number(opacity))}` : decl;
  if (!rules.has(finalDecl)) rules.set(finalDecl, []);
  rules.get(finalDecl).push(selectorFor(variant, cls));
}

const header = `/* GENERATED by scripts/generate-dark-css.mjs (npm run dark-css): do not edit by hand.
   Dark palette for the owner and customer apps, active while <html> has the \`dark\`
   class. The app layouts set it from the Appearance setting. */

html.dark {
	color-scheme: dark;
}

html.dark,
html.dark body {
	background-color: #0b1120;
}

html.dark .theme-owner,
html.dark .theme-customer {
	--background: #0b1120;
	--foreground: #e7ecf4;
	--card: ${SURFACE};
	--card-foreground: #e7ecf4;
	--muted: #162033;
	--muted-foreground: #8c99ae;
	--border: #26344d;
	/* Solid brand fills one step brighter so buttons stand out on dark surfaces. */
	--brand-500: 120 150 190;
	--brand-600: 62 99 148;
	--brand-700: 50 82 124;
	--brand-800: 38 64 99;
	--brand-900: 28 48 76;
	--brand-950: 17 30 50;
}

html.dark .shadow-card,
html.dark .shadow-sm,
html.dark .shadow,
html.dark .shadow-md,
html.dark .shadow-lg,
html.dark .shadow-xl,
html.dark .shadow-2xl {
	--tw-shadow-color: rgb(0 0 0 / 0.45);
	--tw-shadow: var(--tw-shadow-colored);
}

html.dark ::placeholder {
	color: #6e7c93;
}

/* Charts (Recharts) */
html.dark .recharts-cartesian-grid line {
	stroke: #1e2a40;
}

html.dark .recharts-cartesian-axis-tick-value {
	fill: #8c99ae;
}

html.dark .recharts-tooltip-cursor {
	fill: rgb(255 255 255 / 0.04);
}

html.dark .recharts-default-tooltip {
	background-color: ${SURFACE} !important;
	border-color: #26344d !important;
	color: #e7ecf4;
}
`;

const body = [...rules].map(([decl, selectors]) => `${selectors.join(',\n')} {\n\t${decl};\n}`);
mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${header}\n${[...body, ...gradientRules].join('\n\n')}\n`);
console.log(`dark.css: ${[...rules.values()].flat().length + gradientRules.length} selectors`);
