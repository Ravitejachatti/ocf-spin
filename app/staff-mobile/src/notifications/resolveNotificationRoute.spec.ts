import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveNotificationRoute } from './resolveNotificationRoute';

const sampleId = '11111111-2222-3333-4444-555555555555';

test('routes expert notifications to case and article details', () => {
  assert.equal(resolveNotificationRoute('EXPERT', 'case.assigned', `/expert/cases/${sampleId}`), `/(expert)/cases/${sampleId}`);
  assert.equal(resolveNotificationRoute('EXPERT', 'article.rejected', `/expert/articles/${sampleId}`), `/(expert)/articles/${sampleId}`);
});

test('keeps support agent strictly inside order dispatch routes', () => {
  assert.equal(resolveNotificationRoute('SUPPORT_AGENT', 'case.assigned', `/cases/${sampleId}`), '/(support)');
  assert.equal(resolveNotificationRoute('SUPPORT_AGENT', 'order.placed', `/marketplace/orders/${sampleId}`), `/(support)/orders/${sampleId}`);
});

test('routes admin approval notifications to approvals inbox', () => {
  assert.equal(resolveNotificationRoute('ADMINISTRATOR', 'expert.credential.pending', ''), '/(admin)/approvals');
  assert.equal(resolveNotificationRoute('ADMINISTRATOR', 'order.placed', ''), '/(admin)/orders');
});
