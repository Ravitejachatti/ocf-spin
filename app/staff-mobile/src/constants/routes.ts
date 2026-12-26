export const routes = {
  login: '/login',
  resetPassword: '/reset-password',
  changePassword: '/change-password',
  notifications: '/notifications',
  // Moderator
  moderator: '/(moderator)',
  moderatorArticles: '/(moderator)/articles',
  moderatorSoilLab: '/(moderator)/soil-lab',
  moderatorBookings: '/(moderator)/bookings',
  moderatorMore: '/(moderator)/more',
  moderatorCaseDetail: '/(moderator)/cases/[id]',
  // Expert
  expert: '/(expert)',
  expertCaseDetail: '/(expert)/cases/[id]',
  expertArticles: '/(expert)/articles',
  expertArticleDetail: '/(expert)/articles/[id]',
  expertCredentials: '/(expert)/credentials',
  expertKnowledge: '/(expert)/knowledge',
  // Vendor
  vendor: '/(vendor)',
  vendorProductEdit: '/(vendor)/products/[id]',
  // Support Agent (strictly no agronomic case routes)
  support: '/(support)',
  supportOrderDetail: '/(support)/orders/[id]',
  // Administrator (lightweight: approvals + platform overview)
  admin: '/(admin)',
  adminApprovals: '/(admin)/approvals',
  adminOrders: '/(admin)/orders',
  adminPeople: '/(admin)/people',
  adminMore: '/(admin)/more',
} as const;
