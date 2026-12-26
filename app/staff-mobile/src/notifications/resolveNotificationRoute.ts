import { StaffRole } from '../auth/roleGuard';

export function resolveNotificationRoute(
  role: StaffRole,
  type: string,
  linkPath?: string | null,
): string | null {
  const path = linkPath ?? '';
  const idMatch = path.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  const entityId = idMatch?.[1];

  if (role === 'EXPERT') {
    if (path.includes('case') && entityId) return `/(expert)/cases/${entityId}`;
    if (path.includes('article') && entityId) return `/(expert)/articles/${entityId}`;
    if (type.startsWith('case.')) return '/(expert)';
    if (type.startsWith('article.')) return '/(expert)/articles';
    if (type.includes('credential')) return '/(expert)/credentials';
  }

  if (role === 'MODERATOR') {
    if (path.includes('case') && entityId) return `/(moderator)/cases/${entityId}`;
    if (type.startsWith('case.')) return '/(moderator)';
    if (type.startsWith('article.')) return '/(moderator)/articles';
    if (type.includes('soil')) return '/(moderator)/soil-lab';
    if (type.includes('booking')) return '/(moderator)/bookings';
  }

  if (role === 'VENDOR') {
    if (path.includes('product') && entityId) return `/(vendor)/products/${entityId}`;
    return '/(vendor)';
  }

  // Security boundary (BR-T2 / FR-T4): SUPPORT_AGENT only routes to order/dispatch screens.
  if (role === 'SUPPORT_AGENT') {
    if (path.includes('order') && entityId) return `/(support)/orders/${entityId}`;
    return '/(support)';
  }

  if (role === 'ADMINISTRATOR') {
    if (type.includes('credential') || type.includes('vendor') || type.includes('payment') || type.includes('article')) {
      return '/(admin)/approvals';
    }
    if (type.startsWith('stock.') || path.includes('products')) return '/(admin)/products';
    if (type === 'auth.password_reset_requested' || path.includes('members')) return '/(admin)/people';
    if (type.includes('order')) return '/(admin)/orders';
    if (type.includes('booking')) return '/(admin)/bookings';
    if (type === 'release.update') return '/(admin)';
    return '/(admin)';
  }

  return null;
}
