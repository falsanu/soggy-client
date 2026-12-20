import five from 'johnny-five';
import bindTransport from 'firmata-io';
import { SerialPort } from 'serialport';

const { Firmata } = bindTransport;

// Arduino boards show up as ttyUSB*/ttyACM* (Linux), cu.usbmodem*/cu.usbserial* (macOS) or COM* (Windows).
const ARDUINO_PORT = /usb|acm|COM\d+/i;

async function findSerialPort() {
  const ports = await SerialPort.list();
  const match = ports.find((port) => ARDUINO_PORT.test(port.path));
  if (!match) {
    const found = ports.map((port) => port.path).join(', ') || 'none';
    throw new Error(`No Arduino found. Set SERIAL_PORT explicitly. Available ports: ${found}`);
  }
  return match.path;
}

/**
 * Connects to the Arduino (running StandardFirmata / PingFirmata) and resolves
 * once johnny-five reports the board as ready.
 *
 * johnny-five ships an outdated serialport, so we open the port ourselves with
 * the current serialport release and hand it over as Firmata IO.
 *
 * @param {{ serialPort?: string | null, debug?: boolean }} options
 * @returns {Promise<import('johnny-five').Board>}
 */
export async function connectBoard({ serialPort, debug = false } = {}) {
  const path = serialPort || (await findSerialPort());
  const port = new SerialPort({ path, baudRate: 57600 });
  const io = new Firmata(port);

  return new Promise((resolve, reject) => {
    // Errors before "ready" (e.g. port not found, permission denied) are only
    // emitted on the IO object, so we have to listen there.
    const onConnectError = (error) => {
      reject(new Error(`Could not connect to Arduino on ${path}: ${error.message ?? error}`));
    };
    io.once('error', onConnectError);

    const board = new five.Board({ io, repl: false, debug, timeout: 30_000 });
    board.once('ready', () => {
      io.off('error', onConnectError);
      resolve(board);
    });
  });
}
