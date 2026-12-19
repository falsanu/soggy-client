import five from 'johnny-five';
import { computeWaterLevel } from '../logic/waterLevel.js';

/**
 * Ultrasonic distance sensor (HC-SR04) mounted above the water tank.
 * Requires PingFirmata on the Arduino.
 */
export class WaterLevelSensor {
  /**
   * @param {{ tankDepth: number, minWaterLevel: number, verbose?: boolean, sensor?: import('johnny-five').Proximity }} options
   */
  constructor({ tankDepth, minWaterLevel, verbose = false, sensor }) {
    this.tankDepth = tankDepth;
    this.minWaterLevel = minWaterLevel;
    this.verbose = verbose;
    this.distanceMm = null;

    this.sensor = sensor ?? new five.Proximity({ controller: 'HCSR04', pin: 2 });
    this.sensor.on('data', (data) => this.update(data.cm * 10));
  }

  /** @param {number} distanceMm */
  update(distanceMm) {
    this.distanceMm = distanceMm;
    if (this.verbose) {
      const { waterAboveGround, percentage, hasWater } = this.level();
      console.log(
        `distance: ${Math.round(distanceMm)} mm, water: ${Math.round(waterAboveGround)} mm ` +
          `(${Math.round(percentage)} %), hasWater: ${hasWater}`,
      );
    }
  }

  /**
   * @returns {{ waterAboveGround: number, percentage: number, hasWater: boolean } | null}
   *   null until the sensor delivered its first reading.
   */
  level() {
    if (this.distanceMm === null) return null;
    return computeWaterLevel({
      distanceMm: this.distanceMm,
      tankDepthMm: this.tankDepth,
      minWaterLevelMm: this.minWaterLevel,
    });
  }
}
