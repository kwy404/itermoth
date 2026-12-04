// itermoth: the ES2025 iterator helpers, plus Iterator.concat (ES2026), as
// standalone functions. When the engine ships a conforming native helper it
// is used directly; otherwise the spec algorithms in ./impl.js run.

import {
  IteratorPrototype,
  apply,
  defineProperty,
  isObject,
  open,
  mapImpl,
  filterImpl,
  takeImpl,
  dropImpl,
  flatMapImpl,
  reduceImpl,
  toArrayImpl,
  forEachImpl,
  someImpl,
  everyImpl,
  findImpl,
  fromImpl,
  concatImpl,
} from './impl.js';

const NativeIterator = /** @type {any} */ (globalThis).Iterator;
const nativeProto =
  typeof NativeIterator === 'function' ? NativeIterator.prototype : undefined;

/**
 * Returns the native Iterator.prototype method when it exists and follows
 * ES2025 on argument errors (closes the receiver before throwing). Older
 * engines that skip the close get the spec code instead.
 * @param {string} name
 * @param {unknown} bad an argument the method must reject
 * @returns {Function | undefined}
 */
const nativeMethod = (name, bad) => {
  const fn = nativeProto && nativeProto[name];
  if (typeof fn !== 'function') return undefined;
  if (name === 'toArray') return fn;
  let closed = false;
  // No next method: a conforming engine closes before reading it.
  const probe = {
    return() {
      closed = true;
      return {};
    },
  };
  try {
    apply(fn, probe, [bad]);
  } catch {
    // expected
  }
  return closed ? fn : undefined;
};

const nMap = /* @__PURE__ */ nativeMethod('map', null);
const nFilter = /* @__PURE__ */ nativeMethod('filter', null);
const nTake = /* @__PURE__ */ nativeMethod('take', -1);
const nDrop = /* @__PURE__ */ nativeMethod('drop', -1);
const nFlatMap = /* @__PURE__ */ nativeMethod('flatMap', null);
const nReduce = /* @__PURE__ */ nativeMethod('reduce', null);
const nToArray = /* @__PURE__ */ nativeMethod('toArray', null);
const nForEach = /* @__PURE__ */ nativeMethod('forEach', null);
const nSome = /* @__PURE__ */ nativeMethod('some', null);
const nEvery = /* @__PURE__ */ nativeMethod('every', null);
const nFind = /* @__PURE__ */ nativeMethod('find', null);
const nFrom =
  NativeIterator && typeof NativeIterator.from === 'function' ? NativeIterator.from : undefined;
const nConcat =
  NativeIterator && typeof NativeIterator.concat === 'function' ? NativeIterator.concat : undefined;

/**
 * Lazily maps every value.
 * @param {unknown} source an iterable, an iterator or a string
 * @param {Function} mapper called with (value, index)
 */
export function map(source, mapper) {
  const it = open(source, true);
  return nMap ? apply(nMap, it, [mapper]) : mapImpl(it, mapper);
}

/**
 * Lazily keeps the values for which predicate returns a truthy value.
 * @param {unknown} source @param {Function} predicate called with (value, index)
 */
export function filter(source, predicate) {
  const it = open(source, true);
  return nFilter ? apply(nFilter, it, [predicate]) : filterImpl(it, predicate);
}

/**
 * Lazily yields at most `limit` values, then closes the source.
 * @param {unknown} source @param {number} limit
 */
export function take(source, limit) {
  const it = open(source, true);
  return nTake ? apply(nTake, it, [limit]) : takeImpl(it, limit);
}

/**
 * Lazily skips the first `limit` values.
 * @param {unknown} source @param {number} limit
 */
export function drop(source, limit) {
  const it = open(source, true);
  return nDrop ? apply(nDrop, it, [limit]) : dropImpl(it, limit);
}

/**
 * Lazily maps every value to an iterable or iterator and flattens one level.
 * @param {unknown} source @param {Function} mapper called with (value, index)
 */
export function flatMap(source, mapper) {
  const it = open(source, true);
  return nFlatMap ? apply(nFlatMap, it, [mapper]) : flatMapImpl(it, mapper);
}

/**
 * Folds every value into an accumulator.
 * @param {unknown} source @param {Function} reducer called with (accumulator, value, index)
 * @param {unknown} [initialValue]
 */
export function reduce(source, reducer, initialValue) {
  const it = open(source, true);
  const has = arguments.length > 2;
  if (nReduce) return apply(nReduce, it, has ? [reducer, initialValue] : [reducer]);
  return reduceImpl(it, reducer, has, initialValue);
}

/**
 * Collects every value into a new array.
 * @param {unknown} source
 */
export function toArray(source) {
  const it = open(source, true);
  return nToArray ? apply(nToArray, it, []) : toArrayImpl(it);
}

/**
 * Calls fn for every value.
 * @param {unknown} source @param {Function} fn called with (value, index)
 */
export function forEach(source, fn) {
  const it = open(source, true);
  return nForEach ? apply(nForEach, it, [fn]) : forEachImpl(it, fn);
}

/**
 * True when predicate returns a truthy value for some value; stops there.
 * @param {unknown} source @param {Function} predicate
 */
export function some(source, predicate) {
  const it = open(source, true);
  return nSome ? apply(nSome, it, [predicate]) : someImpl(it, predicate);
}

/**
 * True when predicate returns a truthy value for every value; stops at the first miss.
 * @param {unknown} source @param {Function} predicate
 */
export function every(source, predicate) {
  const it = open(source, true);
  return nEvery ? apply(nEvery, it, [predicate]) : everyImpl(it, predicate);
}

/**
 * The first value for which predicate returns a truthy value, or undefined.
 * @param {unknown} source @param {Function} predicate
 */
export function find(source, predicate) {
  const it = open(source, true);
  return nFind ? apply(nFind, it, [predicate]) : findImpl(it, predicate);
}

/**
 * Iterator.from: turns an iterable, iterator or string into an object that
 * inherits from Iterator.prototype.
 * @param {unknown} value
 */
export function from(value) {
  return nFrom ? apply(nFrom, NativeIterator, [value]) : fromImpl(value);
}

/**
 * Iterator.concat: yields the values of each iterable in turn.
 * @param {...unknown} iterables
 */
export function concat(...iterables) {
  return nConcat ? apply(nConcat, NativeIterator, iterables) : concatImpl(iterables);
}

// install()

const getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

/** @param {object} target @param {PropertyKey} key @param {unknown} value */
const define = (target, key, value) =>
  defineProperty(target, key, { value, writable: true, enumerable: false, configurable: true });

/**
 * SetterThatIgnoresPrototypeProperties (ES2025 27.1.4.1 and 27.1.4.14).
 * @param {PropertyKey} key
 */
const ignoringSetter = (key) =>
  /** @this {unknown} @param {unknown} value */
  function (value) {
    if (!isObject(this)) throw new TypeError('setter called on a non-object');
    if (this === IteratorPrototype) throw new TypeError(`cannot set ${String(key)} on Iterator.prototype`);
    if (getOwnPropertyDescriptor(this, key) === undefined) {
      defineProperty(this, key, { value, writable: true, enumerable: true, configurable: true });
    } else if (!Reflect.set(/** @type {object} */ (this), key, value)) {
      throw new TypeError(`cannot assign to ${String(key)}`);
    }
  };

const protoMethods = {
  /** @param {unknown} mapper */
  map(mapper) {
    return mapImpl(this, mapper);
  },
  /** @param {unknown} predicate */
  filter(predicate) {
    return filterImpl(this, predicate);
  },
  /** @param {unknown} limit */
  take(limit) {
    return takeImpl(this, limit);
  },
  /** @param {unknown} limit */
  drop(limit) {
    return dropImpl(this, limit);
  },
  /** @param {unknown} mapper */
  flatMap(mapper) {
    return flatMapImpl(this, mapper);
  },
  /** @param {unknown} reducer */
  reduce(reducer) {
    return arguments.length > 1
      ? reduceImpl(this, reducer, true, arguments[1])
      : reduceImpl(this, reducer, false);
  },
  toArray() {
    return toArrayImpl(this);
  },
  /** @param {unknown} procedure */
  forEach(procedure) {
    return forEachImpl(this, procedure);
  },
  /** @param {unknown} predicate */
  some(predicate) {
    return someImpl(this, predicate);
  },
  /** @param {unknown} predicate */
  every(predicate) {
    return everyImpl(this, predicate);
  },
  /** @param {unknown} predicate */
  find(predicate) {
    return findImpl(this, predicate);
  },
};

const staticMethods = {
  /** @param {unknown} value */
  from(value) {
    return fromImpl(value);
  },
  /** @param {...unknown} items */
  concat(...items) {
    return concatImpl(items);
  },
};

/**
 * Adds whatever is missing: the global Iterator constructor, its from and
 * concat statics, and the eleven Iterator.prototype methods. Existing
 * properties are never replaced.
 * @returns {string[]} the names that were added
 */
export function install() {
  /** @type {string[]} */
  const added = [];
  const g = /** @type {any} */ (globalThis);
  let C = g.Iterator;
  if (typeof C !== 'function') {
    // 27.1.3.1: an abstract constructor.
    C = function Iterator() {
      if (new.target === undefined || new.target === C) {
        throw new TypeError('Iterator cannot be constructed directly');
      }
    };
    defineProperty(C, 'prototype', { value: IteratorPrototype, writable: false });
    define(g, 'Iterator', C);
    added.push('Iterator');
  }
  const P = C.prototype;
  if (getOwnPropertyDescriptor(P, 'constructor') === undefined) {
    defineProperty(P, 'constructor', {
      get: () => C,
      set: ignoringSetter('constructor'),
      enumerable: false,
      configurable: true,
    });
    added.push('Iterator.prototype.constructor');
  }
  if (getOwnPropertyDescriptor(P, Symbol.toStringTag) === undefined) {
    defineProperty(P, Symbol.toStringTag, {
      get: () => 'Iterator',
      set: ignoringSetter(Symbol.toStringTag),
      enumerable: false,
      configurable: true,
    });
    added.push('Iterator.prototype[Symbol.toStringTag]');
  }
  for (const [name, fn] of Object.entries(protoMethods)) {
    if (typeof P[name] !== 'function') {
      define(P, name, fn);
      added.push(`Iterator.prototype.${name}`);
    }
  }
  for (const [name, fn] of Object.entries(staticMethods)) {
    if (typeof C[name] !== 'function') {
      define(C, name, fn);
      added.push(`Iterator.${name}`);
    }
  }
  return added;
}
