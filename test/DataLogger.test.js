import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DataLogger } from '../src/services/DataLogger.js';

test('posts measurements as JSON', async () => {
  const calls = [];
  const logger = new DataLogger({
    endpoint: 'localhost:3000',
    path: '/api/data',
    plantId: 'p1',
    fetch: async (url, init) => {
      calls.push({ url, init });
      return { ok: true, status: 200 };
    },
  });

  assert.equal(await logger.logData({ hygroValue: 500, willWater: true, waterLevel: 80 }), true);
  assert.equal(calls[0].url, 'http://localhost:3000/api/data');
  assert.deepEqual(JSON.parse(calls[0].init.body), { plantId: 'p1', hygro: 500, waterLevel: 80, willWater: true });
});

test('does nothing without plant id', async () => {
  const logger = new DataLogger({ endpoint: 'http://x', path: '/', plantId: null, fetch: () => assert.fail() });
  assert.equal(await logger.logData({ hygroValue: 1, willWater: false, waterLevel: 1 }), false);
});

test('swallows network errors', async () => {
  const logger = new DataLogger({
    endpoint: 'http://x',
    path: '/',
    plantId: 'p1',
    fetch: async () => {
      throw new Error('offline');
    },
  });
  assert.equal(await logger.logData({ hygroValue: 1, willWater: false, waterLevel: 1 }), false);
});
