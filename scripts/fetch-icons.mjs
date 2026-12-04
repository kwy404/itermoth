// Refreshes site/icons.json, the glyphfox icons the site inlines at build
// time, from the pinned glyphfox release on jsDelivr. The site never loads
// icons at runtime. Run: node scripts/fetch-icons.mjs

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const GLYPHFOX_VERSION = '1.3.1';
const NAMES = [
  'copy', 'check', 'brand-github', 'package', 'book-open', 'sun', 'moon', 'globe', 'chevron-down',
  'x', 'plus', 'play', 'pause', 'skip-forward', 'refresh', 'zap', 'layers', 'shield-check',
  'feather', 'infinity', 'lock', 'code', 'terminal', 'external-link', 'workflow', 'sparkles',
  'circle-check', 'circle-x', 'arrow-right', 'function', 'gauge', 'scale', 'circle-help',
  'git-branch', 'list-checks', 'flask', 'history', 'filter', 'scissors', 'heart',
];

const root = fileURLToPath(new URL('..', import.meta.url));
const url = `https://cdn.jsdelivr.net/npm/glyphfox@${GLYPHFOX_VERSION}/dist/icons.json`;
const res = await fetch(url);
if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
const all = await res.json();
/** @type {Record<string, string>} */
const out = {};
for (const name of NAMES) {
  if (!all[name]) {
    console.warn(`glyphfox has no icon named ${name}, skipped`);
    continue;
  }
  out[name] = all[name].body;
}
writeFileSync(
  root + 'site/icons.json',
  `${JSON.stringify({ source: url, license: 'MIT, glyphfox by Alexandre Kohler', icons: out }, null, 2)}\n`,
);
console.log(`site/icons.json: ${Object.keys(out).length} icons from glyphfox ${GLYPHFOX_VERSION}`);
