const accountKeyPart = (accountKey: string) =>
  Array.from(accountKey).map((character) => character.charCodeAt(0).toString(16)).join('');

export const draftKey = (accountKey: string) => `draft${accountKeyPart(accountKey)}`;
export const outboxKey = (accountKey: string) => `outbox${accountKeyPart(accountKey)}`;
