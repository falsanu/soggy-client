import { loadConfig } from './src/config.js';
import { connectBoard } from './src/board.js';
import { Planty } from './src/Planty.js';
import { Hygrometer } from './src/hardware/Hygrometer.js';
import { WaterPump } from './src/hardware/WaterPump.js';
import { WaterLevelSensor } from './src/hardware/WaterLevelSensor.js';
import { DataLogger } from './src/services/DataLogger.js';
import { DataMailer } from './src/services/DataMailer.js';

const config = loadConfig();
console.log('Starting Soggy client with config:', {
  ...config,
  mail: { ...config.mail, pass: config.mail.pass ? '***' : null },
});

let board;
try {
  board = await connectBoard({ serialPort: config.serialPort });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
console.log('Board ready.');

const planty = new Planty({
  hygrometer: new Hygrometer(),
  waterPump: new WaterPump({
    wateringTime: config.watering.time,
    coolDownTime: config.watering.coolDown,
    dryRun: config.debug,
  }),
  waterLevelSensor: new WaterLevelSensor({
    tankDepth: config.tank.depth,
    minWaterLevel: config.tank.minWaterLevel,
    verbose: config.debug,
  }),
  dataLogger: new DataLogger(config.api),
  mailer: new DataMailer(config.mail),
  wateringTriggerValue: config.watering.triggerValue,
  measureInterval: config.measure.interval,
  samples: config.measure.samples,
});

// Make sure the pump never keeps running when the process goes down.
let shuttingDown = false;
function shutdown(reason, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Shutting down (${reason}), switching all outputs off.`);
  planty.safeShutdown();
  // Give Firmata a moment to flush the last pin writes to the board.
  setTimeout(() => process.exit(exitCode), 200);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (error) => {
  console.error(error);
  shutdown('uncaught exception', 1);
});
process.on('unhandledRejection', (error) => {
  console.error(error);
  shutdown('unhandled rejection', 1);
});
board.on('exit', () => planty.safeShutdown());

planty.start();
