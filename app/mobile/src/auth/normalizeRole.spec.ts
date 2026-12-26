import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRole } from './normalizeRole';

test('maps legacy farmer and customer roles to member', () => {
  assert.equal(normalizeRole('FARMER'), 'MEMBER');
  assert.equal(normalizeRole('CUSTOMER'), 'MEMBER');
});

test('preserves staff roles and never elevates unknown roles', () => {
  assert.equal(normalizeRole('EXPERT'), 'EXPERT');
  assert.equal(normalizeRole('SOMETHING_ELSE'), 'MEMBER');
});
