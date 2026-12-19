/**
 * Ties sensors, pump and services together: measure the soil moisture in a
 * fixed interval, water the plant when it is too dry and there is enough water
 * in the tank, and report everything to the backend.
 */
export class Planty {
  /**
   * @param {{
   *   hygrometer: import('./hardware/Hygrometer.js').Hygrometer,
   *   waterPump: import('./hardware/WaterPump.js').WaterPump,
   *   waterLevelSensor: import('./hardware/WaterLevelSensor.js').WaterLevelSensor,
   *   dataLogger: import('./services/DataLogger.js').DataLogger,
   *   mailer: import('./services/DataMailer.js').DataMailer,
   *   wateringTriggerValue: number,
   *   measureInterval: number,
   *   samples?: number,
   * }} options
   */
  constructor({
    hygrometer,
    waterPump,
    waterLevelSensor,
    dataLogger,
    mailer,
    wateringTriggerValue,
    measureInterval,
    samples = 10,
  }) {
    this.hygrometer = hygrometer;
    this.waterPump = waterPump;
    this.waterLevelSensor = waterLevelSensor;
    this.dataLogger = dataLogger;
    this.mailer = mailer;
    this.wateringTriggerValue = wateringTriggerValue;
    this.measureInterval = measureInterval;
    this.samples = samples;
    this.timer = null;
    this.isRunningCycle = false;
  }

  /** Runs one cycle right away and then every `measureInterval` ms. */
  start() {
    if (this.timer) return;
    const run = () => {
      this.runCycle().catch((error) => console.error('Measurement cycle failed:', error));
    };
    this.timer = setInterval(run, this.measureInterval);
    run();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  /** Switches every actuator off. Used on shutdown and on fatal errors. */
  safeShutdown() {
    this.stop();
    for (const action of [() => this.waterPump.off(), () => this.hygrometer.powerOff()]) {
      try {
        action();
      } catch (error) {
        console.error('Error while switching hardware off:', error);
      }
    }
  }

  async runCycle() {
    if (this.isRunningCycle) {
      console.log('Previous measurement still running, skipping this one.');
      return null;
    }
    this.isRunningCycle = true;

    try {
      const hygroValue = await this.hygrometer.measure({ samples: this.samples });
      const level = this.waterLevelSensor.level();
      const hasWater = level?.hasWater ?? false;
      const needsWater = hygroValue > this.wateringTriggerValue;
      const willWater = needsWater && hasWater;

      if (!level) {
        console.warn('No reading from the water level sensor yet, not watering to protect the pump.');
      } else if (!hasWater) {
        console.log(`Water level low (${Math.round(level.percentage)} %), will not water.`);
        await this.mailer.sendStatusMail({
          hygroValue,
          willWater,
          waterLevel: level.percentage,
          waterAboveGround: level.waterAboveGround,
          hasWater,
        });
      }

      console.log(
        `Data :: hygro ${hygroValue} :: needsWater ${needsWater} :: willWater ${willWater} :: ` +
          `waterLevel ${level ? Math.round(level.percentage) + ' %' : 'unknown'}`,
      );

      const watering = willWater ? this.waterPump.water() : Promise.resolve(false);
      await Promise.all([
        watering,
        this.dataLogger.logData({ hygroValue, willWater, waterLevel: level?.percentage ?? null }),
      ]);

      return { hygroValue, needsWater, willWater, level };
    } finally {
      this.isRunningCycle = false;
    }
  }
}
