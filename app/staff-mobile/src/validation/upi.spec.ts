import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValidContactPhone, isValidUpiId } from './upi';

test('validates UPI IDs matching backend rule', () => {
  assert.equal(isValidUpiId('shop@okaxis'), true);
  assert.equal(isValidUpiId('hariharaa.store-1@ybl'), true);
  assert.equal(isValidUpiId('not-a-upi'), false);
  assert.equal(isValidUpiId('a@ok'), false);
  assert.equal(isValidUpiId('shop@ok-axis'), false);
});

test('validates optional contact phone numbers', () => {
  assert.equal(isValidContactPhone(''), true);
  assert.equal(isValidContactPhone('+91 98765 43210'), true);
  assert.equal(isValidContactPhone('abc12345'), false);
});
