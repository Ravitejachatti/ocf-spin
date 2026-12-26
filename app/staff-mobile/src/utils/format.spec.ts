import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatInr } from './format';

test('formats finite numbers and numeric strings safely', () => {
  assert.equal(formatInr(125), '125.00');
  assert.equal(formatInr('49.5'), '49.50');
  assert.equal(formatInr(3.1415, 1), '3.1');
});

test('falls back to 0.00 on invalid or null values', () => {
  assert.equal(formatInr(null), '0.00');
  assert.equal(formatInr(undefined), '0.00');
  assert.equal(formatInr(Number.NaN), '0.00');
  assert.equal(formatInr('abc'), '0.00');
});
