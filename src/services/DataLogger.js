/**
 * Sends measurements to the Soggy backend.
 */
export class DataLogger {
  /**
   * @param {{ endpoint: string, path: string, plantId: string | null, timeout?: number, fetch?: typeof fetch }} options
   */
  constructor({ endpoint, path, plantId, timeout = 10_000, fetch: fetchImpl = globalThis.fetch }) {
    this.url = new URL(path, withProtocol(endpoint)).toString();
    this.plantId = plantId;
    this.timeout = timeout;
    this.fetch = fetchImpl;
  }

  get isActive() {
    return Boolean(this.plantId);
  }

  /**
   * Never throws: a missing network connection must not stop the watering loop.
   *
   * @param {{ hygroValue: number, willWater: boolean, waterLevel: number | null }} data
   * @returns {Promise<boolean>} whether the backend accepted the data
   */
  async logData({ hygroValue, willWater, waterLevel }) {
    if (!this.isActive) {
      console.log('No PLANT_ID configured, not sending data to the API.');
      return false;
    }

    try {
      const response = await this.fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plantId: this.plantId, hygro: hygroValue, waterLevel, willWater }),
        signal: AbortSignal.timeout(this.timeout),
      });
      if (!response.ok) {
        console.error(`API responded with ${response.status} ${response.statusText}`);
        return false;
      }
      console.log(`Data sent to ${this.url}`);
      return true;
    } catch (error) {
      console.error(`Could not send data to ${this.url}: ${error.message}`);
      return false;
    }
  }
}

// The old config used values like "localhost:3000" without a protocol.
function withProtocol(endpoint) {
  return /^https?:\/\//.test(endpoint) ? endpoint : `http://${endpoint}`;
}
