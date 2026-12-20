/**
 * Hardware self test. Checks the components one by one.
 *
 *   npm run self-test -- hygro      # print soil moisture readings
 *   npm run self-test -- level      # print water level readings
 *   npm run self-test -- pump       # run the pump once for WATERING_TIME
 *   npm run self-test -- mail       # send a test status mail
 *
 * Stop with Ctrl+C.
 */
import { setTimeout as sleep } from 'node:timers/promises';
import { loadConfig } from '../src/config.js';
import { connectBoard } from '../src/board.js';
import { Hygrometer } from '../src/hardware/Hygrometer.js';
import { WaterPump } from '../src/hardware/WaterPump.js';
import { WaterLevelSensor } from '../src/hardware/WaterLevelSensor.js';
import { DataMailer } from '../src/services/DataMailer.js';

const checks = {
  async hygro() {
    const hygrometer = new Hygrometer();
    process.on('SIGINT', () => hygrometer.powerOff());
    for (;;) {
      console.log(`Hygro value: ${await hygrometer.measure({ samples: 3 })}`);
      await sleep(1000);
    }
  },
  async level(config) {
    new WaterLevelSensor({ tankDepth: config.tank.depth, minWaterLevel: config.tank.minWaterLevel, verbose: true });
    await new Promise(() => {});
  },
  async pump(config) {
    const pump = new WaterPump({ wateringTime: config.watering.time, coolDownTime: 0 });
    process.on('SIGINT', () => pump.off());
    await pump.water();
  },
  async mail(config) {
    const mailer = new DataMailer(config.mail);
    await mailer.sendStatusMail({ hygroValue: 0, waterLevel: 0, waterAboveGround: 0, hasWater: false });
  },
};

const name = process.argv[2];
if (!checks[name]) {
  console.error(`Usage: npm run self-test -- <${Object.keys(checks).join('|')}>`);
  process.exit(1);
}

const config = loadConfig();
if (name !== 'mail') {
  await connectBoard({ serialPort: config.serialPort });
}
process.on('SIGINT', () => setTimeout(() => process.exit(0), 200));
await checks[name](config);
process.exit(0);
