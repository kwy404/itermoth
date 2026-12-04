// Builds the landing page in four languages from site/template.html, the
// strings in site/i18n/*.json, the icons in site/icons.json, the measured
// numbers in site/bench.json and site/size.json, and the library source in
// src/. The library is inlined into the page, so the playground always runs
// the code in this repository. Run: node scripts/build-site.mjs

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (/** @type {string} */ p) => readFileSync(root + p, 'utf8');
const json = (/** @type {string} */ p) => JSON.parse(read(p));

const SITE = 'https://kwy404.github.io/itermoth/';
const MONSOON = '0.2.0';
const VOODOO = '1.1.0';
const LANGS = [
  { code: 'en', dir: '', locale: 'en_US', short: 'EN' },
  { code: 'pt', dir: 'pt/', locale: 'pt_BR', short: 'PT', hreflang: 'pt-BR' },
  { code: 'es', dir: 'es/', locale: 'es_ES', short: 'ES' },
  { code: 'ja', dir: 'ja/', locale: 'ja_JP', short: 'JA' },
];

const { highlight } = await import(pathToFileURL(root + 'site/highlight.js').href);
const { moth } = await import(pathToFileURL(root + 'site/moth.js').href);
const icons = json('site/icons.json').icons;
const bench = json('site/bench.json');
const size = json('site/size.json');
const pkg = json('package.json');
const en = json('site/i18n/en.json');

// A '<' written as a JSON escape, safe inside a script element.
const LT = String.fromCharCode(92) + 'u003c';
/** @param {string} s */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** @param {string} html */
const stripTags = (html) => html.replace(/<[^>]+>/g, '');

/** @param {string} name */
function icon(name) {
  const body = icons[name];
  if (!body) throw new Error(`missing icon ${name}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="glyphfox glyphfox-${name}" aria-hidden="true" focusable="false">${body}</svg>`;
}

const mothSvg = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">${moth()}</svg>`;
const art = await import(pathToFileURL(root + 'site/art.js').href);

// Two palettes: night (dark) and dawn (light). Light is the default; dark
// applies under the same switches Monsoon reads, so the theme toggle
// (data-theme on <html>) moves every color. --g-* feed the SVG drawings.
const LIGHT = {
  'color-scheme': 'light',
  page: '#fff8ee', 'sky-1': '#fff6ea', 'sky-2': '#f1e7ff', 'sky-3': '#ffe9d2', band: 'rgba(241,231,255,.55)', header: 'rgba(255,248,238,.74)', 'foot-bg': '#efe6fb',
  card: 'rgba(255,253,248,.7)', 'card-solid': '#fffdf8', 'card-border': 'rgba(80,50,140,.15)', well: '#f3ecfb',
  fg: '#3d3358', 'fg-strong': '#22163a', 'fg-muted': '#695e85',
  accent: '#6b4fd8', 'accent-2': '#c77700', ok: '#0f8f74', 'on-lamp': '#2a1600', 'lamp-btn': '#f2a93b', 'lamp-btn-2': '#ffd27a',
  'glow-1': 'rgba(107,79,216,.22)', 'glow-2': 'rgba(242,169,59,.30)', 'star-op': '0', 'fly': '#e09a1a',
  'shadow-c': 'rgba(70,40,120,.22)',
  'code-bg': '#fffdf8', 'code-bar': '#f7f0e6', 'code-fg': '#2a2042', 'code-ln': '#b0a6c6', 'code-border': 'rgba(80,50,140,.15)',
  'tk-k': '#c93d86', 'tk-s': '#a35c00', 'tk-n': '#0d7f67', 'tk-c': '#8a81a5', 'tk-f': '#5f43d0', 'tk-t': '#0d7f67', 'tk-p': '#5d5478', 'tk-v': '#2a2042',
  'bar-native': '#b3a9d2', 'bar-alt': '#e2d9ef', 'a-gold': '#c77700',
  'g-spore': '#14a386', 'g-moon': '#ffc76b', 'g-leaf-far': '#e4dbf2', 'g-leaf': '#5e8a6c', 'g-leaf2': '#8db596', 'g-stem': '#6f9a7b',
  'g-core': '#fff3cf', 'g-lamp': '#e9a02a', 'g-moth': '#6b4fd8', 'g-moth2': '#a48cf0', 'g-pollen': '#c93d86', 'g-body': '#3b2b6b',
  'g-shade': '#4a3a7a', 'g-shade2': '#6b5aa0', 'g-cord': '#8b7fae', 'g-line': '#b7acd2', 'g-muted': '#776c94', 'g-ink': '#22163a',
  'g-on-spore': '#ffffff', 'g-glass': 'rgba(34,22,58,.4)',
};
const DARK = {
  'color-scheme': 'dark',
  page: '#0a0816', 'sky-1': '#07060f', 'sky-2': '#140c2b', 'sky-3': '#1d1033', band: 'rgba(20,12,43,.55)', header: 'rgba(8,6,18,.66)', 'foot-bg': '#05040c',
  card: 'rgba(22,16,48,.58)', 'card-solid': '#120d26', 'card-border': 'rgba(185,163,255,.16)', well: '#1b1438',
  fg: '#cdc6e8', 'fg-strong': '#f4f0ff', 'fg-muted': '#a39bc7',
  accent: '#b9a3ff', 'accent-2': '#ffc857', ok: '#7cf5d0', 'on-lamp': '#2a1600', 'lamp-btn': '#ffc857', 'lamp-btn-2': '#fff1c4',
  'glow-1': 'rgba(124,92,255,.30)', 'glow-2': 'rgba(255,200,87,.22)', 'star-op': '1', 'fly': '#d9ff8a',
  'shadow-c': 'rgba(0,0,0,.6)',
  'code-bg': '#0b0a1a', 'code-bar': '#120f26', 'code-fg': '#ebe6ff', 'code-ln': '#5a5385', 'code-border': 'rgba(185,163,255,.14)',
  'tk-k': '#ff7ad9', 'tk-s': '#ffc857', 'tk-n': '#7cf5d0', 'tk-c': '#7d76a6', 'tk-f': '#b9a3ff', 'tk-t': '#7cf5d0', 'tk-p': '#c9c2ea', 'tk-v': '#efeaff',
  'bar-native': '#5d5788', 'bar-alt': '#2e2852', 'a-gold': '#ffc857',
  'g-spore': '#7cf5d0', 'g-moon': '#fff1c4', 'g-leaf-far': '#101a30', 'g-leaf': '#0b2423', 'g-leaf2': '#1d5a4a', 'g-stem': '#2f6b58',
  'g-core': '#fff1c4', 'g-lamp': '#ffc857', 'g-moth': '#b9a3ff', 'g-moth2': '#7c5cff', 'g-pollen': '#ff7ad9', 'g-body': '#2a1f4e',
  'g-shade': '#2a1f4e', 'g-shade2': '#3c2d6b', 'g-cord': '#4b4278', 'g-line': '#4b4278', 'g-muted': '#8c85b4', 'g-ink': '#efeaff',
  'g-on-spore': '#062a20', 'g-glass': 'rgba(239,234,255,.5)',
};
const vars = (/** @type {Record<string, string>} */ p) =>
  Object.entries(p).map(([k, v]) => (k === 'color-scheme' ? `color-scheme: ${v};` : `--${k}: ${v};`)).join(' ');
const DARK_ON = [':root[data-theme="dark"]', ':root.dark'];
const DARK_OS = ':root:not(.light):not([data-theme="light"])';
const palette = `:root { ${vars(LIGHT)} }
@media (prefers-color-scheme: dark) { ${DARK_OS} { ${vars(DARK)} } }
${DARK_ON.join(', ')} { ${vars(DARK)} }`;
const themeicons = `@media (prefers-color-scheme: dark) { ${DARK_OS} .i-sun { display: inline-flex; } ${DARK_OS} .i-moon { display: none; } }
${DARK_ON.map((s) => `${s} .i-sun`).join(', ')} { display: inline-flex; }
${DARK_ON.map((s) => `${s} .i-moon`).join(', ')} { display: none; }`;

/** Highlighted code with one span per line, for line numbers. @param {string} code */
const lined = (code) => highlight(code).split('\n').map((l) => `<span class="ln">${l}</span>`).join('\n');

const HOWTO = [
  'npm i itermoth',
  `import { map, take, toArray } from 'itermoth';

toArray(take(map(new Set([1, 2, 3]), (x) => x * 10), 2));
// [10, 20]`,
  `import { install } from 'itermoth';

install();
new Set([1, 2, 3]).values().map((x) => x * 10).toArray();
// [10, 20, 30]`,
];
const TYPES_CODE = `const xs: Iterable<string | number> = ['a', 1];
const ns = filter(xs, (x): x is number => typeof x === 'number');
// ns: IteratorHelper<number>`;
const INSTALL_CODE = `install(); // ['Iterator.concat'] on Node 24
[1, 2, 3].values().map((x) => x * 2).toArray();
// [2, 4, 6]`;

// The browser bundle: the library in a closure, plus a spec code adapter for
// the playground (so it can compare the spec algorithms with the engine).
function libraryBundle() {
  const impl = read('src/impl.js').replace(/^export (const|function|class) /gm, '$1 ');
  const index = read('src/index.js')
    .replace(/^import \{[\s\S]*?\} from '\.\/impl\.js';\n/m, '')
    .replace(/^export function /gm, 'function ');
  const names = [...read('src/index.js').matchAll(/^export function (\w+)/gm)].map((m) => m[1]);
  return `const itermoth = (() => {
${impl}
${index}
const spec = {
  map: (s, f) => mapImpl(open(s, true), f),
  filter: (s, f) => filterImpl(open(s, true), f),
  take: (s, n) => takeImpl(open(s, true), n),
  drop: (s, n) => dropImpl(open(s, true), n),
  flatMap: (s, f) => flatMapImpl(open(s, true), f),
  reduce: (s, f, ...init) => reduceImpl(open(s, true), f, init.length > 0, init[0]),
  toArray: (s) => toArrayImpl(open(s, true)),
  find: (s, f) => findImpl(open(s, true), f),
  some: (s, f) => someImpl(open(s, true), f),
};
return { ${names.join(', ')}, spec };
})();`;
}

const EXAMPLES = {
  basic: `import { map, filter, take, toArray } from 'itermoth';

function* naturals() {
  for (let n = 0; ; n++) yield n;
}

// Lazy: only the values that are needed are ever computed.
const firstOddSquares = toArray(
  take(filter(map(naturals(), (x) => x * x), (x) => x % 2 === 1), 5),
);
// [1, 9, 25, 49, 81]`,
  close: `import { find, take, toArray } from 'itermoth';

function* rows() {
  try {
    yield 'header';
    yield 'row 1';
    yield 'row 2';
  } finally {
    console.log('closed'); // runs when a helper stops early
  }
}

find(rows(), (line) => line.startsWith('row')); // 'row 1', logs "closed"
toArray(take(rows(), 1));                       // ['header'], logs "closed"
toArray(rows());                                // all three, logs "closed" (normal end)

take(rows(), -1); // RangeError, and the generator is closed first`,
  concat: `import { concat, toArray } from 'itermoth';

const all = concat([1, 2], new Set([3]), new Map([[4, 'four']]).keys());
toArray(all); // [1, 2, 3, 4]

// Each iterable is checked right away but opened only when reached.
concat([1], 'ab'); // TypeError: strings are not accepted, pass ['ab'] or [...'ab']`,
  install: `import { install } from 'itermoth';

install(); // the names it added, for example ['Iterator.concat'] on Node 24

[1, 2, 3].values().map((x) => x * 2).toArray(); // [2, 4, 6]
Iterator.concat([1], [2]).toArray();            // [1, 2]`,
};
const TAB_KEYS = { basic: 'ex.tab.basic', close: 'ex.tab.close', concat: 'ex.tab.concat', install: 'ex.tab.install' };

const API = [
  ['map(source, mapper)', 'Iterator', 'api.map'],
  ['filter(source, predicate)', 'Iterator', 'api.filter'],
  ['take(source, limit)', 'Iterator', 'api.take'],
  ['drop(source, limit)', 'Iterator', 'api.drop'],
  ['flatMap(source, mapper)', 'Iterator', 'api.flatMap'],
  ['reduce(source, reducer, initial?)', 'any', 'api.reduce'],
  ['toArray(source)', 'Array', 'api.toArray'],
  ['forEach(source, fn)', 'undefined', 'api.forEach'],
  ['some(source, predicate)', 'boolean', 'api.some'],
  ['every(source, predicate)', 'boolean', 'api.every'],
  ['find(source, predicate)', 'value | undefined', 'api.find'],
  ['from(value)', 'Iterator', 'api.from'],
  ['concat(...iterables)', 'Iterator', 'api.concat'],
  ['install()', 'string[]', 'api.install'],
];

/** Horizontal bar chart of the benchmark, relative to native. Bars grow in when revealed. */
function benchSvg() {
  const series = [
    ['native', 'native', 'bar-native'],
    ['itermoth', 'itermoth', 'bar-itermoth'],
    ['itermoth spec code', 'itermoth spec code', 'bar-spec'],
    ['core-js-pure', `core-js-pure ${bench.alternatives['core-js-pure'] ?? ''}`, 'bar-alt'],
    ['es-iterator-helpers', `es-iterator-helpers ${bench.alternatives['es-iterator-helpers'] ?? ''}`, 'bar-alt'],
  ];
  const suites = Object.entries(bench.results);
  const W = 760;
  const labelW = 200;
  const barMax = W - labelW - 150;
  const rowH = 24;
  const groupH = series.length * rowH + 50;
  const H = suites.length * groupH;
  const max = Math.max(...suites.flatMap(([, r]) => series.map(([k]) => (r[k] ?? 0) / r.native)));
  let y = 0;
  let n = 0;
  let out = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" style="min-width:600px;display:block" role="img" aria-labelledby="bench-svg-title"><title id="bench-svg-title">${esc('Operations per second relative to native iterator helpers')}</title>
<defs><linearGradient id="gradMoth" x1="0" x2="1"><stop offset="0" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent-2)"/></linearGradient></defs>`;
  for (const [suite, r] of suites) {
    out += `<text x="0" y="${y + 18}" font-weight="700" font-size="15">${esc(suite)}</text>`;
    out += `<text x="${W}" y="${y + 18}" text-anchor="end" font-size="12" class="muted">plain loop: ${(r['plain loop'] / r.native).toFixed(1)}x native</text>`;
    y += 32;
    for (const [key, label, cls] of series) {
      if (r[key] === undefined) continue;
      const rel = r[key] / r.native;
      const w = Math.max(3, (rel / max) * barMax);
      out += `<text x="0" y="${y + 14}" font-size="12.5" class="muted"${key === 'itermoth' ? ' font-weight="700" style="fill:var(--fg-strong)"' : ''}>${esc(label)}</text>`;
      out += `<rect x="${labelW}" y="${y + 3}" width="${barMax}" height="14" rx="7" class="track"/>`;
      out += `<rect x="${labelW}" y="${y + 3}" width="${w.toFixed(1)}" height="14" rx="7" class="bar ${cls}" style="--d:${n * 40}ms"${key === 'itermoth' ? ' fill="url(#gradMoth)"' : ''}/>`;
      out += `<text x="${labelW + barMax + 10}" y="${y + 14}" font-size="12.5" font-weight="700">${rel.toFixed(2)}x <tspan class="muted" font-weight="400">${r[key].toLocaleString('en-US')}/s</tspan></text>`;
      y += rowH;
      n++;
    }
    y += 18;
  }
  return `${out}</svg>`;
}

function sizeSvg() {
  const rows = [
    ['itermoth', size.itermoth.gzip, 'bar-itermoth'],
    [`core-js-pure ${size['core-js-pure'].version}`, size['core-js-pure'].gzip, 'bar-alt'],
    [`es-iterator-helpers ${size['es-iterator-helpers'].version}`, size['es-iterator-helpers'].gzip, 'bar-alt'],
  ];
  const W = 560;
  const max = Math.max(...rows.map((r) => /** @type {number} */ (r[1])));
  let out = `<svg class="chart" viewBox="0 0 ${W} ${rows.length * 70}" width="100%" style="display:block" role="img" aria-labelledby="size-svg-title"><title id="size-svg-title">Minified and gzipped size</title>
<defs><linearGradient id="gradMoth2" x1="0" x2="1"><stop offset="0" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--a-gold)"/></linearGradient></defs>`;
  rows.forEach(([label, bytes, cls], i) => {
    const y = i * 70;
    const w = Math.max(6, (/** @type {number} */ (bytes) / max) * (W - 90));
    out += `<text x="0" y="${y + 18}" font-size="14" class="muted"${i === 0 ? ' font-weight="700" style="fill:var(--fg-strong)"' : ''}>${esc(String(label))}</text>`;
    out += `<rect x="0" y="${y + 28}" width="${W - 90}" height="22" rx="11" class="track"/>`;
    out += `<rect x="0" y="${y + 28}" width="${w.toFixed(1)}" height="22" rx="11" class="bar ${cls}" style="--d:${i * 120}ms"${i === 0 ? ' fill="url(#gradMoth2)"' : ''}/>`;
    out += `<text x="${W}" y="${y + 45}" text-anchor="end" font-size="15" font-weight="700">${(/** @type {number} */ (bytes) / 1000).toFixed(1)} kB</text>`;
  });
  return `${out}</svg>`;
}

const moduleCode = `${libraryBundle()}
${read('site/highlight.js').replace(/^export function /m, 'function ')}
${read('site/playground.js').replace(/^export function /m, 'function ')}
const T = JSON.parse(document.getElementById('i18n-data').textContent);
setupSite(window.V, itermoth.spec, T, highlight);
window.V.start();
${read('site/effects.js').replace(/^export function /m, 'function ')}
${read('site/garden.js').replace(/^export function /m, 'function ')}
setupEffects(document.documentElement.lang);
setupGarden(itermoth);
window.itermoth = itermoth;`;

/** Comparison table rows. Every fact here was checked by installing the packages (see README). @param {(k: string) => string} t */
function cmpRows(t) {
  const yes = `<span class="yes" role="img" aria-label="${esc(t('cmp.yes'))}">${icon('check')}</span>`;
  const no = `<span class="no" role="img" aria-label="${esc(t('cmp.no'))}">${icon('x')}</span>`;
  const kb = (/** @type {number} */ b) => `${(b / 1000).toFixed(1)} kB`;
  const rel = (/** @type {string} */ k) => {
    const r = bench.results['map + filter + take + reduce'];
    return `${(r[k] / r.native).toFixed(2)}x`;
  };
  const rows = [
    ['cmp.row.fns', yes, yes, yes],
    ['cmp.row.native', yes, no, yes],
    ['cmp.row.concat', yes, yes, yes],
    ['cmp.row.deps', '0', '0', '16'],
    ['cmp.row.size', kb(size.itermoth.gzip), kb(size['core-js-pure'].gzip), kb(size['es-iterator-helpers'].gzip)],
    ['cmp.row.speed', rel('itermoth'), rel('core-js-pure'), rel('es-iterator-helpers')],
  ];
  return rows.map(([k, a, b, c]) => `<tr><th scope="row">${t(k)}</th><td class="hl">${a}</td><td>${b}</td><td>${c}</td></tr>`).join(String.fromCharCode(10));
}

const missing = new Set();
const pages = [];
for (const L of LANGS) {
  /** @type {Record<string, string>} */
  const strings = { ...en, ...json(`site/i18n/${L.code}.json`) };
  for (const k of Object.keys(en)) if (!k.startsWith('404.') && !(k in json(`site/i18n/${L.code}.json`))) missing.add(`${L.code}:${k}`);
  const t = (/** @type {string} */ k) => {
    if (!(k in strings)) throw new Error(`unknown string ${k}`);
    return strings[k];
  };
  const base = L.dir ? '../' : '';
  const canonical = SITE + L.dir;
  const alternates = [
    ...LANGS.map((x) => `<link rel="alternate" hreflang="${x.hreflang ?? x.code}" href="${SITE + x.dir}">`),
    `<link rel="alternate" hreflang="x-default" href="${SITE}">`,
  ].join('\n');
  const graph = [
    {
      '@type': 'SoftwareSourceCode',
      name: 'itermoth',
      description: stripTags(t('meta.description')),
      url: canonical,
      codeRepository: 'https://github.com/kwy404/itermoth',
      programmingLanguage: 'JavaScript',
      runtimePlatform: 'Node.js, Bun, Deno, browsers',
      license: 'https://opensource.org/licenses/MIT',
      version: pkg.version,
      inLanguage: L.hreflang ?? L.code,
      author: { '@type': 'Person', name: 'Alexandre Kohler', url: 'https://github.com/kwy404' },
    },
    {
      '@type': 'FAQPage',
      inLanguage: L.hreflang ?? L.code,
      mainEntity: [1, 2, 3, 4, 5, 6].map((n) => ({
        '@type': 'Question',
        name: stripTags(t(`faq.q${n}`)),
        acceptedAnswer: { '@type': 'Answer', text: stripTags(t(`faq.a${n}`)) },
      })),
    },
  ];
  if (L.dir) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'itermoth', item: SITE },
        { '@type': 'ListItem', position: 2, name: json(`site/i18n/${L.code}.json`)['lang.name'] ?? L.code, item: canonical },
      ],
    });
  }
  const jsonld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  const langdata = JSON.stringify(
    LANGS.map((x) => ({ code: x.code, name: json(`site/i18n/${x.code}.json`)['lang.name'] ?? x.code, href: base + x.dir, current: x.code === L.code })),
  ).replace(/</g, '\\u003c');
  const redirect = L.code === 'en'
    ? `try {
    var chosen = localStorage.getItem('itermoth:lang');
    var wanted = chosen || String((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
    if (wanted === 'pt' || wanted === 'es' || wanted === 'ja') location.replace(wanted + '/' + location.hash);
  } catch (e) {}`
    : '';
  const tabs = Object.entries(TAB_KEYS)
    .map(([id, key], i) => `<button type="button" role="tab" class="wt" id="tab-${id}" aria-controls="panel-${id}" :aria-selected="String($store.tabs.current === '${id}')" :tabindex="$store.tabs.current === '${id}' ? 0 : -1" aria-selected="${i === 0}" @click="$store.tabs.current = '${id}'">${icon('code')}${t(key)}</button>`)
    .join('\n      ');
  const panels = Object.entries(EXAMPLES)
    .map(([id, code], i) => `<div role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}" tabindex="0" v-show="$store.tabs.current === '${id}'"${i ? ' style="display:none"' : ''}>
      <pre v-pre><code id="code-${id}">${lined(code)}</code></pre>
    </div>`)
    .join('\n    ');
  const apirows = API.map(([sig, ret, key]) => `<tr><td>${esc(sig)}</td><td><code>${esc(ret)}</code></td><td>${t(key)}</td></tr>`).join('\n');
  const faq = [1, 2, 3, 4, 5, 6]
    .map((n) => `<div class="faq-item"><h3><button type="button" id="faq-b${n}" aria-controls="faq-a${n}" :aria-expanded="String(open === ${n})" aria-expanded="${n === 1}" @click="open = open === ${n} ? 0 : ${n}"><span>${t(`faq.q${n}`)}</span>${icon('plus')}</button></h3><div id="faq-a${n}" role="region" aria-labelledby="faq-b${n}" class="answer" v-show="open === ${n}"${n === 1 ? '' : ' style="display:none"'}><p style="margin:0">${t(`faq.a${n}`)}</p></div></div>`)
    .join('\n');
  /** @type {Record<string, string>} */
  const values = {
    lang: L.hreflang ?? L.code,
    locale: L.locale,
    canonical,
    alternates,
    base,
    home: base || './',
    jsonld,
    redirect,
    monsoon: MONSOON,
    voodoo: VOODOO,
    langdata,
    langshort: L.short,
    moth: mothSvg,
    sizeKb: (size.itermoth.gzip / 1000).toFixed(1),
    tabs,
    panels,
    apirows,
    benchsvg: benchSvg(),
    sizesvg: sizeSvg(),
    machine: esc(`${bench.cpu}, ${bench.platform}, Node ${bench.node}`),
    faq,
    palette,
    themeicons,
    version: pkg.version,
    mothsmall: mothSvg,
    mothglow: art.mothGlow('mh'),
    backdrop: art.gardenBackdrop('gb'),
    lampart: art.lamp('lp'),
    artempty: art.artEmpty('em'),
    arttape: art.artTape('tp'),
    artclose: art.artClose('cl'),
    artswitch: art.artSwitch('sw'),
    artscale: art.artScale('sc'),
    artlamp: art.artLamp('cj'),
    dots: Array.from({ length: 100 }, (_, i) => `<i style="--d:${(i * 37) % 100}"></i>`).join(''),
    typescode: highlight(TYPES_CODE),
    installcode: highlight(INSTALL_CODE),
    corejsv: size['core-js-pure'].version,
    esihv: size['es-iterator-helpers'].version,
    cmprows: cmpRows(t),
    howto1: highlight(HOWTO[0]),
    howto2: highlight(HOWTO[1]),
    howto3: highlight(HOWTO[2]),
    footlangs: LANGS.map((x) => `<li><a href="${base + x.dir || './'}" hreflang="${x.hreflang ?? x.code}" lang="${x.hreflang ?? x.code}" data-lang="${x.code}">${esc(json(`site/i18n/${x.code}.json`)['lang.name'] ?? x.code)}</a></li>`).join(''),
    module: moduleCode.replace("JSON.parse(document.getElementById('i18n-data').textContent)", () =>
      JSON.stringify(Object.fromEntries(Object.entries(strings).filter(([k]) => k.startsWith('pg.')))).replace(/</g, LT),
    ),
  };
  let html = read('site/template.html');
  html = html.replace(/\{\{([tijv]):([\w.\-]+)\}\}/g, (_, kind, key) => {
    if (kind === 'i') return icon(key);
    if (kind === 'v') {
      if (!(key in values)) throw new Error(`unknown value ${key}`);
      return values[key];
    }
    if (kind === 'j') return esc(t(key).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
    // Strings with markup are trusted HTML from site/i18n; the rest is escaped.
    return /<[a-z]/i.test(t(key)) ? t(key) : esc(t(key));
  });
  const left = html.match(/\{\{[tijv]:[^}]*\}\}/);
  if (left) throw new Error(`unreplaced placeholder ${left[0]}`);
  mkdirSync(root + 'docs/' + L.dir, { recursive: true });
  writeFileSync(root + 'docs/' + L.dir + 'index.html', html);
  pages.push(SITE + L.dir);
}

// 404, sitemap, robots, .nojekyll
const t404 = (/** @type {string} */ k) => en[k];
writeFileSync(
  root + 'docs/404.html',
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t404('404.title'))} | itermoth</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<script>(function () { var h = document.documentElement, t = ''; try { t = String(localStorage.getItem('voodoo:theme') || '').replace(/"/g, ''); } catch (e) {} if (t === 'dark' || t === 'light') h.setAttribute('data-theme', t); else t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; document.querySelector('meta[name="color-scheme"]').setAttribute('content', 'only ' + t); h.style.colorScheme = 'only ' + t; })();</script>
<link rel="icon" href="/itermoth/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600&family=Hanken+Grotesk:wght@400..700&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/monsooncss@${MONSOON}/dist/monsoon.min.css">
<style>
${palette}
:root { --seed: #7c5cff; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; color: var(--fg); font-family: 'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif; overflow: hidden; background: radial-gradient(60% 50% at 70% 20%, var(--glow-2), transparent 70%), radial-gradient(50% 50% at 20% 90%, var(--glow-1), transparent 70%), linear-gradient(180deg, var(--sky-1), var(--sky-2)); }
main { text-align: center; padding: 32px; max-width: 560px; }
.art { width: min(380px, 90vw); height: auto; overflow: visible; }
h1 { color: var(--fg-strong); font-family: 'Fraunces', Georgia, serif; font-weight: 300; font-size: clamp(2.2rem, 6vw, 3.4rem); letter-spacing: -0.02em; line-height: 1.05; margin: 12px 0 10px; }
p { color: var(--fg-muted); }
a.home { display: inline-flex; margin-top: 18px; padding: 15px 26px; border-radius: 99px; color: var(--on-lamp); text-decoration: none; font-weight: 650; background: radial-gradient(120% 140% at 30% 20%, var(--lamp-btn-2), var(--lamp-btn) 60%); box-shadow: 0 10px 40px -8px var(--g-lamp); }
a.home:focus-visible { outline: 2px solid var(--g-lamp); outline-offset: 3px; }
.g-bob { animation: bob 5s ease-in-out infinite; transform-box: fill-box; }
@keyframes bob { 50% { transform: translate(-6px, -8px) rotate(6deg); } }
@media (prefers-reduced-motion: reduce) { .g-bob { animation: none; } }
:root { color-scheme: only light !important; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: only dark !important; } }
:root[data-theme="light"], :root.light { color-scheme: only light !important; }
:root[data-theme="dark"], :root.dark { color-scheme: only dark !important; }
</style>
</head>
<body>
<main>
${art.art404('nf')}
<h1>${esc(t404('404.title'))}</h1>
<p>${esc(t404('404.body'))}</p>
<a class="home" href="/itermoth/">${esc(t404('404.back'))}</a>
</main>
</body>
</html>
`,
);
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  root + 'docs/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .map(
    (url) => `  <url>
    <loc>${url}</loc>
    <lastmod>${today}</lastmod>
${LANGS.map((x) => `    <xhtml:link rel="alternate" hreflang="${x.hreflang ?? x.code}" href="${SITE + x.dir}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}"/>
  </url>`,
  )
  .join('\n')}
</urlset>
`,
);
writeFileSync(root + 'docs/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
writeFileSync(root + 'docs/.nojekyll', '');
if (missing.size) console.warn(`untranslated strings fall back to English: ${[...missing].join(', ')}`);
console.log(`site written: ${pages.join(', ')}`);
