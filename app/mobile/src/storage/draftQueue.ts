import type { CaseDraft } from './draftStore';

export function mergeDraftInList(drafts: CaseDraft[], draft: CaseDraft): CaseDraft[] {
  return [draft, ...drafts.filter((item) => item.id !== draft.id)];
}

export function removeDraftFromList(drafts: CaseDraft[], id: string): CaseDraft[] {
  return drafts.filter((item) => item.id !== id);
}
