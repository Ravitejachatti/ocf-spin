export type AppRole = 'MEMBER' | 'MODERATOR' | 'EXPERT' | 'ADMINISTRATOR' | 'VENDOR' | 'SUPPORT_AGENT';

export function normalizeRole(role: string): AppRole {
  if (role === 'FARMER' || role === 'CUSTOMER') return 'MEMBER';
  if (role === 'MODERATOR' || role === 'EXPERT' || role === 'ADMINISTRATOR' || role === 'VENDOR' || role === 'SUPPORT_AGENT') return role;
  return 'MEMBER';
}
