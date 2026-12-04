// install() on a runtime that already ships the helpers (Node 22 and later)
// must leave every native method alone and only fill gaps.

import test from 'node:test';
import assert from 'node:assert/strict';
import { install } from '../src/index.js';

const hasNative = typeof Iterator === 'function' && typeof Iterator.prototype.map === 'function';

test('install() keeps native methods and adds only what is missing', { skip: hasNative ? false : 'no native helpers here' }, () => {
  const before = Object.getOwnPropertyDescriptors(Iterator.prototype);
  const hadConcat = typeof (/** @type {any} */ (Iterator)).concat === 'function';
  const added = install();
  assert.deepEqual(added, hadConcat ? [] : ['Iterator.concat']);
  const after = Object.getOwnPropertyDescriptors(Iterator.prototype);
  for (const key of Object.keys(before)) assert.equal(after[key].value, before[key].value, key);
  assert.deepEqual((/** @type {any} */ (Iterator)).concat([1], [2]).toArray(), [1, 2]);
  assert.deepEqual(install(), []);
});
