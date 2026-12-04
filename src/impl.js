// Spec algorithms for the iterator helpers, written from the text of
// ECMA-262 2025 (ES2025), section 27.1 "Iteration", and the Iterator
// Sequencing proposal (stage 4, part of ES2026) for Iterator.concat.
//
// Every function here takes the receiver explicitly (the spec's "this value")
// so the same code backs both the standalone exports and install().
// Step comments quote the spec step numbers they implement.

export const apply = Reflect.apply;
const isPrototypeOf = Object.prototype.isPrototypeOf;
export const defineProperty = Object.defineProperty;
const getPrototypeOf = Object.getPrototypeOf;
const setPrototypeOf = Object.setPrototypeOf;
const ITERATOR = Symbol.iterator;

/** Private marker returned by step() when the iterator is exhausted. */
const DONE = {};

/** %Iterator.prototype% (27.1.4), reachable in every engine since ES2015. */
export const IteratorPrototype = getPrototypeOf(getPrototypeOf([][ITERATOR]()));

/** @param {unknown} value */
export const isObject = (value) =>
  (typeof value === 'object' && value !== null) || typeof value === 'function';

/**
 * GetIteratorDirect (7.4.2): reads `next` once, does not check it.
 * @param {object} obj
 */
const direct = (obj) => ({ iterator: obj, next: obj.next });

/**
 * IteratorStep (7.4.8): returns the result object, or DONE.
 * @param {{ iterator: object, next: unknown }} record
 */
const step = (record) => {
  const result = apply(/** @type {Function} */ (record.next), record.iterator, []);
  if (!isObject(result)) throw new TypeError('Iterator result is not an object');
  return result.done ? DONE : result;
};

/**
 * IteratorStepValue (7.4.9): returns the value, or DONE.
 * @param {{ iterator: object, next: unknown }} record
 */
const stepValue = (record) => {
  const result = step(record);
  return result === DONE ? DONE : result.value;
};

/**
 * IteratorClose (7.4.11) with a normal or return completion: errors from
 * reading or calling `return` propagate, a non-object result is a TypeError.
 * @param {object} iterator
 */
export const close = (iterator) => {
  const fn = iterator.return;
  if (fn === undefined || fn === null) return;
  if (typeof fn !== 'function') throw new TypeError('iterator.return is not a function');
  if (!isObject(apply(fn, iterator, []))) {
    throw new TypeError('iterator.return() did not return an object');
  }
};

/**
 * IteratorClose with a throw completion: anything `return` does is ignored
 * and the original error is rethrown.
 * @param {object} iterator
 * @param {unknown} error
 * @returns {never}
 */
const closeThrow = (iterator, error) => {
  try {
    const fn = iterator.return;
    if (fn !== undefined && fn !== null) apply(fn, iterator, []);
  } catch {
    // The original completion wins (7.4.11 step 4).
  }
  throw error;
};

/**
 * The opening half of GetIteratorFlattenable (7.4.13): calls
 * `obj[Symbol.iterator]()` when present, otherwise uses `obj` itself.
 * @param {unknown} obj
 * @param {boolean} strings iterate string primitives (true) or reject them
 * @returns {object}
 */
export const open = (obj, strings) => {
  if (!isObject(obj) && !(strings && typeof obj === 'string')) {
    throw new TypeError(`${obj === null ? 'null' : typeof obj} is not an iterator or iterable`);
  }
  const method = /** @type {any} */ (obj)[ITERATOR];
  let iterator;
  if (method === undefined || method === null) iterator = obj;
  else if (typeof method !== 'function') throw new TypeError('Symbol.iterator is not a function');
  else iterator = apply(method, obj, []);
  if (!isObject(iterator)) throw new TypeError('Symbol.iterator() did not return an object');
  return /** @type {object} */ (iterator);
};

// %IteratorHelperPrototype% (27.1.2.1). The closure of each helper is a
// generator; this wrapper adds the "suspended-start" return() rule, which a
// plain generator does not have.
class IteratorHelper {
  /** @type {Generator} */ #gen;
  /** @type {object | null} */ #underlying;
  #started = false;

  /**
   * @param {Generator} gen
   * @param {object | null} underlying
   */
  constructor(gen, underlying) {
    this.#gen = gen;
    this.#underlying = underlying;
  }

  next() {
    this.#started = true;
    return this.#gen.next();
  }

  return() {
    const gen = this.#gen;
    if (!this.#started) {
      // 27.1.2.1.2 step 4: a helper that never started closes its source
      // directly and completes.
      this.#started = true;
      gen.return();
      if (this.#underlying !== null) close(this.#underlying);
      return { value: undefined, done: true };
    }
    return gen.return();
  }
}
delete (/** @type {any} */ (IteratorHelper.prototype)).constructor;
setPrototypeOf(IteratorHelper.prototype, IteratorPrototype);
defineProperty(IteratorHelper.prototype, Symbol.toStringTag, {
  value: 'Iterator Helper',
  configurable: true,
});

// %WrapForValidIteratorPrototype% (27.1.3.2.1.1), used by Iterator.from.
class WrapForValidIterator {
  /** @type {{ iterator: object, next: unknown }} */ #record;

  /** @param {{ iterator: object, next: unknown }} record */
  constructor(record) {
    this.#record = record;
  }

  next() {
    const record = this.#record;
    return apply(/** @type {Function} */ (record.next), record.iterator, []);
  }

  return() {
    const iterator = this.#record.iterator;
    const fn = /** @type {any} */ (iterator).return;
    if (fn === undefined || fn === null) return { value: undefined, done: true };
    if (typeof fn !== 'function') throw new TypeError('iterator.return is not a function');
    return apply(fn, iterator, []);
  }
}
delete (/** @type {any} */ (WrapForValidIterator.prototype)).constructor;
setPrototypeOf(WrapForValidIterator.prototype, IteratorPrototype);

// Shared argument checks. On failure the receiver is closed first, as in the
// ES2025 text ("Return ? IteratorClose(iterated, error)").

/** @param {unknown} O @param {string} name */
const requireObject = (O, name) => {
  if (!isObject(O)) throw new TypeError(`Iterator.prototype.${name} called on a non-object`);
};

/** @param {object} O @param {unknown} fn @param {string} name */
const requireCallable = (O, fn, name) => {
  if (typeof fn !== 'function') closeThrow(O, new TypeError(`${name}: callback is not a function`));
};

/**
 * Steps 4 to 8 of take and drop: ToNumber, NaN check, ToIntegerOrInfinity,
 * negative check.
 * @param {object} O @param {unknown} limit @param {string} name
 */
const toLimit = (O, limit, name) => {
  let n;
  try {
    n = +(/** @type {any} */ (limit));
  } catch (error) {
    closeThrow(O, error);
  }
  if (n !== n) closeThrow(O, new RangeError(`${name}: limit is NaN`));
  n = Math.trunc(n);
  if (n < 0) closeThrow(O, new RangeError(`${name}: limit must not be negative`));
  return n;
};

// Closures. `ok` stays false when the consumer calls return() while the
// generator is paused at `yield`: that is the abrupt completion of Yield, and
// the source is closed (IfAbruptCloseIterator).

/** @param {{ iterator: object, next: unknown }} r @param {Function} fn */
function* mapGen(r, fn) {
  for (let i = 0; ; i++) {
    const value = stepValue(r);
    if (value === DONE) return;
    let mapped;
    try {
      mapped = fn(value, i);
    } catch (error) {
      closeThrow(r.iterator, error);
    }
    let ok = false;
    try {
      yield mapped;
      ok = true;
    } finally {
      if (!ok) close(r.iterator);
    }
  }
}

/** @param {{ iterator: object, next: unknown }} r @param {Function} fn */
function* filterGen(r, fn) {
  for (let i = 0; ; i++) {
    const value = stepValue(r);
    if (value === DONE) return;
    let selected;
    try {
      selected = fn(value, i);
    } catch (error) {
      closeThrow(r.iterator, error);
    }
    if (selected) {
      let ok = false;
      try {
        yield value;
        ok = true;
      } finally {
        if (!ok) close(r.iterator);
      }
    }
  }
}

/** @param {{ iterator: object, next: unknown }} r @param {number} remaining */
function* takeGen(r, remaining) {
  for (;;) {
    if (remaining === 0) {
      close(r.iterator);
      return;
    }
    if (remaining !== Infinity) remaining--;
    const value = stepValue(r);
    if (value === DONE) return;
    let ok = false;
    try {
      yield value;
      ok = true;
    } finally {
      if (!ok) close(r.iterator);
    }
  }
}

/** @param {{ iterator: object, next: unknown }} r @param {number} remaining */
function* dropGen(r, remaining) {
  while (remaining > 0) {
    if (remaining !== Infinity) remaining--;
    if (step(r) === DONE) return;
  }
  for (;;) {
    const value = stepValue(r);
    if (value === DONE) return;
    let ok = false;
    try {
      yield value;
      ok = true;
    } finally {
      if (!ok) close(r.iterator);
    }
  }
}

/** @param {{ iterator: object, next: unknown }} r @param {Function} fn */
function* flatMapGen(r, fn) {
  for (let i = 0; ; i++) {
    const value = stepValue(r);
    if (value === DONE) return;
    let inner;
    try {
      inner = direct(open(fn(value, i), false));
    } catch (error) {
      closeThrow(r.iterator, error);
    }
    for (;;) {
      let innerValue;
      try {
        innerValue = stepValue(inner);
      } catch (error) {
        closeThrow(r.iterator, error);
      }
      if (innerValue === DONE) break;
      let ok = false;
      try {
        yield innerValue;
        ok = true;
      } finally {
        if (!ok) {
          try {
            close(inner.iterator);
          } catch (error) {
            closeThrow(r.iterator, error);
          }
          close(r.iterator);
        }
      }
    }
  }
}

/** @param {Array<{ method: Function, iterable: object }>} list */
function* concatGen(list) {
  for (let k = 0; k < list.length; k++) {
    const iterator = apply(list[k].method, list[k].iterable, []);
    if (!isObject(iterator)) throw new TypeError('Symbol.iterator() did not return an object');
    const r = direct(iterator);
    for (;;) {
      const value = stepValue(r);
      if (value === DONE) break;
      let ok = false;
      try {
        yield value;
        ok = true;
      } finally {
        if (!ok) close(iterator);
      }
    }
  }
}

// Iterator.prototype methods (27.1.4), receiver first.

/** 27.1.4.8 Iterator.prototype.map ( mapper ) */
export const mapImpl = (/** @type {any} */ O, /** @type {any} */ mapper) => {
  requireObject(O, 'map');
  requireCallable(O, mapper, 'map');
  return new IteratorHelper(mapGen(direct(O), mapper), O);
};

/** 27.1.4.5 Iterator.prototype.filter ( predicate ) */
export const filterImpl = (/** @type {any} */ O, /** @type {any} */ predicate) => {
  requireObject(O, 'filter');
  requireCallable(O, predicate, 'filter');
  return new IteratorHelper(filterGen(direct(O), predicate), O);
};

/** 27.1.4.11 Iterator.prototype.take ( limit ) */
export const takeImpl = (/** @type {any} */ O, /** @type {any} */ limit) => {
  requireObject(O, 'take');
  const n = toLimit(O, limit, 'take');
  return new IteratorHelper(takeGen(direct(O), n), O);
};

/** 27.1.4.3 Iterator.prototype.drop ( limit ) */
export const dropImpl = (/** @type {any} */ O, /** @type {any} */ limit) => {
  requireObject(O, 'drop');
  const n = toLimit(O, limit, 'drop');
  return new IteratorHelper(dropGen(direct(O), n), O);
};

/** 27.1.4.7 Iterator.prototype.flatMap ( mapper ) */
export const flatMapImpl = (/** @type {any} */ O, /** @type {any} */ mapper) => {
  requireObject(O, 'flatMap');
  requireCallable(O, mapper, 'flatMap');
  return new IteratorHelper(flatMapGen(direct(O), mapper), O);
};

/**
 * 27.1.4.9 Iterator.prototype.reduce ( reducer [ , initialValue ] )
 * @param {any} O @param {any} reducer @param {boolean} hasInitial @param {unknown} [initial]
 */
export const reduceImpl = (O, reducer, hasInitial, initial) => {
  requireObject(O, 'reduce');
  requireCallable(O, reducer, 'reduce');
  const r = direct(O);
  let accumulator = initial;
  let i = 0;
  if (!hasInitial) {
    accumulator = stepValue(r);
    if (accumulator === DONE) {
      throw new TypeError('reduce: empty iterator and no initial value');
    }
    i = 1;
  }
  for (; ; i++) {
    const value = stepValue(r);
    if (value === DONE) return accumulator;
    try {
      accumulator = reducer(accumulator, value, i);
    } catch (error) {
      closeThrow(O, error);
    }
  }
};

/** 27.1.4.12 Iterator.prototype.toArray ( ) */
export const toArrayImpl = (/** @type {any} */ O) => {
  requireObject(O, 'toArray');
  const r = direct(O);
  const items = [];
  for (;;) {
    const value = stepValue(r);
    if (value === DONE) return items;
    items[items.length] = value;
  }
};

/** 27.1.4.6 Iterator.prototype.forEach ( procedure ) */
export const forEachImpl = (/** @type {any} */ O, /** @type {any} */ procedure) => {
  requireObject(O, 'forEach');
  requireCallable(O, procedure, 'forEach');
  const r = direct(O);
  for (let i = 0; ; i++) {
    const value = stepValue(r);
    if (value === DONE) return undefined;
    try {
      procedure(value, i);
    } catch (error) {
      closeThrow(O, error);
    }
  }
};

/**
 * Shared body of some (27.1.4.10), every (27.1.4.2) and find (27.1.4.4).
 * @param {any} O @param {any} predicate @param {string} name
 * @param {0 | 1 | 2} kind 0 some, 1 every, 2 find
 */
const search = (O, predicate, name, kind) => {
  requireObject(O, name);
  requireCallable(O, predicate, name);
  const r = direct(O);
  for (let i = 0; ; i++) {
    const value = stepValue(r);
    if (value === DONE) return kind === 0 ? false : kind === 1 ? true : undefined;
    let result;
    try {
      result = predicate(value, i);
    } catch (error) {
      closeThrow(O, error);
    }
    if (kind === 1 ? !result : result) {
      close(O);
      return kind === 0 ? true : kind === 1 ? false : value;
    }
  }
};

export const someImpl = (/** @type {any} */ O, /** @type {any} */ p) => search(O, p, 'some', 0);
export const everyImpl = (/** @type {any} */ O, /** @type {any} */ p) => search(O, p, 'every', 1);
export const findImpl = (/** @type {any} */ O, /** @type {any} */ p) => search(O, p, 'find', 2);

/** 27.1.3.2.1 Iterator.from ( O ) */
export const fromImpl = (/** @type {unknown} */ O) => {
  const record = direct(open(O, true));
  if (apply(isPrototypeOf, IteratorPrototype, [record.iterator])) return record.iterator;
  return new WrapForValidIterator(record);
};

/**
 * Iterator.concat ( ...items ), Iterator Sequencing proposal, stage 4.
 * Every item is validated up front; each one is opened only when reached.
 * @param {ArrayLike<unknown>} items
 */
export const concatImpl = (items) => {
  /** @type {Array<{ method: Function, iterable: object }>} */
  const list = [];
  for (let k = 0; k < items.length; k++) {
    const item = items[k];
    if (!isObject(item)) throw new TypeError('concat: argument is not an object');
    const method = /** @type {any} */ (item)[ITERATOR];
    if (method === undefined || method === null) {
      throw new TypeError('concat: argument is not iterable');
    }
    if (typeof method !== 'function') throw new TypeError('Symbol.iterator is not a function');
    list[list.length] = { method, iterable: /** @type {object} */ (item) };
  }
  return new IteratorHelper(concatGen(list), null);
};
