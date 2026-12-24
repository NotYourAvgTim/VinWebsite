const test = require('node:test');
const assert = require('node:assert/strict');
const { TtlCache } = require('../src/cache');

test('stores and retrieves values before TTL expires', () => {
  const cache = new TtlCache({ maxEntries: 10, defaultTtlMs: 5000 });
  cache.set('1HGCM82633A004352', { make: 'HONDA' });
  assert.deepEqual(cache.get('1HGCM82633A004352'), { make: 'HONDA' });
  assert.equal(cache.size, 1);
});

test('expires entries after TTL elapses', async () => {
  const cache = new TtlCache({ maxEntries: 10, defaultTtlMs: 20 });
  cache.set('VIN1', { make: 'FORD' });
  await new Promise((r) => setTimeout(r, 35));
  assert.equal(cache.get('VIN1'), null);
  assert.equal(cache.size, 0);
});

test('evicts oldest entry when maxEntries is reached', () => {
  const cache = new TtlCache({ maxEntries: 2, defaultTtlMs: 5000 });
  cache.set('VIN1', 1);
  cache.set('VIN2', 2);
  cache.set('VIN3', 3);
  assert.equal(cache.get('VIN1'), null);
  assert.equal(cache.get('VIN2'), 2);
  assert.equal(cache.get('VIN3'), 3);
  assert.equal(cache.size, 2);
});
