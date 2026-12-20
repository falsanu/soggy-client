import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeWaterLevel } from '../src/logic/waterLevel.js';

test('computes water height and percentage', () => {
  const level = computeWaterLevel({ distanceMm: 50, tankDepthMm: 150, minWaterLevelMm: 30 });
  assert.equal(level.waterAboveGround, 100);
  assert.equal(Math.round(level.percentage), 67);
  assert.equal(level.hasWater, true);
});

test('reports low water', () => {
  const level = computeWaterLevel({ distanceMm: 130, tankDepthMm: 150, minWaterLevelMm: 30 });
  assert.equal(level.hasWater, false);
});

test('clamps readings outside of the tank', () => {
  assert.equal(computeWaterLevel({ distanceMm: 400, tankDepthMm: 150, minWaterLevelMm: 30 }).waterAboveGround, 0);
  assert.equal(computeWaterLevel({ distanceMm: -10, tankDepthMm: 150, minWaterLevelMm: 30 }).percentage, 100);
});
