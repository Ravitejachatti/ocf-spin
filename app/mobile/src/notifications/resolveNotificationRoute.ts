import { routes } from '../constants/routes';

export type MemberNotificationRoute =
  | { pathname: typeof routes.caseDetail; params: { id: string } }
  | { pathname: typeof routes.knowledgeDetail; params: { id: string } }
  | { pathname: typeof routes.courseDetail; params: { id: string } }
  | { pathname: typeof routes.soilDetail; params: { id: string } }
  | { pathname: typeof routes.orderDetail; params: { id: string } }
  | { pathname: typeof routes.productDetail; params: { id: string } }
  | typeof routes.membership
  | typeof routes.addresses
  | typeof routes.changePassword
  | typeof routes.orders
  | typeof routes.cart
  | typeof routes.marketplace
  | typeof routes.knowledge
  | typeof routes.courses
  | typeof routes.soil
  | typeof routes.cases
  | typeof routes.member
  | typeof routes.notifications;

export function resolveMemberNotificationRoute(
  type?: string | null,
  linkPath?: string | null,
): MemberNotificationRoute | null {
  const path = linkPath ?? '';
  const caseMatch = path.match(/^\/cases\/([^/?#]+)/);
  if (caseMatch) return { pathname: routes.caseDetail, params: { id: caseMatch[1] } };
  const knowledgeMatch = path.match(/^\/knowledge\/([^/?#]+)/);
  if (knowledgeMatch) return { pathname: routes.knowledgeDetail, params: { id: knowledgeMatch[1] } };
  const courseMatch = path.match(/^\/courses\/([^/?#]+)/);
  if (courseMatch) return { pathname: routes.courseDetail, params: { id: courseMatch[1] } };
  const soilMatch = path.match(/^\/soil-samples\/([^/?#]+)/);
  if (soilMatch) return { pathname: routes.soilDetail, params: { id: soilMatch[1] } };
  const orderMatch = path.match(/^\/marketplace\/orders\/([^/?#]+)/);
  if (orderMatch) return { pathname: routes.orderDetail, params: { id: orderMatch[1] } };
  const productMatch = path.match(/^\/marketplace\/products\/([^/?#]+)/);
  if (productMatch) return { pathname: routes.productDetail, params: { id: productMatch[1] } };

  if (path.startsWith('/hariharaa/subscription')) return routes.membership;
  if (path.startsWith('/hariharaa/shop') || type === 'hariharaa.payment.verified') return routes.marketplace;
  if (path.startsWith('/account/addresses')) return routes.addresses;
  if (path.startsWith('/account/password')) return routes.changePassword;
  if (path.startsWith('/marketplace/orders')) return routes.orders;
  if (path.startsWith('/marketplace/cart')) return routes.cart;
  if (path.startsWith('/marketplace')) return routes.marketplace;
  if (path.startsWith('/knowledge')) return routes.knowledge;
  if (path.startsWith('/courses')) return routes.courses;
  if (path.startsWith('/soil-samples')) return routes.soil;
  if (path.startsWith('/cases')) return routes.cases;
  if (path.startsWith('/dashboard')) return routes.member;
  return null;
}
