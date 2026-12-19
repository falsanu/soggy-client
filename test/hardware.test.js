import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Hygrometer } from '../src/hardware/Hygrometer.js';
import { WaterPump } from '../src/hardware/WaterPump.js';
import { WaterLevelSensor } from '../src/hardware/WaterLevelSensor.js';

const fakePin = (values = []) => {
  const pin = { log: [], high: () => pin.log.push('high'), low: () => pin.log.push('low') };
  pin.query = (cb) => cb({ value: values.shift() });
  return pin;
};

test('hygrometer averages samples and powers off afterwards', async () => {
  const power = fakePin();
  const hygrometer = new Hygrometer({ sensor: fakePin([100, 200, 300]), power, warmUpMs: 0 });
  assert.equal(await hygrometer.measure({ samples: 3, sampleDelayMs: 0 }), 200);
  assert.deepEqual(power.log, ['low', 'high', 'low']);
  assert.equal(hygrometer.hasPower, false);
});

test('pump runs once and ignores calls while busy', async () => {
  const log = [];
  const pump = new WaterPump({
    wateringTime: 10,
    coolDownTime: 10,
    output: { on: () => log.push('on'), off: () => log.push('off') },
  });
  const first = pump.water();
  assert.equal(await pump.water(), false);
  assert.equal(await first, true);
  assert.deepEqual(log, ['off', 'on', 'off']);
});

test('pump does not switch on in dry run', async () => {
  const log = [];
  const pump = new WaterPump({
    wateringTime: 1,
    coolDownTime: 0,
    dryRun: true,
    output: { on: () => log.push('on'), off: () => log.push('off') },
  });
  await pump.water();
  assert.ok(!log.includes('on'));
});

test('water level sensor converts cm readings', () => {
  const sensor = new EventEmitter();
  const level = new WaterLevelSensor({ tankDepth: 150, minWaterLevel: 30, sensor });
  assert.equal(level.level(), null);
  sensor.emit('data', { cm: 5 });
  assert.equal(level.level().waterAboveGround, 100);
});
