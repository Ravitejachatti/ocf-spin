import test from 'node:test';
import assert from 'node:assert/strict';
import { statusLabels } from './statusLabels';

test('status labels cover the member-facing case, order and soil statuses', () => {
  assert.deepEqual(statusLabels.DRAFT, { en: 'Draft', te: 'డ్రాఫ్ట్' });
  assert.equal(statusLabels.CLAIMED.en, 'Awaiting verification');
  assert.equal(statusLabels.REPORT_AVAILABLE.te, 'రిపోర్ట్ అందుబాటులో ఉంది');
});

test('unknown statuses remain available for a safe fallback', () => {
  assert.equal(statusLabels.UNKNOWN, undefined);
});
