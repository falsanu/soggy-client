import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DataMailer } from '../src/services/DataMailer.js';

const data = { hygroValue: 900, waterLevel: 10, waterAboveGround: 15, hasWater: false };

test('sends at most one mail per interval', async () => {
  let now = 0;
  const sent = [];
  const mailer = new DataMailer({
    user: 'me@example.com',
    receiver: 'plant@example.com',
    interval: 1000,
    now: () => now,
    transporter: { sendMail: async (mail) => sent.push(mail) },
  });

  assert.equal(await mailer.sendStatusMail(data), true);
  now = 500;
  assert.equal(await mailer.sendStatusMail(data), false);
  now = 1500;
  assert.equal(await mailer.sendStatusMail(data), true);
  assert.equal(sent.length, 2);
  assert.match(sent[0].html, /braucht Wasser/);
});

test('is inactive without credentials', async () => {
  const mailer = new DataMailer({});
  assert.equal(mailer.isActive, false);
  assert.equal(await mailer.sendStatusMail(data), false);
});

test('retries on the next cycle when sending failed', async () => {
  let fail = true;
  const mailer = new DataMailer({
    transporter: {
      sendMail: async () => {
        if (fail) throw new Error('smtp down');
      },
    },
  });
  assert.equal(await mailer.sendStatusMail(data), false);
  fail = false;
  assert.equal(await mailer.sendStatusMail(data), true);
});
