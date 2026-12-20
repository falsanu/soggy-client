import five from 'johnny-five';
import { setTimeout as sleep } from 'node:timers/promises';

/**
 * Switches the water pump for a fixed time and blocks new watering runs until
 * a cool-down period has passed.
 */
export class WaterPump {
  /**
   * @param {{ wateringTime: number, coolDownTime?: number, dryRun?: boolean, output?: import('johnny-five').Led }} options
   */
  constructor({ wateringTime, coolDownTime = 2000, dryRun = false, output }) {
    this.wateringTime = wateringTime;
    this.coolDownTime = coolDownTime;
    this.dryRun = dryRun;
    this.output = output ?? new five.Led('A1');
    this.isBusy = false;
    this.off();
  }

  /**
   * @returns {Promise<boolean>} true if the pump ran, false if it was still busy.
   */
  async water() {
    if (this.isBusy) {
      console.log('Watering is already running.');
      return false;
    }

    this.isBusy = true;
    try {
      console.log(`Start watering for ${this.wateringTime} ms${this.dryRun ? ' (dry run)' : ''}`);
      this.on();
      await sleep(this.wateringTime);
    } finally {
      this.off();
    }

    await sleep(this.coolDownTime);
    this.isBusy = false;
    return true;
  }

  on() {
    if (!this.dryRun) this.output.on();
  }

  /** Always safe to call, also during shutdown. */
  off() {
    this.output.off();
  }
}
