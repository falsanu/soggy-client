import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Planty } from '../src/Planty.js';

function setup({ hygroValue, level }) {
  const calls = { watered: 0, mails: [], logs: [], off: [] };
  const planty = new Planty({
    hygrometer: { measure: async () => hygroValue, powerOff: () => calls.off.push('hygro') },
    waterPump: { water: async () => calls.watered++, off: () => calls.off.push('pump') },
    waterLevelSensor: { level: () => level },
    dataLogger: { logData: async (data) => calls.logs.push(data) },
    mailer: { sendStatusMail: async (data) => calls.mails.push(data) },
    wateringTriggerValue: 800,
    measureInterval: 60_000,
  });
  return { planty, calls };
}

const full = { waterAboveGround: 100, percentage: 66, hasWater: true };
const empty = { waterAboveGround: 10, percentage: 6, hasWater: false };

test('waters a dry plant when there is water', async () => {
  const { planty, calls } = setup({ hygroValue: 900, level: full });
  await planty.runCycle();
  assert.equal(calls.watered, 1);
  assert.equal(calls.mails.length, 0);
  assert.deepEqual(calls.logs, [{ hygroValue: 900, willWater: true, waterLevel: 66 }]);
});

test('does not water a moist plant', async () => {
  const { planty, calls } = setup({ hygroValue: 400, level: full });
  await planty.runCycle();
  assert.equal(calls.watered, 0);
});

test('sends a mail instead of watering when the tank is empty', async () => {
  const { planty, calls } = setup({ hygroValue: 900, level: empty });
  await planty.runCycle();
  assert.equal(calls.watered, 0);
  assert.equal(calls.mails.length, 1);
});

test('does not water without a water level reading', async () => {
  const { planty, calls } = setup({ hygroValue: 900, level: null });
  await planty.runCycle();
  assert.equal(calls.watered, 0);
  assert.equal(calls.logs[0].waterLevel, null);
});

test('safeShutdown switches pump and sensor off', () => {
  const { planty, calls } = setup({ hygroValue: 0, level: full });
  planty.safeShutdown();
  assert.deepEqual(calls.off.sort(), ['hygro', 'pump']);
});
