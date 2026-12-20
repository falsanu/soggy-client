/**
 * Reads the configuration from environment variables, applies defaults and
 * converts every value to the right type. Invalid values fail fast at startup
 * instead of causing odd behaviour while the pump is running.
 */

const DEFAULTS = {
  DEBUG: 'false',
  SERIAL_PORT: '',
  API_ENDPOINT: 'http://localhost:3000',
  API_PATH: '/api/data',
  API_TIMEOUT: '10000',
  PLANT_ID: '',
  WATERING_TRIGGER_VALUE: '800',
  WATERING_TIME: '5000',
  WATERING_COOLDOWN: '2000',
  MEASURE_INTERVAL: '1800000',
  MEASURE_SAMPLES: '10',
  WATER_TANK_DEPTH: '150',
  MIN_WATER_LEVEL: '30',
  MAIL_HOST: '',
  MAIL_PORT: '465',
  MAIL_SERVICE: 'gmail',
  MAIL_USER: '',
  MAIL_PASS: '',
  MAIL_RECEIVER: '',
  MAIL_INTERVAL: '86400000',
};

function toBoolean(name, value) {
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off', ''].includes(normalized)) return false;
  throw new Error(`${name} must be a boolean (true/false), got "${value}"`);
}

function toNumber(name, value, { min = -Infinity, max = Infinity } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new Error(`${name} must be a number between ${min} and ${max}, got "${value}"`);
  }
  return number;
}

/**
 * @param {NodeJS.ProcessEnv} env
 */
export function loadConfig(env = process.env) {
  const get = (name) => {
    const value = env[name];
    return value === undefined || value === '' ? DEFAULTS[name] : value;
  };

  const config = {
    debug: toBoolean('DEBUG', get('DEBUG')),
    serialPort: get('SERIAL_PORT') || null,
    api: {
      endpoint: get('API_ENDPOINT'),
      path: get('API_PATH'),
      timeout: toNumber('API_TIMEOUT', get('API_TIMEOUT'), { min: 100 }),
      plantId: get('PLANT_ID') || null,
    },
    watering: {
      triggerValue: toNumber('WATERING_TRIGGER_VALUE', get('WATERING_TRIGGER_VALUE'), {
        min: 0,
        max: 1023,
      }),
      time: toNumber('WATERING_TIME', get('WATERING_TIME'), { min: 100, max: 60_000 }),
      coolDown: toNumber('WATERING_COOLDOWN', get('WATERING_COOLDOWN'), { min: 0 }),
    },
    measure: {
      interval: toNumber('MEASURE_INTERVAL', get('MEASURE_INTERVAL'), { min: 1000 }),
      samples: toNumber('MEASURE_SAMPLES', get('MEASURE_SAMPLES'), { min: 1, max: 100 }),
    },
    tank: {
      depth: toNumber('WATER_TANK_DEPTH', get('WATER_TANK_DEPTH'), { min: 1 }),
      minWaterLevel: toNumber('MIN_WATER_LEVEL', get('MIN_WATER_LEVEL'), { min: 0 }),
    },
    mail: {
      host: get('MAIL_HOST') || null,
      port: toNumber('MAIL_PORT', get('MAIL_PORT'), { min: 1, max: 65535 }),
      service: get('MAIL_SERVICE') || null,
      user: get('MAIL_USER') || null,
      pass: get('MAIL_PASS') || null,
      receiver: get('MAIL_RECEIVER') || null,
      interval: toNumber('MAIL_INTERVAL', get('MAIL_INTERVAL'), { min: 0 }),
    },
  };

  if (config.tank.minWaterLevel >= config.tank.depth) {
    throw new Error('MIN_WATER_LEVEL must be smaller than WATER_TANK_DEPTH');
  }

  return Object.freeze(config);
}
