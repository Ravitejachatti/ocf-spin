import test from 'node:test';
import assert from 'node:assert/strict';
import type { CaseDraft } from './draftStore';
import { draftKey, outboxKey } from './secureKeys';
import { mergeDraftInList, removeDraftFromList } from './draftQueue';

const draft = (id: string, description = 'Leaf spots'): CaseDraft => ({
  id,
  accountKey: '919000000000',
  farmLandId: 'farm',
  categoryId: 'category',
  problemDescription: description,
  evidenceUris: [],
  status: 'draft',
  updatedAt: '2026-12-17T00:00:00Z',
});

test('draft merge replaces an existing id without duplication', () => {
  const result = mergeDraftInList([draft('one'), draft('two')], draft('one', 'Updated'));
  assert.equal(result.length, 2);
  assert.equal(result[0].problemDescription, 'Updated');
});

test('draft removal affects only the requested draft', () => {
  const result = removeDraftFromList([draft('one'), draft('two')], 'one');
  assert.deepEqual(result.map((item) => item.id), ['two']);
});

test('draft merge preserves follow-up, priority and evidence metadata', () => {
  const updated: CaseDraft = {
    ...draft('one'),
    relatedCaseId: 'earlier-case',
    requestPriority: true,
    evidenceUris: ['file:///evidence.mp4'],
    evidenceAssets: [{
      uri: 'file:///evidence.mp4',
      name: 'evidence.mp4',
      mimeType: 'video/mp4',
    }],
  };

  const result = mergeDraftInList([draft('one')], updated);

  assert.equal(result[0].relatedCaseId, 'earlier-case');
  assert.equal(result[0].requestPriority, true);
  assert.deepEqual(result[0].evidenceAssets, updated.evidenceAssets);
});

test('SecureStore account keys contain no separators', () => {
  const accountKey = '919000000000';
  assert.match(draftKey(accountKey), /^[A-Za-z0-9]+$/);
  assert.match(outboxKey(accountKey), /^[A-Za-z0-9]+$/);
  assert.notEqual(draftKey(accountKey), outboxKey(accountKey));
});
