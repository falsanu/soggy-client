/**
 * Converts the distance measured by the ultrasonic sensor (mounted above the
 * tank, looking down) into the water level.
 *
 * @param {{ distanceMm: number, tankDepthMm: number, minWaterLevelMm: number }} input
 * @returns {{ waterAboveGround: number, percentage: number, hasWater: boolean }}
 */
export function computeWaterLevel({ distanceMm, tankDepthMm, minWaterLevelMm }) {
  const waterAboveGround = Math.max(0, tankDepthMm - distanceMm);
  const percentage = Math.min(100, (waterAboveGround * 100) / tankDepthMm);
  return {
    waterAboveGround,
    percentage,
    hasWater: waterAboveGround > minWaterLevelMm,
  };
}
