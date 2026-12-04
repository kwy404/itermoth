// Reports the size of the ESM entry (src/index.js plus src/impl.js) as raw,
// gzipped, and minified + gzipped bytes. Minifying needs terser, which is not
// a dependency: install it in a scratch directory and set ITERMOTH_ALTS.
// With ITERMOTH_ALTS set, the same is measured for the iterator modules of
// core-js-pure and es-iterator-helpers (every file they load, concatenated).
//
//   ITERMOTH_ALTS=/path/to/scratch node scripts/size.mjs

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (/** @type {string} */ p) => readFileSync(root + p, 'utf8');
const gz = (/** @type {string} */ s) => gzipSync(s, { level: 9 }).length;
/** @type {Record<string, unknown>} */
const report = {};

// One module, as a bundler would produce it.
const bundle =
  read('src/impl.js') +
  read('src/index.js').replace(/^import \{[\s\S]*?\} from '\.\/impl\.js';\n/m, '');

const altDir = process.env.ITERMOTH_ALTS;
/** @type {((code: string, module: boolean) => Promise<string>) | undefined} */
let minify;
if (altDir) {
  const require = createRequire(join(altDir, 'noop.js'));
  try {
    const terser = require('terser');
    minify = async (code, module) =>
      (await terser.minify(code, { module, compress: { passes: 2 }, mangle: true })).code ?? '';
  } catch {
    console.error('terser not found in ITERMOTH_ALTS');
  }
}

console.log(`itermoth ESM entry: ${bundle.length} B raw, ${gz(bundle)} B gzip`);
if (minify) {
  const min = await minify(bundle, true);
  console.log(`itermoth ESM entry: ${min.length} B min, ${gz(min)} B min+gzip`);
  report.itermoth = { min: min.length, gzip: gz(min) };
}

if (altDir && minify) {
  const require = createRequire(join(altDir, 'noop.js'));
  /** @param {string} label @param {string[]} entries */
  const measureAlt = async (label, entries) => {
    const before = new Set(Object.keys(require.cache));
    for (const e of entries) require(e);
    const files = Object.keys(require.cache).filter((f) => !before.has(f));
    let min = '';
    for (const f of files) min += (await minify(`__def(function (require, module, exports) {${readFileSync(f, 'utf8')}\n});`, false)) + '\n';
    console.log(`${label}: ${files.length} files, ${min.length} B min, ${gz(min)} B min+gzip`);
    report[label.split(' ')[0]] = { version: label.split(' ')[1], files: files.length, min: min.length, gzip: gz(min) };
  };
  const methods = ['map', 'filter', 'take', 'drop', 'flat-map', 'reduce', 'to-array', 'for-each', 'some', 'every', 'find', 'from', 'concat'];
  await measureAlt(
    `core-js-pure ${require('core-js-pure/package.json').version} (actual/iterator/{same 13})`,
    methods.map((m) => `core-js-pure/actual/iterator/${m}`),
  );
  const names = ['map', 'filter', 'take', 'drop', 'flatMap', 'reduce', 'toArray', 'forEach', 'some', 'every', 'find'];
  await measureAlt(
    `es-iterator-helpers ${require('es-iterator-helpers/package.json').version} (same 13 entries)`,
    [...names.map((m) => `es-iterator-helpers/Iterator.prototype.${m}`), 'es-iterator-helpers/Iterator.from', 'es-iterator-helpers/Iterator.concat'],
  );
}

// node scripts/size.mjs --json site/size.json  writes the numbers for the site.
const jsonAt = process.argv.indexOf('--json');
if (jsonAt !== -1) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(process.argv[jsonAt + 1], `${JSON.stringify(report, null, 2)}\n`);
}
