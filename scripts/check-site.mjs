// Checks the built site in docs/: balanced HTML, a valid inline module
// (node --check), one h1, title and description lengths, unique ids, no
// leftover placeholders, only the allowed external hosts for resources, and
// no en or em dashes or emoji. Run after `npm run site`.

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pages = ['docs/index.html', 'docs/pt/index.html', 'docs/es/index.html', 'docs/ja/index.html', 'docs/404.html'];
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const ALLOWED = ['https://cdn.jsdelivr.net/npm/monsooncss@', 'https://cdn.jsdelivr.net/npm/voodoojs@', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
let failures = 0;
const fail = (/** @type {string} */ page, /** @type {string} */ msg) => {
  failures++;
  console.error(`${page}: ${msg}`);
};

for (const page of pages) {
  const html = readFileSync(root + page, 'utf8');
  // Tag balance, ignoring the contents of script and style elements.
  const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '<$1></$1>').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g)) {
    const [, close, rawName, selfClose] = m;
    const name = rawName.toLowerCase();
    if (name === '!doctype' || VOID.has(name)) continue;
    if (selfClose && !close) continue;
    if (!close) stack.push(name);
    else if (stack.pop() !== name) {
      fail(page, `unbalanced </${name}> near offset ${m.index}`);
      break;
    }
  }
  if (stack.length) fail(page, `unclosed elements: ${stack.slice(-5).join(', ')}`);
  if (/\{\{[tijv]:/.test(html)) fail(page, 'leftover placeholder');
  if (new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ']').test(html)) fail(page, 'en or em dash');
  if (/\p{Extended_Pictographic}/u.test(html)) fail(page, 'emoji');
  const h1 = (body.match(/<h1\b/g) ?? []).length;
  if (h1 !== 1) fail(page, `${h1} h1 elements`);
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) fail(page, `duplicate ids: ${[...new Set(dup)].join(', ')}`);
  for (const m of html.matchAll(/<(?:script|link)\b[^>]*\s(?:src|href)="(https?:[^"]+)"/g)) {
    const tag = m[0];
    if (/rel="(canonical|alternate)"/.test(tag)) continue;
    if (!ALLOWED.some((a) => m[1].startsWith(a))) fail(page, `external resource ${m[1]}`);
  }
  if (page !== 'docs/404.html') {
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
    if (title.length > 60) fail(page, `title has ${title.length} characters`);
    if (desc.length > 155) fail(page, `description has ${desc.length} characters`);
    for (const need of ['rel="canonical"', 'hreflang="x-default"', 'og:image" content="https://kwy404.github.io/itermoth/og.png', 'twitter:card', '"FAQPage"']) {
      if (!html.includes(need)) fail(page, `missing ${need}`);
    }
    for (const m of html.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) {
      try {
        JSON.parse(m[1]);
      } catch {
        fail(page, 'invalid JSON in a script element');
      }
    }
    const mod = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
    if (!mod) fail(page, 'no inline module');
    else {
      const dir = mkdtempSync(join(tmpdir(), 'itermoth-check-'));
      try {
        writeFileSync(join(dir, 'module.mjs'), mod);
        execFileSync(process.execPath, ['--check', join(dir, 'module.mjs')], { stdio: 'pipe' });
      } catch (e) {
        fail(page, `inline module does not parse: ${String(/** @type {any} */ (e).stderr ?? e).slice(0, 300)}`);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }
}
if (failures) {
  console.error(`${failures} problem(s)`);
  process.exit(1);
}
console.log(`site checks passed for ${pages.length} pages`);
