<p align="center"><a href="https://github.com/sponsors/kwy404"><img src="https://img.shields.io/badge/Sponsor-kwy404-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor kwy404 on GitHub"></a></p>

**English** | [Português](i18n/README.pt.md) | [Español](i18n/README.es.md) | [日本語](i18n/README.ja.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="itermoth: Iterator helpers today, exactly as the spec defines them." src="assets/banner-light.svg" width="100%">
</picture>

[![npm](https://img.shields.io/npm/v/itermoth.svg)](https://www.npmjs.com/package/itermoth)
[![CI](https://github.com/kwy404/itermoth/actions/workflows/ci.yml/badge.svg)](https://github.com/kwy404/itermoth/actions/workflows/ci.yml)
[![min+gzip](https://img.shields.io/badge/min%2Bgzip-2.6%20kB-7c5cff.svg)](#size)
[![dependencies](https://img.shields.io/badge/dependencies-0-3ddc97.svg)](package.json)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**itermoth is a spec exact polyfill and ponyfill for the JavaScript iterator helpers.** It gives you the ES2025 `Iterator.prototype` methods (`map`, `filter`, `take`, `drop`, `flatMap`, `reduce`, `toArray`, `forEach`, `some`, `every`, `find`) plus `Iterator.from` and `Iterator.concat` as tiny standalone functions that work on any iterable or iterator, on Node 18 and later, Bun, Deno and every browser. When the engine already ships conforming helpers they are used directly; when it does not, the spec algorithms run step by step. Zero dependencies, 2.6 kB minified and gzipped.

Website and live playground: **https://kwy404.github.io/itermoth/**

## Install

```sh
npm i itermoth
```

ESM and CommonJS are both included, with hand written TypeScript declarations.

## Quick start

```js
import { map, filter, take, toArray } from 'itermoth';

function* naturals() {
  for (let n = 0; ; n++) yield n;
}

// Lazy: only the values that are needed are ever computed.
const firstOddSquares = toArray(
  take(filter(map(naturals(), (x) => x * x), (x) => x % 2 === 1), 5),
);
// [1, 9, 25, 49, 81]
```

Every function takes the source first. Arrays, Sets, Maps, strings, generators and plain `{ next() }` objects all work, and nothing is wrapped or patched.

Prefer method chains in an application? Call `install()` once:

```js
import { install } from 'itermoth';

install(); // the names it added, for example ['Iterator.concat'] on Node 24
new Set([1, 2, 3]).values().map((x) => x * 10).toArray(); // [10, 20, 30]
```

## API

| Function | Returns | Notes |
| --- | --- | --- |
| `map(source, mapper)` | Iterator | Applies `mapper(value, index)` to each value. |
| `filter(source, predicate)` | Iterator | Keeps values where `predicate(value, index)` is truthy. |
| `take(source, limit)` | Iterator | At most `limit` values, then closes the source. |
| `drop(source, limit)` | Iterator | Skips `limit` values. |
| `flatMap(source, mapper)` | Iterator | Flattens one level of iterables or iterators. String results are a TypeError. |
| `reduce(source, reducer, initial?)` | any | Without an initial value the first value is used; an empty source is a TypeError. |
| `toArray(source)` | Array | Collects every value. |
| `forEach(source, fn)` | undefined | Calls `fn(value, index)` for each value. |
| `some(source, predicate)` | boolean | Stops and closes at the first truthy result. |
| `every(source, predicate)` | boolean | Stops and closes at the first falsy result. |
| `find(source, predicate)` | value or undefined | The first matching value, then closes. |
| `from(value)` | Iterator | `Iterator.from`: returns iterators that already inherit from `Iterator.prototype`, wraps the rest. |
| `concat(...iterables)` | Iterator | `Iterator.concat` (ES2026): every argument is checked at once and opened only when reached. |
| `install()` | string[] | Adds only the missing globals and methods. Returns the names it added. |

`source` may be an iterable (its `[Symbol.iterator]()` is called) or an iterator. Strings are iterated by code point.

## Behavior notes

These follow ECMA-262 2025, section 27.1, and the Iterator Sequencing proposal for `concat`:

- **Laziness.** Helpers that return iterators do nothing until `next()` is called. `next` is read once, when the helper is created (GetIteratorDirect).
- **Argument validation.** A non-callable callback is a `TypeError`. `take` and `drop` convert the limit with ToNumber and throw `RangeError` for `NaN` or negative values (27.1.4.3, 27.1.4.11). In every case the source iterator is closed first, as ES2025 requires.
- **Closing.** `return()` is called on the source on early exit (`take` reaching its limit, `some`, `every`, `find`, `return()` on a helper) and when a callback throws. It is not called when the source is exhausted, or when the source's own `next()` throws.
- **Helper objects.** The returned iterators inherit from `Iterator.prototype`, have a `return()` that closes the source even before the first `next()`, and throw `TypeError` on re-entrant `next()` calls, like `%IteratorHelperPrototype%`.
- **flatMap.** The mapper result must be an iterable or iterator object; a string primitive is a `TypeError` (GetIteratorFlattenable with reject-primitives).
- **concat.** Each argument must be an object with a callable `[Symbol.iterator]`, checked when `concat` is called; strings are rejected. Iterables are opened one at a time, and `return()` only closes the one that is open.
- **Native first.** On load each native helper is probed once with an argument that must throw after closing the receiver (the ES2025 order). If it behaves, it is called directly; older engines that did not close get the spec code instead.

## Benchmarks

Operations per second over 10,000 numbers, median of seven runs after warmup, relative to the native helpers. AMD Ryzen 7 7800X3D, Windows x64, Node v24.16.0. Run `npm run bench` to reproduce (set `ITERMOTH_ALTS` to a directory with the alternatives installed to include them).

| Chain | plain loop | native | itermoth | itermoth spec code | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| map + filter + take + reduce | 118,290 (34.9x) | 3,391 | 3,342 (0.99x) | 2,083 (0.61x) | 1,426 (0.42x) | 123 (0.04x) |
| map + toArray | 41,788 (10.5x) | 3,992 | 4,318 (1.08x) | 3,087 (0.77x) | 1,840 (0.46x) | 223 (0.06x) |
| flatMap + toArray | 8,360 (8.0x) | 1,048 | 991 (0.95x) | 999 (0.95x) | 715 (0.68x) | 38 (0.04x) |
| find near the end | 171,064 (21.6x) | 7,910 | 8,333 (1.05x) | 10,141 (1.28x) | 3,629 (0.46x) | 1,194 (0.15x) |

"itermoth spec code" is what runs on engines without native helpers (Node 18 and 20, older browsers). A plain `for` loop is still far faster than any iterator helper, native ones included: use helpers for laziness and readable chains, loops for hot paths.

## Size

All thirteen functions plus `install()`, minified with terser and gzipped (`npm run size`):

| Package | min | min + gzip |
| --- | ---: | ---: |
| itermoth 0.1.0 | 8.8 kB | **2.6 kB** |
| core-js-pure 3.51.0 (the matching iterator entry points, 228 modules) | 76.1 kB | 18.4 kB |
| es-iterator-helpers 1.4.0 (the matching entry points, 180 modules) | 89.0 kB | 22.6 kB |

## Compatibility

| Runtime | Helpers used | Status |
| --- | --- | --- |
| Node 18, 20 | spec code | tested in CI |
| Node 22, 24 | native | tested in CI and locally |
| Bun 1.3 | native | tested in CI and locally |
| Deno 2 | native | tested in CI |
| Browsers | native in current versions, spec code in older ones | |

`Iterator.concat` is native only where the engine ships it; everywhere else itermoth runs the spec code. The package needs ES2022 syntax (private class fields).

## Why not X

Both alternatives below were installed and measured for this comparison.

| | itermoth | core-js-pure 3.51.0 | es-iterator-helpers 1.4.0 |
| --- | :---: | :---: | :---: |
| Standalone function per helper | yes | yes | yes |
| Uses the engine's helpers when they conform | yes | no | yes |
| `Iterator.concat` | yes | yes | yes |
| Direct runtime dependencies | 0 | 0 | 16 |
| All helpers, min + gzip | 2.6 kB | 18.4 kB | 22.6 kB |
| Speed against native (map, filter, take, reduce) | 0.99x | 0.42x | 0.04x |

- **core-js** is the reference polyfill collection and covers far more than iterators. Its pure build always uses its own implementation, which is why it is slower than native on engines that have native helpers.
- **es-iterator-helpers** follows the spec closely and uses native helpers when they conform, but it brings 16 direct (92 transitive) dependencies.
- **Writing your own generators** is fine for `map` and `filter`, but the closing rules (`return()` on early exit and on callback errors, never on exhaustion, argument errors closing first) are easy to get subtly wrong.

## FAQ

**Why functions instead of a polyfill?** A library should not change globals that the application owns. Functions are tree shakeable and behave the same on every runtime. Applications that want the methods can call `install()` once.

**Does it change behavior when native helpers exist?** No. On engines with conforming helpers the native method is called with your iterator, so you get the engine's own helper object. The test suite replays 4,400 seeded random scenarios against the engine and checks that the spec code produces exactly the same property reads, calls and results.

**What about async iterator helpers?** Not included. The Async Iterator Helpers proposal is at stage 2, so there is no final text to follow exactly.

**Why are `Iterator.zip` and chunking missing?** This release covers the ES2025 helpers and `Iterator.concat`. Joint iteration and chunking reached stage 4 later and may come in a future version.

**Why does `flatMap` reject strings?** The spec does: a mapper that returns a string primitive is a `TypeError`, so text is never split into characters by accident. Return `[...str]` or `[str]` instead.

**Is it faster than a for loop?** No, and neither are the native helpers. Each step goes through a `next()` call and a result object.

## Website

The landing page in `docs/` is built by `npm run site` from `site/` and is available in English, Portuguese, Spanish and Japanese. It is built with the author's own [Monsoon CSS](https://github.com/kwy404/monsoon), [Voodoo.js](https://github.com/kwy404/Voodoo.js) islands and [glyphfox](https://github.com/kwy404/glyphfox) icons, loaded from jsDelivr at pinned versions. The playground runs the library code from this repository, inlined into the page.

## License

[MIT](LICENSE), 2026 Alexandre Kohler.
