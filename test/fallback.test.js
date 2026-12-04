// Runs in its own process (node --test isolates files). Removes every native
// iterator helper and the Iterator global before loading the library, the
// way Node 18 and 20 look, then checks the fallback path and install().

import test from 'node:test';
import assert from 'node:assert/strict';

const IteratorPrototype = Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]()));
const NAMES = ['map', 'filter', 'take', 'drop', 'flatMap', 'reduce', 'toArray', 'forEach', 'some', 'every', 'find'];
const LENGTHS = { map: 1, filter: 1, take: 1, drop: 1, flatMap: 1, reduce: 1, toArray: 0, forEach: 1, some: 1, every: 1, find: 1 };

/** @type {Record<string, Function>} */
const saved = {};
const g = /** @type {any} */ (globalThis);
const NativeIterator = g.Iterator;
if (typeof NativeIterator === 'function') {
  for (const name of NAMES) {
    if (typeof IteratorPrototype[name] === 'function') saved[name] = IteratorPrototype[name];
    delete IteratorPrototype[name];
  }
  if (NativeIterator.from) saved.from = NativeIterator.from;
  delete IteratorPrototype.constructor;
  delete IteratorPrototype[Symbol.toStringTag];
}
delete g.Iterator;

const M = await import('../src/index.js');

test('without natives the standalone functions still work', () => {
  const h = M.map([1, 2, 3], (/** @type {number} */ x) => x * 2);
  assert.equal(Object.prototype.toString.call(h), '[object Iterator Helper]');
  assert.deepEqual(M.toArray(M.take(M.filter(M.drop(h, 1), () => true), 5)), [4, 6]);
  assert.deepEqual(M.toArray(M.flatMap([1], (/** @type {number} */ x) => [x, x])), [1, 1]);
  assert.equal(M.reduce([1, 2], (/** @type {number} */ a, /** @type {number} */ b) => a + b), 3);
  assert.equal(M.reduce([1, 2], (/** @type {number} */ a, /** @type {number} */ b) => a + b, 1), 4);
  /** @type {unknown[]} */
  const seen = [];
  M.forEach([1], (/** @type {unknown} */ x) => seen.push(x));
  assert.deepEqual(seen, [1]);
  assert.equal(M.some([1], () => true), true);
  assert.equal(M.every([1], () => true), true);
  assert.equal(M.find([1, 2], (/** @type {number} */ x) => x > 1), 2);
  assert.deepEqual(M.toArray(M.from({ next: () => ({ done: true }) })), []);
  assert.deepEqual(M.toArray(M.concat([1], [2])), [1, 2]);
  assert.equal(typeof g.Iterator, 'undefined', 'importing has no side effects');
});

test('install() adds the global, the statics and every method', () => {
  const added = M.install();
  assert.deepEqual(added, [
    'Iterator',
    'Iterator.prototype.constructor',
    'Iterator.prototype[Symbol.toStringTag]',
    ...NAMES.map((n) => `Iterator.prototype.${n}`),
    'Iterator.from',
    'Iterator.concat',
  ]);
  assert.deepEqual(M.install(), [], 'second call adds nothing');

  const C = g.Iterator;
  assert.equal(C.prototype, IteratorPrototype);
  assert.equal(Object.getOwnPropertyDescriptor(C, 'prototype')?.writable, false);
  assert.equal(Object.getOwnPropertyDescriptor(g, 'Iterator')?.enumerable, false);
  for (const name of NAMES) {
    const d = /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(IteratorPrototype, name));
    assert.equal(d.enumerable, false, name);
    assert.equal(d.writable, true, name);
    assert.equal(d.configurable, true, name);
    assert.equal(d.value.name, name);
    assert.equal(d.value.length, /** @type {any} */ (LENGTHS)[name], name);
    assert.throws(() => new d.value(), TypeError, `${name} is not a constructor`);
  }
  assert.equal(C.from.length, 1);
  assert.equal(C.concat.length, 0);
  assert.equal(C.from.name, 'from');
  assert.equal(C.concat.name, 'concat');
});

test('the installed Iterator constructor is abstract', () => {
  const C = g.Iterator;
  assert.throws(() => C(), TypeError);
  assert.throws(() => new C(), TypeError);
  class Sub extends C {
    next() {
      return { value: 1, done: false };
    }
  }
  const s = new Sub();
  assert.ok(s instanceof C);
  assert.deepEqual(s.take(2).toArray(), [1, 1]);
});

test('constructor and Symbol.toStringTag accessors ignore prototype writes', () => {
  const C = g.Iterator;
  assert.equal(IteratorPrototype.constructor, C);
  assert.equal(IteratorPrototype[Symbol.toStringTag], 'Iterator');
  assert.equal(Object.prototype.toString.call(C.from({ next() {} })), '[object Iterator]');
  assert.throws(() => {
    IteratorPrototype[Symbol.toStringTag] = 'x';
  }, TypeError);
  assert.throws(() => {
    IteratorPrototype.constructor = 1;
  }, TypeError);
  const setter = /** @type {Function} */ (Object.getOwnPropertyDescriptor(IteratorPrototype, 'constructor')?.set);
  assert.throws(() => setter.call(1, 2), TypeError);
  const child = Object.create(IteratorPrototype);
  child[Symbol.toStringTag] = 'Mine';
  assert.equal(Object.getOwnPropertyDescriptor(child, Symbol.toStringTag)?.value, 'Mine');
  child[Symbol.toStringTag] = 'Again';
  assert.equal(child[Symbol.toStringTag], 'Again');
  const frozen = Object.freeze(Object.defineProperty(Object.create(IteratorPrototype), 'constructor', { value: 1 }));
  assert.throws(() => setter.call(frozen, 2), TypeError);
});

test('installed methods chain like native ones', () => {
  function* naturals() {
    let n = 0;
    for (;;) yield n++;
  }
  const out = naturals()
    .map((/** @type {number} */ x) => x * x)
    .filter((/** @type {number} */ x) => x % 2 === 1)
    .drop(1)
    .take(3)
    .flatMap((/** @type {number} */ x) => [x, -x])
    .toArray();
  assert.deepEqual(out, [9, -9, 25, -25, 49, -49]);
  assert.equal([1, 2, 3].values().reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b), 6);
  assert.equal([1, 2, 3].values().reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 4), 10);
  assert.equal([1, 2].values().some((/** @type {number} */ x) => x > 1), true);
  assert.equal([1, 2].values().every((/** @type {number} */ x) => x > 1), false);
  assert.equal([1, 2].values().find((/** @type {number} */ x) => x > 1), 2);
  /** @type {unknown[]} */
  const seen = [];
  'ab'[Symbol.iterator]().forEach((/** @type {string} */ c) => seen.push(c));
  assert.deepEqual(seen, ['a', 'b']);
  assert.deepEqual(g.Iterator.concat([1], new Set([2])).toArray(), [1, 2]);
});

test('installed methods agree with the saved natives', { skip: saved.map ? false : 'no natives to compare' }, () => {
  const make = () => [3, 1, 4, 1, 5, 9, 2, 6].values();
  const cases = [
    ['map', (/** @type {number} */ x, /** @type {number} */ i) => x * i],
    ['filter', (/** @type {number} */ x) => x > 2],
    ['take', 3],
    ['drop', 5],
    ['flatMap', (/** @type {number} */ x) => [x, x + 1]],
  ];
  for (const [name, arg] of cases) {
    const a = IteratorPrototype.toArray.call(IteratorPrototype[/** @type {string} */ (name)].call(make(), arg));
    const b = saved.toArray.call(saved[/** @type {string} */ (name)].call(make(), arg));
    assert.deepEqual(a, b, String(name));
  }
  assert.equal(IteratorPrototype.reduce.call(make(), Math.max), saved.reduce.call(make(), Math.max));
  assert.equal(IteratorPrototype.find.call(make(), (/** @type {number} */ x) => x > 4), saved.find.call(make(), (/** @type {number} */ x) => x > 4));
});
