// Test helpers: an iterator that logs every observable operation, a seeded
// random generator, and a driver that runs one scenario and records what
// happened, so native and spec code can be compared step by step.

/** Mulberry32, a small seeded PRNG. @param {number} seed */
export function prng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** @param {number} n */
    int: (n) => Math.floor(next() * n),
    /** @template T @param {T[]} list @returns {T} */
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

export class Boom extends Error {
  /** @param {string} where */
  constructor(where) {
    super(`boom at ${where}`);
    this.name = 'Boom';
  }
}

/**
 * @typedef {object} TrackOptions
 * @property {string} [name] prefix for log lines
 * @property {number} [nextThrowsAt] index at which next() throws
 * @property {'ok' | 'throws' | 'primitive' | 'missing' | 'not-callable'} [ret] return() behavior
 * @property {boolean} [badResult] next() returns a primitive at the end instead of a result object
 */

/**
 * An iterator over `values` (or 0, 1, 2, ... forever when values is null)
 * whose every property read and call lands in `log`. It has no
 * Symbol.iterator, so it is used as is by the standalone functions.
 * @param {string[]} log
 * @param {unknown[] | null} values
 * @param {TrackOptions} [options]
 */
export function tracked(log, values, options = {}) {
  const name = options.name ?? 'src';
  let i = 0;
  /** @param {object} result */
  const wrapResult = (result) =>
    new Proxy(result, {
      get(target, key, receiver) {
        if (typeof key === 'string') log.push(`${name}.result.${key}`);
        return Reflect.get(target, key, receiver);
      },
    });
  /** @type {Record<string, unknown>} */
  const target = {
    next() {
      log.push(`${name}.next()`);
      if (options.nextThrowsAt === i) throw new Boom(`${name}.next`);
      if (values === null) return wrapResult({ value: i++, done: false });
      if (i < values.length) return wrapResult({ value: values[i++], done: false });
      if (options.badResult) return 42;
      return wrapResult({ value: undefined, done: true });
    },
  };
  const ret = options.ret ?? 'ok';
  if (ret === 'ok') {
    target.return = () => {
      log.push(`${name}.return()`);
      return {};
    };
  } else if (ret === 'throws') {
    target.return = () => {
      log.push(`${name}.return()`);
      throw new Boom(`${name}.return`);
    };
  } else if (ret === 'primitive') {
    target.return = () => {
      log.push(`${name}.return()`);
      return 1;
    };
  } else if (ret === 'not-callable') {
    target.return = 7;
  }
  return new Proxy(target, {
    get(t, key, receiver) {
      if (typeof key === 'string') log.push(`get ${name}.${key}`);
      return Reflect.get(t, key, receiver);
    },
  });
}

/** Turns an error into a comparable string. @param {unknown} error */
export function describeError(error) {
  if (error instanceof Boom) return `Boom(${error.message})`;
  if (error instanceof Error) return error.constructor.name;
  return `thrown ${String(error)}`;
}

/**
 * Calls fn and returns { value } or { error }, never throws.
 * @param {() => unknown} fn
 */
export function attempt(fn) {
  try {
    return { value: fn() };
  } catch (error) {
    return { error: describeError(error) };
  }
}

/**
 * Drives a helper iterator with a plan of 'next' and 'return' calls and
 * records each outcome in the log.
 * @param {string[]} log
 * @param {any} helper
 * @param {Array<'next' | 'return'>} plan
 */
export function drive(log, helper, plan) {
  for (const op of plan) {
    const out = attempt(() => {
      const r = op === 'next' ? helper.next() : helper.return();
      return { value: r.value, done: r.done, keys: Object.keys(r).join() };
    });
    log.push(`${op} => ${JSON.stringify(out)}`);
  }
}
