// The CommonJS build exposes the same functions as the ESM entry.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '../src/index.js';

const require = createRequire(import.meta.url);

test('require() returns the same API, and it works', () => {
  const cjs = require('itermoth');
  assert.deepEqual(Object.keys(cjs).sort(), Object.keys(esm).sort());
  assert.deepEqual(cjs.toArray(cjs.take(cjs.map([1, 2, 3], (/** @type {number} */ x) => x * 2), 2)), [2, 4]);
  assert.deepEqual(cjs.toArray(cjs.concat([1], [2])), [1, 2]);
  assert.equal(cjs.reduce([1, 2], (/** @type {number} */ a, /** @type {number} */ b) => a + b), 3);
});

test('package exports resolve to the right files', () => {
  assert.match(require.resolve("itermoth"), /dist.index.cjs$/);
});
