export type StaffRole = 'MODERATOR' | 'EXPERT' | 'VENDOR' | 'SUPPORT_AGENT' | 'ADMINISTRATOR';

const STAFF_ROLES: readonly StaffRole[] = [
  'MODERATOR',
  'EXPERT',
  'VENDOR',
  'SUPPORT_AGENT',
  'ADMINISTRATOR',
];

export function parseStaffRole(role: string | null | undefined): StaffRole | null {
  if (!role) return null;
  if (STAFF_ROLES.includes(role as StaffRole)) return role as StaffRole;
  return null;
}

export function isStaffRole(role: string | null | undefined): role is StaffRole {
  return parseStaffRole(role) !== null;
}

export function roleHomeRoute(role: StaffRole): '/(moderator)' | '/(expert)' | '/(vendor)' | '/(support)' | '/(admin)' {
  switch (role) {
    case 'MODERATOR':
      return '/(moderator)';
    case 'EXPERT':
      return '/(expert)';
    case 'VENDOR':
      return '/(vendor)';
    case 'SUPPORT_AGENT':
      return '/(support)';
    case 'ADMINISTRATOR':
      return '/(admin)';
  }
}

export function roleDisplayName(role: StaffRole): { en: string; te: string } {
  switch (role) {
    case 'MODERATOR':
      return { en: 'Moderator', te: 'మోడరేటర్' };
    case 'EXPERT':
      return { en: 'Agricultural Expert', te: 'వ్యవసాయ నిపుణుడు' };
    case 'VENDOR':
      return { en: 'Vendor / Partner', te: 'విక్రేత / భాగస్వామి' };
    case 'SUPPORT_AGENT':
      return { en: 'Support & Dispatch', te: 'సపోర్ట్ & డిస్పాచ్' };
    case 'ADMINISTRATOR':
      return { en: 'Administrator', te: 'అడ్మినిస్ట్రేటర్' };
  }
}
