// Benchmarks: itermoth against native Iterator helpers, plain loops and, when
// they are installed somewhere, core-js-pure and es-iterator-helpers.
//
//   node bench/run.mjs
//   ITERMOTH_ALTS=/path/to/dir/with/node_modules node bench/run.mjs
//
// The alternatives are not dependencies of this package; install them in a
// scratch directory and point ITERMOTH_ALTS at it.

import { createRequire } from 'node:module';
import { join } from 'node:path';
import * as M from '../src/index.js';
import * as I from '../src/impl.js';

const N = 10_000;
const data = Array.from({ length: N }, (_, i) => i);
const double = (/** @type {number} */ x) => x * 2;
const odd = (/** @type {number} */ x) => x % 3 !== 0;
const add = (/** @type {number} */ a, /** @type {number} */ b) => a + b;
const pair = (/** @type {number} */ x) => [x, x];
const late = (/** @type {number} */ x) => x === N - 10;

/** @type {Record<string, Record<string, () => unknown>>} */
const suites = {
  'map + filter + take + reduce': {
    'plain loop': () => {
      let sum = 0;
      let taken = 0;
      for (const x of data) {
        const y = x * 2;
        if (y % 3 === 0) continue;
        if (taken++ === 5000) break;
        sum += y;
      }
      return sum;
    },
    native: () => data.values().map(double).filter(odd).take(5000).reduce(add, 0),
    itermoth: () => M.reduce(M.take(M.filter(M.map(data, double), odd), 5000), add, 0),
    'itermoth spec code': () =>
      I.reduceImpl(I.takeImpl(I.filterImpl(I.mapImpl(data.values(), double), odd), 5000), add, true, 0),
  },
  'map + toArray': {
    'plain loop': () => {
      const out = [];
      for (const x of data) out.push(x * 2);
      return out;
    },
    native: () => data.values().map(double).toArray(),
    itermoth: () => M.toArray(M.map(data, double)),
    'itermoth spec code': () => I.toArrayImpl(I.mapImpl(data.values(), double)),
  },
  'flatMap + toArray': {
    'plain loop': () => {
      const out = [];
      for (const x of data) for (const y of pair(x)) out.push(y);
      return out;
    },
    native: () => data.values().flatMap(pair).toArray(),
    itermoth: () => M.toArray(M.flatMap(data, pair)),
    'itermoth spec code': () => I.toArrayImpl(I.flatMapImpl(data.values(), pair)),
  },
  'find near the end': {
    'plain loop': () => {
      for (const x of data) if (late(x)) return x;
      return undefined;
    },
    native: () => data.values().find(late),
    itermoth: () => M.find(data, late),
    'itermoth spec code': () => I.findImpl(data.values(), late),
  },
};

/** @type {Record<string, string>} */
let altVersions = {};

// Optional alternatives.
const altDir = process.env.ITERMOTH_ALTS;
if (altDir) {
  const require = createRequire(join(altDir, 'noop.js'));
  /** @type {Record<string, string>} */
  const versions = {};
  try {
    const CoreIterator = require('core-js-pure/actual/iterator');
    versions['core-js-pure'] = require('core-js-pure/package.json').version;
    const C = (/** @type {Iterable<number>} */ src) => CoreIterator.from(src);
    suites['map + filter + take + reduce']['core-js-pure'] = () =>
      C(data).map(double).filter(odd).take(5000).reduce(add, 0);
    suites['map + toArray']['core-js-pure'] = () => C(data).map(double).toArray();
    suites['flatMap + toArray']['core-js-pure'] = () => C(data).flatMap(pair).toArray();
    suites['find near the end']['core-js-pure'] = () => C(data).find(late);
  } catch (error) {
    console.error('core-js-pure not found:', /** @type {Error} */ (error).message);
  }
  try {
    const impl = (/** @type {string} */ name) =>
      require(`es-iterator-helpers/Iterator.prototype.${name}/implementation`);
    const [map, filter, take, reduce, toArray, flatMap, find] = ['map', 'filter', 'take', 'reduce', 'toArray', 'flatMap', 'find'].map(impl);
    versions['es-iterator-helpers'] = require('es-iterator-helpers/package.json').version;
    const call = Reflect.apply;
    suites['map + filter + take + reduce']['es-iterator-helpers'] = () =>
      call(reduce, call(take, call(filter, call(map, data.values(), [double]), [odd]), [5000]), [add, 0]);
    suites['map + toArray']['es-iterator-helpers'] = () => call(toArray, call(map, data.values(), [double]), []);
    suites['flatMap + toArray']['es-iterator-helpers'] = () => call(toArray, call(flatMap, data.values(), [pair]), []);
    suites['find near the end']['es-iterator-helpers'] = () => call(find, data.values(), [late]);
  } catch (error) {
    console.error('es-iterator-helpers not found:', /** @type {Error} */ (error).message);
  }
  console.log('alternatives:', JSON.stringify(versions));
  altVersions = versions;
}

/** Runs fn repeatedly for about `ms` and returns operations per second. */
function measure(/** @type {() => unknown} */ fn, ms = 300) {
  let ops = 0;
  const start = performance.now();
  let now = start;
  while (now - start < ms) {
    for (let i = 0; i < 10; i++) fn();
    ops += 10;
    now = performance.now();
  }
  return (ops * 1000) / (now - start);
}

/** @type {Record<string, Record<string, number>>} */
const all = {};
const hasNative = typeof Iterator === 'function' && typeof Iterator.prototype.map === 'function';
console.log(`node ${process.version}, ${process.platform} ${process.arch}, ${N} items per op, median of 7 runs after warmup`);

for (const [suite, cases] of Object.entries(suites)) {
  console.log(`\n${suite}`);
  /** @type {Record<string, number>} */
  const results = {};
  for (const [name, fn] of Object.entries(cases)) {
    if (name === 'native' && !hasNative) continue;
    const expected = JSON.stringify(cases['plain loop']());
    if (JSON.stringify(fn()) !== expected) throw new Error(`${suite} / ${name}: wrong result`);
    measure(fn, 200); // warmup
    const runs = Array.from({ length: 7 }, () => measure(fn)).sort((a, b) => a - b);
    results[name] = runs[3];
  }
  all[suite] = results;
  const base = results.native ?? results['plain loop'];
  for (const [name, ops] of Object.entries(results)) {
    const rel = (ops / base).toFixed(2);
    console.log(`  ${name.padEnd(22)} ${ops.toFixed(0).padStart(8)} ops/s  ${rel}x ${results.native ? 'native' : 'loop'}`);
  }
}

// node bench/run.mjs --json site/bench.json  writes the numbers for the site.
const jsonAt = process.argv.indexOf('--json');
if (jsonAt !== -1) {
  const { writeFileSync } = await import('node:fs');
  const { cpus } = await import('node:os');
  const out = {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    cpu: cpus()[0]?.model.trim(),
    items: N,
    alternatives: altVersions,
    results: Object.fromEntries(
      Object.entries(all).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, o]) => [n, Math.round(o)]))]),
    ),
  };
  writeFileSync(process.argv[jsonAt + 1], `${JSON.stringify(out, null, 2)}\n`);
}
