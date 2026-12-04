// Conformance tests written from the spec text. Section numbers refer to
// ECMA-262 2025, 27.1 (Iteration). The cases follow the shape of the test262
// directories built-ins/Iterator/prototype/<method>/ and built-ins/Iterator/
// concat/, rewritten here as data and assertions of our own.

import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../src/impl.js';
import * as M from '../src/index.js';
import { tracked, Boom } from './helpers.js';

/** Yields 0, 1, 2, ... and records how it ended. */
function counter() {
  const state = { pulled: 0, closed: 0 };
  const it = {
    next() {
      return { value: state.pulled++, done: false };
    },
    return() {
      state.closed++;
      return {};
    },
  };
  return { it, state };
}

/** Both the spec code (receiver first) and the public standalone API. */
const flavors = [
  {
    name: 'impl',
    ...Object.fromEntries(
      Object.entries({
        map: I.mapImpl,
        filter: I.filterImpl,
        take: I.takeImpl,
        drop: I.dropImpl,
        flatMap: I.flatMapImpl,
        /** @param {any} O @param {any} fn @param {any[]} rest */
        reduce: (O, fn, ...rest) => (rest.length ? I.reduceImpl(O, fn, true, rest[0]) : I.reduceImpl(O, fn, false)),
        toArray: I.toArrayImpl,
        forEach: I.forEachImpl,
        some: I.someImpl,
        every: I.everyImpl,
        find: I.findImpl,
      }).map(([k, f]) => [k, (/** @type {unknown} */ src, /** @type {any[]} */ ...a) => /** @type {any} */ (f)(I.open(src, true), ...a)]),
    ),
  },
  { name: 'public', ...M },
];

for (const F of flavors) {
  const t = (/** @type {string} */ title, /** @type {() => void} */ fn) => test(`[${F.name}] ${title}`, fn);

  t('map is lazy: nothing is pulled until next()', () => {
    const { it, state } = counter();
    const h = F.map(it, (/** @type {number} */ x) => x * 2);
    assert.equal(state.pulled, 0);
    assert.deepEqual(h.next(), { value: 0, done: false });
    assert.deepEqual(h.next(), { value: 2, done: false });
    assert.equal(state.pulled, 2);
  });

  t('map passes (value, index) and calls with undefined this', () => {
    /** @type {unknown[]} */
    const seen = [];
    F.toArray(
      F.map(['a', 'b'], function (/** @type {unknown[]} */ ...args) {
        // @ts-ignore
        seen.push([this, ...args]);
      }),
    );
    assert.deepEqual(seen, [
      [undefined, 'a', 0],
      [undefined, 'b', 1],
    ]);
  });

  t('filter keeps truthy and counts every value', () => {
    /** @type {number[]} */
    const idx = [];
    const out = F.toArray(
      F.filter([5, 6, 7, 8], (/** @type {number} */ v, /** @type {number} */ i) => {
        idx.push(i);
        return v % 2 ? 'yes' : 0;
      }),
    );
    assert.deepEqual(out, [5, 7]);
    assert.deepEqual(idx, [0, 1, 2, 3]);
  });

  t('take closes the source after the limit, not when exhausted', () => {
    const { it, state } = counter();
    const h = F.take(it, 2);
    assert.deepEqual([h.next().value, h.next().value], [0, 1]);
    assert.equal(state.closed, 0);
    assert.deepEqual(h.next(), { value: undefined, done: true });
    assert.equal(state.closed, 1);
    assert.equal(state.pulled, 2);
    h.next();
    assert.equal(state.closed, 1);

    const log = /** @type {string[]} */ ([]);
    F.toArray(F.take(tracked(log, [1]), 5));
    assert.equal(log.includes('src.return()'), false, 'exhausted source is not closed');
  });

  t('take(0) closes on the first next() without pulling', () => {
    const { it, state } = counter();
    const h = F.take(it, 0);
    assert.equal(state.closed, 0);
    assert.deepEqual(h.next(), { value: undefined, done: true });
    assert.deepEqual([state.pulled, state.closed], [0, 1]);
  });

  t('take and drop accept Infinity, fractions and numeric strings', () => {
    assert.deepEqual(F.toArray(F.take([1, 2, 3], Infinity)), [1, 2, 3]);
    assert.deepEqual(F.toArray(F.take([1, 2, 3], 1.9)), [1]);
    assert.deepEqual(F.toArray(F.take([1, 2, 3], '2')), [1, 2]);
    assert.deepEqual(F.toArray(F.take([1, 2, 3], -0.5)), []);
    assert.deepEqual(F.toArray(F.drop([1, 2, 3], Infinity)), []);
    assert.deepEqual(F.toArray(F.drop([1, 2, 3], '1')), [2, 3]);
    assert.deepEqual(F.toArray(F.drop([1, 2, 3], 0)), [1, 2, 3]);
  });

  for (const name of /** @type {const} */ (['take', 'drop'])) {
    t(`${name}: RangeError for NaN and negatives, source closed first`, () => {
      for (const bad of [NaN, -1, -Infinity, 'x', undefined, {}]) {
        const { it, state } = counter();
        assert.throws(() => F[name](it, bad), RangeError);
        assert.equal(state.closed, 1, String(bad));
        assert.equal(state.pulled, 0);
      }
    });

    t(`${name}: ToNumber errors close the source and propagate`, () => {
      for (const bad of [1n, Symbol('s'), { valueOf() { throw new Boom('valueOf'); } }]) {
        const { it, state } = counter();
        assert.throws(() => F[name](it, bad), bad instanceof Object ? Boom : TypeError);
        assert.equal(state.closed, 1);
      }
    });
  }

  t('drop skips without reading value', () => {
    const log = /** @type {string[]} */ ([]);
    const h = F.drop(tracked(log, [1, 2, 3]), 2);
    assert.deepEqual(h.next(), { value: 3, done: false });
    assert.equal(log.filter((l) => l === 'src.result.value').length, 1);
  });

  t('flatMap flattens iterables and iterators, rejects strings', () => {
    assert.deepEqual(F.toArray(F.flatMap([1, 2], (/** @type {number} */ x) => [x, x])), [1, 1, 2, 2]);
    assert.deepEqual(
      F.toArray(F.flatMap([1], () => ({ next: () => ({ done: true }) }))),
      [],
    );
    assert.deepEqual(F.toArray(F.flatMap([1], () => new String('ab'))), ['a', 'b']);
    const { it, state } = counter();
    assert.throws(() => F.toArray(F.flatMap(it, () => 'ab')), TypeError);
    assert.equal(state.closed, 1);
  });

  t('flatMap return() closes inner then outer', () => {
    const log = /** @type {string[]} */ ([]);
    const h = F.flatMap(tracked(log, [1, 2]), () => tracked(log, [9, 9], { name: 'in' }));
    h.next();
    log.length = 0;
    h.return();
    assert.deepEqual(log, ['get in.return', 'in.return()', 'get src.return', 'src.return()']);
  });

  t('callback errors close the source and keep the original error', () => {
    for (const name of /** @type {const} */ (['map', 'filter', 'flatMap', 'forEach', 'some', 'every', 'find'])) {
      const log = /** @type {string[]} */ ([]);
      const src = tracked(log, [1, 2], { ret: 'throws' });
      const call = () => {
        const r = F[name](src, () => {
          throw new Boom('cb');
        });
        if (r && typeof r.next === 'function') r.next();
      };
      assert.throws(call, /boom at cb/, name);
      assert.ok(log.includes('src.return()'), name);
    }
    const log = /** @type {string[]} */ ([]);
    assert.throws(
      () =>
        F.reduce(tracked(log, [1, 2]), () => {
          throw new Boom('cb');
        }),
      /boom at cb/,
    );
    assert.ok(log.includes('src.return()'));
  });

  t('non-callable callbacks are a TypeError and close the source first', () => {
    for (const name of /** @type {const} */ (['map', 'filter', 'flatMap', 'reduce', 'forEach', 'some', 'every', 'find'])) {
      for (const bad of [undefined, null, 1, 'f', {}, Symbol.iterator]) {
        const { it, state } = counter();
        const expected = F.name === 'impl' ? { name: 'TypeError', message: `${name}: callback is not a function` } : TypeError;
        assert.throws(() => F[name](it, bad), expected);
        assert.equal(state.closed, 1, name);
        assert.equal(state.pulled, 0, name);
      }
    }
  });

  t('the source is not closed when exhausted, or when next() throws', () => {
    const log = /** @type {string[]} */ ([]);
    F.toArray(F.map(tracked(log, [1, 2]), (/** @type {unknown} */ x) => x));
    assert.equal(log.includes('src.return()'), false);
    const log2 = /** @type {string[]} */ ([]);
    assert.throws(() => F.toArray(F.map(tracked(log2, [1, 2], { nextThrowsAt: 1 }), (/** @type {unknown} */ x) => x)), Boom);
    assert.equal(log2.includes('src.return()'), false);
  });

  t('return() before the first next() closes the source once', () => {
    const { it, state } = counter();
    const h = F.map(it, (/** @type {unknown} */ x) => x);
    assert.deepEqual(h.return(), { value: undefined, done: true });
    assert.deepEqual(h.return(), { value: undefined, done: true });
    assert.deepEqual(h.next(), { value: undefined, done: true });
    assert.deepEqual([state.pulled, state.closed], [0, 1]);
  });

  t('return() in the middle closes once; later calls are no-ops', () => {
    const { it, state } = counter();
    const h = F.filter(it, () => true);
    h.next();
    assert.deepEqual(h.return(), { value: undefined, done: true });
    h.return();
    assert.equal(state.closed, 1);
  });

  t('reduce with and without an initial value', () => {
    assert.equal(F.reduce([1, 2, 3], (/** @type {number} */ a, /** @type {number} */ b) => a + b), 6);
    assert.equal(F.reduce([1, 2, 3], (/** @type {number} */ a, /** @type {number} */ b) => a + b, 10), 16);
    assert.equal(F.reduce([], () => 0, undefined), undefined, 'explicit undefined counts as given');
    assert.throws(() => F.reduce([], () => 0), { name: 'TypeError' });
    /** @type {number[]} */
    const idx = [];
    F.reduce([5, 6, 7], (/** @type {number} */ a, /** @type {number} */ _, /** @type {number} */ i) => (idx.push(i), a));
    assert.deepEqual(idx, [1, 2]);
  });

  t('some, every, find stop early and close; do not close when exhausted', () => {
    for (const [name, pred, expected] of /** @type {const} */ ([
      ['some', (/** @type {number} */ x) => x === 3, true],
      ['every', (/** @type {number} */ x) => x < 3, false],
      ['find', (/** @type {number} */ x) => x === 3, 3],
    ])) {
      const { it, state } = counter();
      assert.equal(F[name](it, pred), expected);
      assert.deepEqual([state.pulled, state.closed], [4, 1], name);
    }
    assert.equal(F.some([1], () => false), false);
    assert.equal(F.every([1], () => true), true);
    assert.equal(F.find([1], () => false), undefined);
    assert.equal(F.every([], () => false), true);
  });

  t('early exit close: a throwing or non-object return() surfaces', () => {
    assert.throws(() => F.some(tracked([], [1], { ret: 'throws' }), () => true), Boom);
    assert.throws(() => F.find(tracked([], [1], { ret: 'primitive' }), () => true), TypeError);
    assert.throws(() => F.every(tracked([], [1], { ret: 'not-callable' }), () => false), TypeError);
    assert.equal(F.some(tracked([], [1], { ret: 'missing' }), () => true), true);
  });

  t('forEach returns undefined and passes indexes', () => {
    /** @type {unknown[]} */
    const seen = [];
    assert.equal(F.forEach(['x', 'y'], (/** @type {unknown} */ v, /** @type {number} */ i) => seen.push([v, i])), undefined);
    assert.deepEqual(seen, [['x', 0], ['y', 1]]);
  });

  t('toArray builds a fresh array', () => {
    assert.deepEqual(F.toArray(new Set([1, 2])), [1, 2]);
    assert.deepEqual(F.toArray([]), []);
  });

  t('iterator results that are not objects are a TypeError', () => {
    assert.throws(() => F.toArray({ next: () => 1 }), TypeError);
    assert.throws(() => F.toArray({ next: 1 }), TypeError);
  });

  t('next is read once, when the helper is created', () => {
    let reads = 0;
    let i = 0;
    const it = {
      get next() {
        reads++;
        return () => ({ value: i, done: i++ > 2 });
      },
    };
    const h = F.map(it, (/** @type {unknown} */ x) => x);
    assert.equal(reads, 1);
    F.toArray(h);
    assert.equal(reads, 1);
  });
}

test('helper objects: prototype chain, tag and own methods', () => {
  const h = I.mapImpl([1][Symbol.iterator](), (/** @type {unknown} */ x) => x);
  const proto = Object.getPrototypeOf(h);
  assert.equal(Object.getPrototypeOf(proto), I.IteratorPrototype);
  assert.equal(Object.prototype.toString.call(h), '[object Iterator Helper]');
  assert.deepEqual(Object.getOwnPropertyNames(proto).sort(), ['next', 'return']);
  assert.equal(h[Symbol.iterator](), h);
  assert.throws(() => proto.next.call({}), TypeError);
  assert.throws(() => proto.return.call({}), TypeError);
});

test('standalone functions take arrays, Sets, Maps, strings and generators', () => {
  assert.deepEqual(M.toArray(M.map('a\u{1F600}', (/** @type {string} */ c) => c.length)), [1, 2]);
  assert.deepEqual(M.toArray(new Map([[1, 2]])), [[1, 2]]);
  assert.deepEqual(M.toArray(M.take((function* () { yield* [1, 2, 3]; })(), 2)), [1, 2]);
  for (const bad of [null, undefined, 1, true, Symbol('s')]) {
    assert.throws(() => M.map(bad, (/** @type {unknown} */ x) => x), TypeError);
  }
  assert.throws(() => M.toArray({ [Symbol.iterator]: 1 }), TypeError);
  assert.throws(() => M.toArray({ [Symbol.iterator]: () => 1 }), TypeError);
});

test('from: returns Iterator.prototype iterators as is, wraps the rest', () => {
  const gen = (function* () { yield 1; })();
  assert.equal(I.fromImpl(gen), gen);
  assert.equal(M.from(gen), gen);
  const plain = { next: () => ({ value: 1, done: false }) };
  const w = I.fromImpl(plain);
  assert.notEqual(w, plain);
  assert.equal(Object.getPrototypeOf(Object.getPrototypeOf(w)), I.IteratorPrototype);
  assert.deepEqual(w.next(), { value: 1, done: false });
  assert.deepEqual(w.return(), { value: undefined, done: true });
  assert.deepEqual(I.toArrayImpl(I.fromImpl('ab')), ['a', 'b']);
  assert.throws(() => I.fromImpl(1), TypeError);
  assert.throws(() => I.fromImpl({ next() {}, return: 1 }).return(), TypeError);
});

for (const [label, concat] of /** @type {const} */ ([
  ['impl', (/** @type {unknown[]} */ ...a) => I.concatImpl(a)],
  ['public', M.concat],
])) {
  test(`[${label}] concat: values in order, empty call, arrays and iterables`, () => {
    assert.deepEqual(I.toArrayImpl(concat([1, 2], new Set([3]), [], { [Symbol.iterator]: () => [4][Symbol.iterator]() })), [1, 2, 3, 4]);
    assert.deepEqual(I.toArrayImpl(concat()), []);
    const h = concat([1]);
    assert.equal(Object.prototype.toString.call(h), '[object Iterator Helper]');
  });

  test(`[${label}] concat: arguments are validated eagerly, opened lazily`, () => {
    for (const bad of [1, 'ab', null, undefined, {}, { [Symbol.iterator]: 1 }]) {
      assert.throws(() => concat([1], bad), TypeError);
    }
    let opened = 0;
    const lazy = {
      [Symbol.iterator]() {
        opened++;
        return [7][Symbol.iterator]();
      },
    };
    const h = concat([1], lazy);
    assert.equal(opened, 0);
    assert.deepEqual(h.next(), { value: 1, done: false });
    assert.equal(opened, 0);
    assert.deepEqual(h.next(), { value: 7, done: false });
    assert.equal(opened, 1);
  });

  test(`[${label}] concat: method captured at call time, not re-read`, () => {
    let reads = 0;
    const item = {
      get [Symbol.iterator]() {
        reads++;
        return () => [1][Symbol.iterator]();
      },
    };
    const h = concat(item);
    assert.equal(reads, 1);
    I.toArrayImpl(h);
    assert.equal(reads, 1);
  });

  test(`[${label}] concat: return() closes only the open inner iterator`, () => {
    const log = /** @type {string[]} */ ([]);
    const a = { [Symbol.iterator]: () => tracked(log, [1, 2], { name: 'a' }) };
    const b = { [Symbol.iterator]: () => tracked(log, [3], { name: 'b' }) };
    const h = concat(a, b);
    h.next();
    h.return();
    assert.deepEqual(log.filter((l) => l.endsWith('()')), ['a.next()', 'a.return()']);
    assert.deepEqual(h.next(), { value: undefined, done: true });
  });

  test(`[${label}] concat: return() before start opens nothing`, () => {
    let opened = 0;
    const h = concat({ [Symbol.iterator]: () => (opened++, [1][Symbol.iterator]()) });
    assert.deepEqual(h.return(), { value: undefined, done: true });
    assert.deepEqual(h.next(), { value: undefined, done: true });
    assert.equal(opened, 0);
  });

  test(`[${label}] concat: exhausted inners are not closed, bad opens throw`, () => {
    const log = /** @type {string[]} */ ([]);
    const a = { [Symbol.iterator]: () => tracked(log, [1], { name: 'a' }) };
    assert.deepEqual(I.toArrayImpl(concat(a, a)), [1, 1]);
    assert.equal(log.includes('a.return()'), false);
    assert.throws(() => concat({ [Symbol.iterator]: () => 1 }).next(), TypeError);
  });

  test(`[${label}] concat: yields fresh result objects with only the value`, () => {
    const result = { value: 1, done: false, extra: true };
    const h = concat({ [Symbol.iterator]: () => ({ next: () => result }) });
    const r = h.next();
    assert.notEqual(r, result);
    assert.deepEqual(r, { value: 1, done: false });
  });
}

test('concat matches native when the engine has it', { skip: typeof Iterator === 'function' && typeof (/** @type {any} */ (Iterator)).concat === 'function' ? false : 'no native Iterator.concat here' }, () => {
  const native = /** @type {any} */ (Iterator).concat;
  const run = (/** @type {(...a: unknown[]) => any} */ c) => {
    const log = /** @type {string[]} */ ([]);
    const a = { [Symbol.iterator]: () => tracked(log, [1, 2], { name: 'a' }) };
    const b = { [Symbol.iterator]: () => tracked(log, [3], { name: 'b', ret: 'throws' }) };
    const h = c(a, b);
    for (let i = 0; i < 3; i++) log.push(JSON.stringify(h.next()));
    try { h.return(); } catch (e) { log.push(String(e)); }
    return log;
  };
  assert.deepEqual(run((...a) => I.concatImpl(a)), run(native));
});
