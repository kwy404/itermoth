# Contributing

Thanks for helping. itermoth aims to match the ECMAScript specification exactly, so changes are judged against the spec text first.

## Setup

```sh
npm install
npm test
```

There are no runtime dependencies and no required dev dependencies. Node 18 or later is enough.

## Useful scripts

- `npm test` builds `dist/` and runs every test with `node:test`.
- `npm run coverage` prints line and branch coverage for `src/`.
- `npm run bench` runs the benchmarks. Set `ITERMOTH_ALTS` to a directory whose `node_modules` contains `core-js-pure` and `es-iterator-helpers` to include them. Install them outside this repository.
- `npm run size` prints the minified and gzipped size. It needs `terser`, found through `ITERMOTH_ALTS` as well.
- `docs/og.png` is rendered from `docs/og.svg` in a browser: run `npm run serve` and open http://localhost:4173/scripts/render-og.html, then save the image.
- `npm run site` rebuilds the assets and the landing page in `docs/` and checks it. `npm run serve` serves the repository at http://localhost:4173.

## Guidelines

- Cite the spec section for any behavior you change, and add a test in `test/spec.test.js`.
- If the engine you run has native helpers, `test/differential.test.js` must keep passing: it compares every property read and call with the engine.
- Keep `src/` free of dependencies and keep the public API in `index.d.ts` in sync.
- Site strings live in `site/i18n/*.json`. Please update all four languages, or say in the pull request which ones need a translation.
- Text in the repository is plain ASCII prose where possible: no en or em dashes, no emoji.
