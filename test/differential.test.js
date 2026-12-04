// Differential tests: run the same scenario against the native
// Iterator.prototype methods of the running engine and against the spec code
// in src/impl.js, logging every observable step (property reads of next,
// return, done and value, every next() and return() call, every callback
// call) and require the logs to be identical. Scenarios are random with a
// fixed seed, so a failure is reproducible.

import test from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../src/impl.js';
import { prng, tracked, attempt, drive, Boom } from './helpers.js';

const NP = typeof Iterator === 'function' ? Iterator.prototype : undefined;
const hasNative = !!NP && typeof NP.map === 'function';

// The spec now closes the receiver when an argument is invalid
// (tc39/ecma262#3467). Engines shipped before that change, such as Node 22,
// skip the return() call, so they are no longer a valid oracle.
const closesOnBadArgument = (() => {
  if (!hasNative) return false;
  let closed = false;
  const it = { next: () => ({ done: true, value: undefined }), return: () => ((closed = true), {}) };
  try {
    Reflect.apply(/** @type {any} */ (NP).map, it, [1]);
  } catch {
    // TypeError is expected; only the return() call matters here.
  }
  return closed;
})();

const skip = !hasNative
  ? 'no native iterator helpers in this runtime'
  : !closesOnBadArgument
    ? 'native iterator helpers predate the spec change that closes the iterator on a bad argument'
    : false;

const RETURNS = /** @type {const} */ (['ok', 'ok', 'ok', 'throws', 'primitive', 'missing', 'not-callable']);
const LIMITS = [0, 1, 2, 3, 5, Infinity, -1, -Infinity, NaN, 2.7, -0.5, '2', '', null, undefined, 1n, Symbol('x')];

/** @type {Record<string, (O: any, ...args: any[]) => any>} */
const SPEC = {
  map: I.mapImpl,
  filter: I.filterImpl,
  take: I.takeImpl,
  drop: I.dropImpl,
  flatMap: I.flatMapImpl,
  reduce: (O, fn, ...rest) => (rest.length ? I.reduceImpl(O, fn, true, rest[0]) : I.reduceImpl(O, fn, false)),
  toArray: I.toArrayImpl,
  forEach: I.forEachImpl,
  some: I.someImpl,
  every: I.everyImpl,
  find: I.findImpl,
};
const LAZY = new Set(['map', 'filter', 'take', 'drop', 'flatMap']);

/**
 * Builds one random scenario. The scenario is a function of (log, run),
 * where run(name, O, args) calls either the native or the spec method.
 * @param {ReturnType<typeof prng>} rnd
 * @param {string} method
 */
function scenario(rnd, method) {
  const infinite = rnd.int(6) === 0;
  const length = rnd.int(7);
  // "Long" sources stand in for infinite ones: drop(Infinity) or a filter
  // that never matches would otherwise never return, natively too.
  const values = Array.from({ length: infinite ? 40 : length }, (_, k) => k * 3 + 1);
  const ret = rnd.pick(RETURNS);
  const nextThrowsAt = rnd.int(4) === 0 ? rnd.int(8) : undefined;
  const badResult = rnd.int(10) === 0;
  const cbThrowsAt = rnd.int(4) === 0 ? rnd.int(8) : -1;
  const badCallback = rnd.int(12) === 0;
  const threshold = rnd.int(20);
  const limit = rnd.pick(LIMITS);
  const withInitial = rnd.int(2) === 0;
  const innerRet = rnd.pick(RETURNS);
  const innerLen = rnd.int(4);
  const innerString = rnd.int(15) === 0;
  const innerThrowsAt = rnd.int(5) === 0 ? rnd.int(3) : undefined;
  const plan = Array.from({ length: rnd.int(9) }, () => (rnd.int(5) === 0 ? 'return' : 'next'));

  /**
   * @param {string[]} log
   * @param {(name: string, O: any, args: unknown[]) => any} run
   */
  return (log, run) => {
    const O = tracked(log, values, { ret, nextThrowsAt, badResult });
    /** @param {...unknown} a */
    const cb = (...a) => {
      log.push(`cb(${a.map((x) => String(x)).join(',')})`);
      const index = /** @type {number} */ (a[a.length - 1]);
      if (index === cbThrowsAt) throw new Boom('callback');
      const v = /** @type {number} */ (method === 'reduce' ? a[1] : a[0]);
      switch (method) {
        case 'map':
          return v * 10;
        case 'filter':
          return (v + index) % 2;
        case 'flatMap':
          if (innerString) return 'ab';
          return tracked(log, Array.from({ length: innerLen }, (_, k) => v * 100 + k), {
            name: `inner${index}`,
            ret: innerRet,
            nextThrowsAt: innerThrowsAt,
          });
        case 'reduce':
          return /** @type {number} */ (a[0]) + v;
        case 'some':
        case 'find':
          return v > threshold;
        case 'every':
          return v < threshold;
        default:
          return undefined;
      }
    };
    const fn = badCallback ? rnd.pick([null, 1, 'f', {}]) : cb;
    /** @type {unknown[]} */
    let args;
    if (method === 'take' || method === 'drop') args = [limit];
    else if (method === 'toArray') args = [];
    else if (method === 'reduce' && withInitial) args = [fn, 1000];
    else args = [fn];
    const out = attempt(() => run(method, O, args));
    if (LAZY.has(method) && 'value' in out) {
      log.push('created');
      drive(log, out.value, plan);
    } else {
      log.push(`result ${JSON.stringify(out)}`);
    }
  };
}

const runNative = (/** @type {string} */ name, /** @type {any} */ O, /** @type {unknown[]} */ args) =>
  Reflect.apply(/** @type {any} */ (NP)[name], O, args);
const runSpec = (/** @type {string} */ name, /** @type {any} */ O, /** @type {unknown[]} */ args) =>
  SPEC[name](O, ...args);

for (const method of Object.keys(SPEC)) {
  test(`${method}: 400 random scenarios match native step by step`, { skip }, () => {
    for (let n = 0; n < 400; n++) {
      // Two generators with the same seed build the same scenario twice.
      const seed = 0x5eed + n * 7919 + method.length * 104729;
      const a = /** @type {string[]} */ ([]);
      const b = /** @type {string[]} */ ([]);
      scenario(prng(seed), method)(a, runNative);
      scenario(prng(seed), method)(b, runSpec);
      assert.deepEqual(b, a, `${method} scenario ${n} (seed ${seed})`);
    }
  });
}

test('re-entrant next() from inside the callback matches native', { skip }, () => {
  for (const method of ['map', 'filter', 'flatMap']) {
    /** @param {(name: string, O: any, args: unknown[]) => any} run */
    const once = (run) => {
      const log = /** @type {string[]} */ ([]);
      const O = tracked(log, [1, 2, 3]);
      /** @type {any} */
      let helper;
      helper = run(method, O, [
        () => {
          log.push('cb');
          log.push(`inner ${JSON.stringify(attempt(() => helper.next()))}`);
          log.push(`inner return ${JSON.stringify(attempt(() => helper.return()))}`);
          return [1];
        },
      ]);
      drive(log, helper, ['next', 'next', 'return']);
      return log;
    };
    assert.deepEqual(once(runSpec), once(runNative), method);
  }
});

test('helpers work on plain objects without Iterator.prototype in the chain', { skip }, () => {
  const make = () => {
    let i = 0;
    return { next: () => ({ value: i++, done: i > 4 }) };
  };
  for (const name of ['map', 'filter', 'take', 'drop', 'flatMap']) {
    const arg = name === 'take' || name === 'drop' ? 2 : name === 'flatMap' ? (/** @type {number} */ x) => [x] : (/** @type {number} */ x) => x;
    assert.deepEqual(
      I.toArrayImpl(SPEC[name](make(), arg)),
      NP?.toArray.call(runNative(name, make(), [arg])),
      name,
    );
  }
});

test('Iterator.from matches native for every kind of input', { skip }, () => {
  /** @type {Array<() => unknown>} */
  const inputs = [
    () => [1, 2],
    () => 'ab\u{1F600}',
    () => new Set([1]),
    () => [1, 2][Symbol.iterator](),
    () => ({ next: () => ({ done: true }) }),
    () => ({ [Symbol.iterator]: () => ({ next: () => ({ value: 1, done: false }) }) }),
    () => ({ [Symbol.iterator]: () => 1 }),
    () => ({ [Symbol.iterator]: 1 }),
    () => 1,
    () => null,
    () => undefined,
    () => Symbol('s'),
  ];
  for (const input of inputs) {
    const a = attempt(() => {
      const it = Iterator.from(input());
      return [Object.getPrototypeOf(it) === Iterator.prototype, it.next()];
    });
    const b = attempt(() => {
      const it = I.fromImpl(input());
      return [Object.getPrototypeOf(it) === Iterator.prototype, it.next()];
    });
    assert.deepEqual(JSON.stringify(b), JSON.stringify(a), String(input));
  }
});

test('Iterator.from wrapper forwards next and return like native', { skip }, () => {
  for (const ret of RETURNS) {
    /** @param {(o: unknown) => any} from */
    const once = (from) => {
      const log = /** @type {string[]} */ ([]);
      const w = from(tracked(log, [1, 2], { ret }));
      log.push(`same ${Object.getPrototypeOf(Object.getPrototypeOf(w)) === Iterator.prototype}`);
      log.push(JSON.stringify(attempt(() => ({ ...w.next() }))));
      log.push(JSON.stringify(attempt(() => ({ ...w.return() }))));
      log.push(JSON.stringify(attempt(() => w.next.call({}))));
      log.push(JSON.stringify(attempt(() => w.return.call({}))));
      return log;
    };
    assert.deepEqual(once(I.fromImpl), once(Iterator.from), ret);
  }
});
