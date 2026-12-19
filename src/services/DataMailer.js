import nodemailer from 'nodemailer';

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );

/**
 * Sends a status mail when the water tank is running low. At most one mail is
 * sent per `interval`.
 */
export class DataMailer {
  /**
   * @param {{ host?: string|null, port?: number, service?: string|null, user?: string|null, pass?: string|null,
   *           receiver?: string|null, interval?: number, transporter?: { sendMail: Function }, now?: () => number }} options
   */
  constructor({ host, port = 465, service, user, pass, receiver, interval = 86_400_000, transporter, now = Date.now }) {
    this.user = user;
    this.receiver = receiver;
    this.interval = interval;
    this.now = now;
    this.lastSentAt = null;
    this.isActive = Boolean(transporter || (user && pass && receiver));

    if (!this.isActive) return;

    this.transporter =
      transporter ??
      nodemailer.createTransport(
        host
          ? { host, port, secure: port === 465, auth: { user, pass } }
          : { service: service ?? 'gmail', auth: { user, pass } },
      );
  }

  /**
   * @param {{ hygroValue: number, waterLevel: number | null, waterAboveGround: number | null, hasWater: boolean }} data
   * @returns {Promise<boolean>} whether a mail was sent
   */
  async sendStatusMail(data) {
    if (!this.isActive) {
      console.log('Mailer not configured, not sending mail.');
      return false;
    }
    if (this.lastSentAt !== null && this.now() - this.lastSentAt < this.interval) {
      console.log('Mail already sent within interval, not sending another one.');
      return false;
    }

    const waterWarning = data.hasWater ? '' : `<h2 style="color:red">Die Pflanze braucht Wasser</h2>`;
    const waterLevel =
      data.waterAboveGround === null
        ? 'unbekannt'
        : `${Math.round(data.waterAboveGround)} mm (${Math.round(data.waterLevel)} %)`;

    try {
      await this.transporter.sendMail({
        from: `"Plant Status 🌱" <${this.user}>`,
        to: this.receiver,
        subject: 'Deine Pflanze braucht Dich!',
        text: `Wasserpegel: ${waterLevel}\nFeuchtigkeitswert: ${data.hygroValue}`,
        html: `<h1>Aktueller Status der Pflanze</h1>
          ${waterWarning}
          <h3>Aktueller Wasserpegel: ${escapeHtml(waterLevel)}</h3>
          <h3>Aktueller Feuchtigkeitswert: ${escapeHtml(data.hygroValue)}</h3>
          <pre>${escapeHtml(JSON.stringify(data, null, 2))}</pre>`,
      });
      this.lastSentAt = this.now();
      console.log(`Status mail sent to ${this.receiver}`);
      return true;
    } catch (error) {
      console.error(`Could not send status mail: ${error.message}`);
      return false;
    }
  }
}
