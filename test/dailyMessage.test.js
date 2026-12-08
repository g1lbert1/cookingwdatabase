import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

//helpers.js reads the server config on import; give it what a server has.
process.env.AUTH0_DOMAIN ??= 'example.auth0.com';
process.env.AUTH0_AUDIENCE ??= 'https://example-api';
process.env.CLOUDINARY_CLOUD_NAME ??= 'democloud';
process.env.CLOUDINARY_API_KEY ??= 'key';
process.env.CLOUDINARY_API_SECRET ??= 'secret';
process.env.CLOUDINARY_FOLDER ??= 'testfolder';

const { default: helpers, DAILY_MESSAGE_MAX } = await import('../helpers.js');

describe('validateDailyMessage', () => {
  test('trims the message', () => {
    assert.equal(helpers.validateDailyMessage('  Eat your greens.\n'), 'Eat your greens.');
  });

  test('keeps line breaks inside the message', () => {
    assert.equal(helpers.validateDailyMessage('one\ntwo'), 'one\ntwo');
  });

  test('an empty or blank message is allowed and comes back empty', () => {
    assert.equal(helpers.validateDailyMessage(''), '');
    assert.equal(helpers.validateDailyMessage('   \n '), '');
  });

  test('accepts a message exactly at the limit', () => {
    const text = 'a'.repeat(DAILY_MESSAGE_MAX);
    assert.equal(helpers.validateDailyMessage(text), text);
  });

  test('refuses a message over the limit', () => {
    assert.throws(
      () => helpers.validateDailyMessage('a'.repeat(DAILY_MESSAGE_MAX + 1)),
      (e) => e.extensions?.code === 'BAD_USER_INPUT' && /500 characters/.test(e.message)
    );
  });

  test('refuses anything that is not text', () => {
    for (const value of [null, undefined, 5, {}, ['hi']]) {
      assert.throws(() => helpers.validateDailyMessage(value), (e) => e.extensions?.code === 'BAD_USER_INPUT');
    }
  });
});
