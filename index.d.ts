/**
 * itermoth: spec exact ES2025 iterator helpers (plus ES2026 Iterator.concat)
 * as standalone functions that accept any iterable or iterator.
 *
 * Every function first turns `source` into an iterator: it calls
 * `source[Symbol.iterator]()` when that method exists and otherwise uses
 * `source` itself as the iterator. Strings are iterated by code point.
 * Anything else that is not an object throws a TypeError.
 */

/** Anything the functions accept as a source. */
export type IteratorSource<T> = Iterable<T> | Iterator<T, unknown, undefined>;

/**
 * The lazy iterator returned by map, filter, take, drop, flatMap and concat.
 * It is also iterable (it inherits from Iterator.prototype), so it works in
 * for...of, spread and as the source of another helper.
 */
export interface IteratorHelper<T> extends Iterator<T, undefined, unknown> {
  next(): IteratorResult<T, undefined>;
  /** Stops the helper and closes the underlying iterator if it is still open. */
  return(): IteratorResult<T, undefined>;
  [Symbol.iterator](): IteratorHelper<T>;
}

/**
 * Lazily applies `mapper` to every value.
 * @param source iterable or iterator
 * @param mapper called with (value, index); index counts from 0
 * @throws {TypeError} when `mapper` is not callable (the source is closed first)
 */
export function map<T, U>(source: IteratorSource<T>, mapper: (value: T, index: number) => U): IteratorHelper<U>;

/**
 * Lazily keeps the values for which `predicate` returns a truthy value.
 * @throws {TypeError} when `predicate` is not callable (the source is closed first)
 */
export function filter<T, S extends T>(
  source: IteratorSource<T>,
  predicate: (value: T, index: number) => value is S,
): IteratorHelper<S>;
export function filter<T>(source: IteratorSource<T>, predicate: (value: T, index: number) => unknown): IteratorHelper<T>;

/**
 * Lazily yields at most `limit` values. When the limit is reached the next
 * call to next() closes the source (calls its return()).
 * @param limit converted with ToNumber, then truncated; Infinity is allowed
 * @throws {RangeError} when `limit` is NaN or negative (the source is closed first)
 */
export function take<T>(source: IteratorSource<T>, limit: number): IteratorHelper<T>;

/**
 * Lazily skips the first `limit` values, then yields the rest.
 * @param limit converted with ToNumber, then truncated; Infinity is allowed
 * @throws {RangeError} when `limit` is NaN or negative (the source is closed first)
 */
export function drop<T>(source: IteratorSource<T>, limit: number): IteratorHelper<T>;

/**
 * Lazily maps every value to an iterable or iterator and yields its values.
 * String primitives returned by `mapper` are rejected with a TypeError, as in
 * the spec; wrap them in an array or use `[...str]`.
 * @throws {TypeError} when `mapper` is not callable (the source is closed first)
 */
export function flatMap<T, U>(
  source: IteratorSource<T>,
  mapper: (value: T, index: number) => Iterable<U> | Iterator<U, unknown, undefined>,
): IteratorHelper<U>;

/**
 * Folds all values. Without `initialValue` the first value is the start and
 * the reducer is first called with index 1. Passing `undefined` explicitly
 * counts as an initial value.
 * @throws {TypeError} when `reducer` is not callable, or the source is empty and there is no initial value
 */
export function reduce<T>(source: IteratorSource<T>, reducer: (accumulator: T, value: T, index: number) => T): T;
export function reduce<T, A>(
  source: IteratorSource<T>,
  reducer: (accumulator: A, value: T, index: number) => A,
  initialValue: A,
): A;

/** Collects every value into a new array. */
export function toArray<T>(source: IteratorSource<T>): T[];

/**
 * Calls `fn` for every value.
 * @throws {TypeError} when `fn` is not callable (the source is closed first)
 */
export function forEach<T>(source: IteratorSource<T>, fn: (value: T, index: number) => void): void;

/**
 * True as soon as `predicate` returns a truthy value (the source is then
 * closed); false when the source runs out.
 */
export function some<T>(source: IteratorSource<T>, predicate: (value: T, index: number) => unknown): boolean;

/**
 * False as soon as `predicate` returns a falsy value (the source is then
 * closed); true when the source runs out.
 */
export function every<T>(source: IteratorSource<T>, predicate: (value: T, index: number) => unknown): boolean;

/**
 * The first value for which `predicate` returns a truthy value (the source is
 * then closed), or undefined.
 */
export function find<T, S extends T>(
  source: IteratorSource<T>,
  predicate: (value: T, index: number) => value is S,
): S | undefined;
export function find<T>(source: IteratorSource<T>, predicate: (value: T, index: number) => unknown): T | undefined;

/**
 * Iterator.from: returns `value`'s iterator as is when it already inherits
 * from Iterator.prototype, otherwise a wrapper that does. Strings are
 * accepted.
 * @throws {TypeError} for non-object, non-string values
 */
export function from<T>(value: IteratorSource<T>): IteratorHelper<T>;

/**
 * Iterator.concat (ES2026): yields the values of each iterable in order.
 * Every argument must be an object with a Symbol.iterator method; this is
 * checked immediately, while each iterable is opened only when reached.
 * Strings are not accepted (wrap them in an array).
 * @throws {TypeError} when an argument is not an iterable object
 */
export function concat<T>(...iterables: Iterable<T>[]): IteratorHelper<T>;

/**
 * Adds to the global environment whatever is missing: `Iterator`,
 * `Iterator.from`, `Iterator.concat` and the eleven `Iterator.prototype`
 * methods. Existing properties are never replaced.
 * @returns the names that were added, for example `["Iterator.concat"]`
 */
export function install(): string[];
