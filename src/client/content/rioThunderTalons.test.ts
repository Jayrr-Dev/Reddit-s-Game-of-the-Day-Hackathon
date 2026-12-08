import assert from 'node:assert/strict';
import test from 'node:test';
import { RIO_THUNDER_TALONS_CONTACTS_MS, RIO_THUNDER_TALONS_DURATION_MS, RIO_THUNDER_TALONS_FIRST_CONTACT_MS, RIO_THUNDER_TALONS_HOLDS, RIO_THUNDER_TALONS_ROWS } from './rioThunderTalons.ts';

void test('grounded Thunder Talons has three timed contacts and room for the idle recovery', () => {
  assert.equal(RIO_THUNDER_TALONS_HOLDS.length, 3 * RIO_THUNDER_TALONS_ROWS);
  assert.deepEqual(RIO_THUNDER_TALONS_CONTACTS_MS, [112, 272, 432]);
  assert.equal(RIO_THUNDER_TALONS_FIRST_CONTACT_MS, 112);
  assert.equal(RIO_THUNDER_TALONS_DURATION_MS, 560);
});
