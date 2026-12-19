import five from 'johnny-five';
import { setTimeout as sleep } from 'node:timers/promises';
import { average } from '../logic/average.js';

/**
 * Soil moisture sensor (YL-69). The sensor is only powered while measuring to
 * slow down corrosion of the probe.
 *
 * Values: ~1023 = dry, ~200 = in water.
 */
export class Hygrometer {
  /**
   * @param {{ sensor?: import('johnny-five').Pin, power?: import('johnny-five').Pin, warmUpMs?: number }} [options]
   */
  constructor({ sensor, power, warmUpMs = 500 } = {}) {
    this.sensor = sensor ?? new five.Pin('A0');
    this.power = power ?? new five.Pin(3);
    this.warmUpMs = warmUpMs;
    this.hasPower = false;
    this.powerOff();
  }

  powerOn() {
    this.power.high();
    this.hasPower = true;
  }

  powerOff() {
    this.power.low();
    this.hasPower = false;
  }

  /** @returns {Promise<number>} */
  read() {
    return new Promise((resolve) => {
      this.sensor.query((state) => resolve(state.value));
    });
  }

  /**
   * Powers the sensor, takes `samples` readings and returns their average.
   * The sensor is always switched off afterwards, even if reading fails.
   *
   * @param {{ samples?: number, sampleDelayMs?: number }} [options]
   */
  async measure({ samples = 10, sampleDelayMs = 100 } = {}) {
    this.powerOn();
    try {
      await sleep(this.warmUpMs);
      const values = [];
      for (let i = 0; i < samples; i++) {
        values.push(await this.read());
        if (i < samples - 1) await sleep(sampleDelayMs);
      }
      return average(values);
    } finally {
      this.powerOff();
    }
  }
}
