import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isStaffRole, parseStaffRole, roleHomeRoute } from './roleGuard';

test('accepts all five staff roles', () => {
  assert.equal(parseStaffRole('MODERATOR'), 'MODERATOR');
  assert.equal(parseStaffRole('EXPERT'), 'EXPERT');
  assert.equal(parseStaffRole('VENDOR'), 'VENDOR');
  assert.equal(parseStaffRole('SUPPORT_AGENT'), 'SUPPORT_AGENT');
  assert.equal(parseStaffRole('ADMINISTRATOR'), 'ADMINISTRATOR');
});

test('rejects member and legacy farmer/customer roles', () => {
  assert.equal(parseStaffRole('MEMBER'), null);
  assert.equal(parseStaffRole('FARMER'), null);
  assert.equal(parseStaffRole('CUSTOMER'), null);
  assert.equal(parseStaffRole('UNKNOWN'), null);
  assert.equal(isStaffRole('MEMBER'), false);
});

test('maps each staff role to its isolated route group', () => {
  assert.equal(roleHomeRoute('MODERATOR'), '/(moderator)');
  assert.equal(roleHomeRoute('EXPERT'), '/(expert)');
  assert.equal(roleHomeRoute('VENDOR'), '/(vendor)');
  assert.equal(roleHomeRoute('SUPPORT_AGENT'), '/(support)');
  assert.equal(roleHomeRoute('ADMINISTRATOR'), '/(admin)');
});
