import { mergeDraftInList, removeDraftFromList } from './draftQueue';
import { draftKey, outboxKey } from './secureKeys';
import { deleteItemAsync, getItemAsync, setItemAsync } from './secureStore';

export interface EvidenceAsset {
  uri: string;
  name: string;
  mimeType: string;
}

export interface CaseDraft {
  id: string;
  accountKey: string;
  farmLandId: string;
  categoryId: string;
  cropId?: string;
  cropName?: string;
  relatedCaseId?: string;
  requestPriority?: boolean;
  problemDescription: string;
  evidenceNotes?: string;
  evidenceUris: string[];
  evidenceAssets?: EvidenceAsset[];
  serverCaseId?: string;
  status: 'draft' | 'created' | 'submit-pending';
  updatedAt: string;
}

export interface OutboxItem {
  id: string;
  accountKey: string;
  kind: 'create-submit';
  draft: CaseDraft;
  createdAt: string;
  attempts: number;
  lastError?: string;
  uncertain: boolean;
}

export async function clearAccountDraftStorage(accountKey: string) {
  await Promise.all([
    deleteItemAsync(draftKey(accountKey)),
    deleteItemAsync(outboxKey(accountKey)),
  ]);
}

export async function loadDrafts(accountKey: string): Promise<CaseDraft[]> {
  const raw = await getItemAsync(draftKey(accountKey));
  return raw ? JSON.parse(raw) as CaseDraft[] : [];
}
export async function saveDraft(draft: CaseDraft): Promise<CaseDraft[]> {
  const drafts = await loadDrafts(draft.accountKey);
  const next = mergeDraftInList(drafts, draft);
  await setItemAsync(draftKey(draft.accountKey), JSON.stringify(next));
  return next;
}
export async function removeDraft(accountKey: string, id: string) {
  const next = removeDraftFromList(await loadDrafts(accountKey), id);
  await setItemAsync(draftKey(accountKey), JSON.stringify(next));
}

export async function loadOutbox(accountKey: string): Promise<OutboxItem[]> {
  const raw = await getItemAsync(outboxKey(accountKey));
  return raw ? JSON.parse(raw) as OutboxItem[] : [];
}
export async function saveOutbox(accountKey: string, items: OutboxItem[]) {
  await setItemAsync(outboxKey(accountKey), JSON.stringify(items));
}
