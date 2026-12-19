import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

test('uses defaults and converts numbers', () => {
  const config = loadConfig({});
  assert.equal(config.watering.triggerValue, 800);
  assert.equal(config.measure.interval, 1_800_000);
  assert.equal(config.debug, false);
  assert.equal(config.api.plantId, null);
});

test('reads values from the environment', () => {
  const config = loadConfig({ WATERING_TIME: '3000', DEBUG: '1', PLANT_ID: 'abc' });
  assert.equal(config.watering.time, 3000);
  assert.equal(config.debug, true);
  assert.equal(config.api.plantId, 'abc');
});

test('rejects invalid values', () => {
  assert.throws(() => loadConfig({ WATERING_TIME: 'soon' }), /WATERING_TIME/);
  assert.throws(() => loadConfig({ WATERING_TRIGGER_VALUE: '5000' }), /WATERING_TRIGGER_VALUE/);
  assert.throws(() => loadConfig({ WATER_TANK_DEPTH: '20', MIN_WATER_LEVEL: '30' }), /MIN_WATER_LEVEL/);
});
