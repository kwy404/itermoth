// A native method that does not close its receiver on a bad argument (the
// pre-ES2025 behavior of some engines) must be bypassed for the spec code.

import test from 'node:test';
import assert from 'node:assert/strict';

const hasNative = typeof Iterator === 'function' && typeof Iterator.prototype.map === 'function';

test('a native map that skips the close is not used', { skip: hasNative ? false : 'no native helpers here' }, async () => {
  const realMap = Iterator.prototype.map;
  const nativeHelperProto = Object.getPrototypeOf(realMap.call([].values(), (/** @type {unknown} */ x) => x));
  // Old behavior: validate before anything else, without closing.
  Iterator.prototype.map = function map(/** @type {unknown} */ fn) {
    if (typeof fn !== 'function') throw new TypeError('not a function');
    return realMap.call(this, fn);
  };
  try {
    const M = await import('../src/index.js');
    const h = M.map([1, 2], (/** @type {number} */ x) => x + 1);
    assert.notEqual(Object.getPrototypeOf(h), nativeHelperProto, 'spec code in use');
    assert.deepEqual(M.toArray(h), [2, 3]);
    // Natives that conform keep being used; on engines whose filter predates
    // the close on bad argument change too (Node 22), the spec code is right.
    let filterCloses = false;
    const probe = { next: () => ({ done: true, value: undefined }), return: () => ((filterCloses = true), {}) };
    try {
      Reflect.apply(Iterator.prototype.filter, probe, [1]);
    } catch {
      // TypeError is expected; only the return() call matters here.
    }
    const filtered = M.filter([1, 2], () => true);
    if (filterCloses) {
      assert.equal(Object.getPrototypeOf(filtered), nativeHelperProto, 'conforming natives still used');
    } else {
      assert.notEqual(Object.getPrototypeOf(filtered), nativeHelperProto, 'nonconforming filter bypassed');
    }
    assert.deepEqual(M.toArray(filtered), [1, 2]);
  } finally {
    Iterator.prototype.map = realMap;
  }
});
