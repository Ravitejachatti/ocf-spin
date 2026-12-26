import { apiRequest, apiUpload } from './client';
import type {
  AuditLogItem,
  CaseCategoryItem,
  CaseHistoryEvent,
  CaseSummary,
  CourseItem,
  CropCategoryItem,
  CropItem,
  ExpertProfileItem,
  HariharaaSettingsItem,
  KnowledgeArticleItem,
  LessonItem,
  MediaLibraryItem,
  MemberItem,
  MembershipPlanItem,
  NotificationItem,
  OrderItem,
  PendingSubscriptionPayment,
  ProductBookingItem,
  ProductCategoryItem,
  ProductItem,
  RegionItem,
  ReportsSummary,
  SeasonalTipItem,
  SoilSampleItem,
  StaffUserSummary,
  StockMovementItem,
  TagItem,
  TemporaryPasswordResult,
  UsageSummary,
  VendorProfileItem,
} from './domain';

// --- Shared ---
export const configApi = {
  listCrops: () => apiRequest<CropItem[]>('/configuration/crops'),
  createCrop: (body: { name: string; nameTe?: string; categories?: string[] }) =>
    apiRequest<CropItem>('/configuration/crops', { method: 'POST', body }),
  updateCrop: (id: string, body: { name?: string; nameTe?: string; categories?: string[]; isActive?: boolean }) =>
    apiRequest<CropItem>(`/configuration/crops/${id}`, { method: 'PATCH', body }),
  listCropCategories: () => apiRequest<CropCategoryItem[]>('/configuration/crop-categories'),
  createCropCategory: (body: { nameEn: string; nameTe: string; parentKey?: string }) =>
    apiRequest<CropCategoryItem>('/configuration/crop-categories', { method: 'POST', body }),
  updateCropCategory: (id: string, body: { nameEn?: string; nameTe?: string; sortOrder?: number; isActive?: boolean }) =>
    apiRequest<CropCategoryItem>(`/configuration/crop-categories/${id}`, { method: 'PATCH', body }),
  listCaseCategories: () => apiRequest<CaseCategoryItem[]>('/configuration/case-categories'),
  createCaseCategory: (name: string) =>
    apiRequest<CaseCategoryItem>('/configuration/case-categories', { method: 'POST', body: { name } }),
  listTags: () => apiRequest<TagItem[]>('/configuration/tags'),
  createTag: (name: string) => apiRequest<TagItem>('/configuration/tags', { method: 'POST', body: { name } }),
  listRegions: () => apiRequest<RegionItem[]>('/configuration/regions'),
  createRegion: (body: { name: string; state: string }) =>
    apiRequest<RegionItem>('/configuration/regions', { method: 'POST', body }),
  listProductCategories: () => apiRequest<ProductCategoryItem[]>('/marketplace/categories'),
};

export const seasonalApi = {
  list: () => apiRequest<SeasonalTipItem[]>('/seasonal-tips'),
  create: (body: {
    titleEn: string;
    titleTe: string;
    bodyEn: string;
    bodyTe: string;
    startMonth: number;
    endMonth: number;
    cropId?: string;
  }) => apiRequest<SeasonalTipItem>('/seasonal-tips', { method: 'POST', body }),
  update: (
    id: string,
    body: {
      titleEn?: string;
      titleTe?: string;
      bodyEn?: string;
      bodyTe?: string;
      startMonth?: number;
      endMonth?: number;
      cropId?: string | null;
      isActive?: boolean;
    },
  ) => apiRequest<SeasonalTipItem>(`/seasonal-tips/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => apiRequest(`/seasonal-tips/${id}`, { method: 'DELETE' }),
};

export const coursesApi = {
  listAll: () => apiRequest<CourseItem[]>('/courses'),
  get: (id: string) => apiRequest<CourseItem>(`/courses/${id}`),
  create: (body: { title: string; description: string; cropId?: string }) =>
    apiRequest<CourseItem>('/courses', { method: 'POST', body }),
  update: (id: string, body: { title?: string; description?: string; cropId?: string }) =>
    apiRequest<CourseItem>(`/courses/${id}`, { method: 'PATCH', body }),
  publish: (id: string) => apiRequest<CourseItem>(`/courses/${id}/publish`, { method: 'POST' }),
  unpublish: (id: string) => apiRequest<CourseItem>(`/courses/${id}/unpublish`, { method: 'POST' }),
  listLessons: (id: string) => apiRequest<LessonItem[]>(`/courses/${id}/lessons`),
  addLesson: (
    id: string,
    body: { title: string; contentType: 'VIDEO' | 'AUDIO' | 'PDF' | 'ASSIGNMENT'; assignmentText?: string },
  ) => apiRequest<LessonItem>(`/courses/${id}/lessons`, { method: 'POST', body }),
};

export const marketplaceApi = {
  listPublished: (search?: string) =>
    apiRequest<ProductItem[]>(search?.trim() ? `/marketplace/products?search=${encodeURIComponent(search.trim())}` : '/marketplace/products'),
};

export const mediaApi = {
  list: () => apiRequest<MediaLibraryItem[]>('/media'),
};

export const notificationsApi = {
  list: () => apiRequest<NotificationItem[]>('/notifications'),
  unreadCount: () => apiRequest<{ count: number }>('/notifications/unread-count'),
  markRead: (id: string) => apiRequest(`/notifications/${id}/read`, { method: 'POST' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'POST' }),
};

export const meApi = {
  profile: () => apiRequest<StaffUserSummary & { preferredLanguage?: string }>('/users/me'),
};

// --- Expert ---
export const expertApi = {
  listAssignedCases: () => apiRequest<CaseSummary[]>('/cases/assigned'),
  getCase: (id: string) => apiRequest<CaseSummary>(`/cases/${id}`),
  getCaseHistory: (id: string) => apiRequest<CaseHistoryEvent[]>(`/cases/${id}/history`),
  startWork: (id: string) => apiRequest<CaseSummary>(`/cases/${id}/start-work`, { method: 'POST' }),
  requestFollowUp: (id: string, question: string) =>
    apiRequest<CaseSummary>(`/cases/${id}/request-followup`, { method: 'POST', body: { question } }),
  answerCase: (id: string, resolutionNotes: string) =>
    apiRequest<CaseSummary>(`/cases/${id}/answer`, { method: 'POST', body: { resolutionNotes } }),
  setCategory: (id: string, categoryId: string) =>
    apiRequest<CaseSummary>(`/cases/${id}/category`, { method: 'PATCH', body: { categoryId } }),
  uploadVoice: (id: string, uri: string, fileName: string, mimeType: string) =>
    apiUpload<CaseSummary>(`/cases/${id}/voice`, uri, fileName, mimeType),
  listMyArticles: () => apiRequest<KnowledgeArticleItem[]>('/knowledge/mine'),
  getArticle: (id: string) => apiRequest<KnowledgeArticleItem>(`/knowledge/${id}`),
  updateArticle: (
    id: string,
    body: {
      title?: string;
      symptoms?: string;
      expertSolution?: string;
      cropId?: string;
      categoryId?: string;
      tagIds?: string[];
    },
  ) => apiRequest<KnowledgeArticleItem>(`/knowledge/${id}`, { method: 'PATCH', body }),
  submitArticle: (id: string) => apiRequest<KnowledgeArticleItem>(`/knowledge/${id}/submit`, { method: 'POST' }),
  listPublishedKnowledge: () => apiRequest<KnowledgeArticleItem[]>('/knowledge/published'),
  getMyCredentials: () => apiRequest<ExpertProfileItem>('/experts/me'),
  submitCredentials: (body: { qualification: string; licenseNumber?: string }) =>
    apiRequest<ExpertProfileItem>('/experts/me/credentials', { method: 'PATCH', body }),
};

// --- Moderator ---
export const moderatorApi = {
  listCaseQueue: () => apiRequest<CaseSummary[]>('/cases/queue'),
  getCase: (id: string) => apiRequest<CaseSummary>(`/cases/${id}`),
  getCaseHistory: (id: string) => apiRequest<CaseHistoryEvent[]>(`/cases/${id}/history`),
  startReview: (id: string) => apiRequest<CaseSummary>(`/cases/${id}/review`, { method: 'POST' }),
  confirmPriority: (id: string, approve: boolean) =>
    apiRequest<CaseSummary>(`/cases/${id}/priority`, { method: 'POST', body: { approve } }),
  assignExpert: (id: string, expertId: string) =>
    apiRequest<CaseSummary>(`/cases/${id}/assign`, { method: 'POST', body: { expertId } }),
  setCategory: (id: string, categoryId: string) =>
    apiRequest<CaseSummary>(`/cases/${id}/category`, { method: 'PATCH', body: { categoryId } }),
  listVerifiedExperts: () => apiRequest<ExpertProfileItem[]>('/experts/verified'),
  listPendingArticles: () => apiRequest<KnowledgeArticleItem[]>('/knowledge/pending'),
  listFlaggedArticles: () => apiRequest<KnowledgeArticleItem[]>('/knowledge/flagged'),
  approveArticle: (id: string) => apiRequest<KnowledgeArticleItem>(`/knowledge/${id}/approve`, { method: 'POST' }),
  rejectArticle: (id: string, reason: string) =>
    apiRequest<KnowledgeArticleItem>(`/knowledge/${id}/reject`, { method: 'POST', body: { reason } }),
  clearArticleFlag: (id: string) => apiRequest<KnowledgeArticleItem>(`/knowledge/${id}/clear-flag`, { method: 'POST' }),
  sendBackArticle: (id: string, reason: string) =>
    apiRequest<KnowledgeArticleItem>(`/knowledge/${id}/send-back`, { method: 'POST', body: { reason } }),
  listSoilQueue: () => apiRequest<SoilSampleItem[]>('/soil-samples/queue'),
  dispatchSoil: (id: string) => apiRequest<SoilSampleItem>(`/soil-samples/${id}/dispatch`, { method: 'POST' }),
  receiveSoil: (id: string) => apiRequest<SoilSampleItem>(`/soil-samples/${id}/receive`, { method: 'POST' }),
  testSoil: (id: string) => apiRequest<SoilSampleItem>(`/soil-samples/${id}/test`, { method: 'POST' }),
  uploadSoilReport: (id: string, uri: string, fileName: string, mimeType: string) =>
    apiUpload<SoilSampleItem>(`/soil-samples/${id}/report`, uri, fileName, mimeType),
  listBookings: () => apiRequest<ProductBookingItem[]>('/product-bookings'),
  listPublishedKnowledge: () => apiRequest<KnowledgeArticleItem[]>('/knowledge/published'),
};

// --- Vendor ---
export const vendorApi = {
  getMyProfile: () => apiRequest<VendorProfileItem | null>('/marketplace/vendor-profile/mine'),
  submitProfile: (body: { businessName: string; description?: string }) =>
    apiRequest<VendorProfileItem>('/marketplace/vendor-profile', { method: 'POST', body }),
  listMyProducts: () => apiRequest<ProductItem[]>('/marketplace/products/mine'),
  getProduct: (id: string) => apiRequest<ProductItem>(`/marketplace/products/${id}`),
  createProduct: (body: {
    name: string;
    description: string;
    price: number;
    unit: string;
    stockQuantity: number;
    categoryId?: string;
    lowStockAt?: number;
    requiresBookingDetails?: boolean;
  }) => apiRequest<ProductItem>('/marketplace/products', { method: 'POST', body }),
  updateProduct: (
    id: string,
    body: {
      name?: string;
      description?: string;
      price?: number;
      unit?: string;
      categoryId?: string;
      isActive?: boolean;
      lowStockAt?: number | null;
      requiresBookingDetails?: boolean;
    },
  ) => apiRequest<ProductItem>(`/marketplace/products/${id}`, { method: 'PATCH', body }),
  adjustStock: (id: string, body: { mode: 'ADD' | 'REDUCE' | 'SET'; quantity: number; reason?: string }) =>
    apiRequest<ProductItem>(`/marketplace/products/${id}/stock`, { method: 'POST', body }),
  listStockMovements: (id: string) =>
    apiRequest<{ stockQuantity: number; movements: StockMovementItem[] }>(`/marketplace/products/${id}/stock-movements`),
  uploadProductImage: (id: string, uri: string, fileName: string, mimeType: string) =>
    apiUpload<ProductItem>(`/marketplace/products/${id}/images`, uri, fileName, mimeType),
};

// --- Support Agent (strictly no agronomic case endpoints) ---
export const supportApi = {
  listDispatchQueue: () => apiRequest<OrderItem[]>('/marketplace/orders/manage'),
  getOrder: (id: string) => apiRequest<OrderItem>(`/marketplace/orders/${id}`),
  setItemDispatchStatus: (orderId: string, itemId: string, status: 'PENDING' | 'SENT') =>
    apiRequest(`/marketplace/orders/${orderId}/items/${itemId}/dispatch-status`, {
      method: 'POST',
      body: { status },
    }),
};

// --- Administrator (lightweight: all approvals + platform overview) ---
export const adminApi = {
  getSummary: () => apiRequest<ReportsSummary>('/reports/summary'),
  // Approvals
  listPendingCredentials: () => apiRequest<ExpertProfileItem[]>('/experts/credentials/pending'),
  verifyCredential: (expertProfileId: string, approve: boolean, reason?: string) =>
    apiRequest(`/experts/credentials/${expertProfileId}/verify`, { method: 'PATCH', body: { approve, reason } }),
  listPendingVendors: () => apiRequest<VendorProfileItem[]>('/marketplace/vendor-profile/pending'),
  verifyVendor: (id: string, approve: boolean, reason?: string) =>
    apiRequest(`/marketplace/vendor-profile/${id}/verify`, { method: 'POST', body: { approve, reason } }),
  listPendingOrderPayments: () => apiRequest<OrderItem[]>('/marketplace/orders/payments/pending'),
  reviewOrderPayment: (id: string, approve: boolean, reason?: string) =>
    apiRequest(`/marketplace/orders/${id}/payment/review`, { method: 'POST', body: { approve, reason } }),
  listPendingSubscriptionPayments: () => apiRequest<PendingSubscriptionPayment[]>('/hariharaa/payments/pending'),
  reviewSubscriptionPayment: (id: string, approve: boolean, reason?: string) =>
    apiRequest(`/hariharaa/payments/${id}/review`, { method: 'POST', body: { approve, reason } }),
  // Orders oversight & actions
  listOrders: () => apiRequest<OrderItem[]>('/marketplace/orders/manage'),
  getOrder: (id: string) => apiRequest<OrderItem>(`/marketplace/orders/${id}`),
  setItemDispatchStatus: (orderId: string, itemId: string, status: 'PENDING' | 'SENT') =>
    apiRequest(`/marketplace/orders/${orderId}/items/${itemId}/dispatch-status`, { method: 'POST', body: { status } }),
  confirmOrder: (id: string) => apiRequest(`/marketplace/orders/${id}/confirm`, { method: 'POST' }),
  shipOrder: (id: string) => apiRequest(`/marketplace/orders/${id}/ship`, { method: 'POST' }),
  deliverOrder: (id: string) => apiRequest(`/marketplace/orders/${id}/deliver`, { method: 'POST' }),
  cancelOrder: (id: string) => apiRequest(`/marketplace/orders/${id}/cancel`, { method: 'POST' }),
  // All products (platform + vendor)
  listAllProducts: () => apiRequest<ProductItem[]>('/marketplace/products/admin'),
  // Audit log
  listAudit: (entityType?: string) =>
    apiRequest<AuditLogItem[]>(entityType ? `/audit?entityType=${encodeURIComponent(entityType)}` : '/audit'),
  listAuditEntityTypes: () => apiRequest<string[]>('/audit/entity-types'),
  getUsageSummary: (days = 14) => apiRequest<UsageSummary>(`/telemetry/summary?days=${days}`),
  // People visibility & quick actions
  listUsers: (role?: string) => apiRequest<StaffUserSummary[]>(role ? `/users?role=${role}` : '/users'),
  createStaff: (body: { mobileNumber: string; temporaryPassword: string; name: string; role: string }) =>
    apiRequest<StaffUserSummary>('/users/staff', { method: 'POST', body }),
  setUserActive: (id: string, isActive: boolean) =>
    apiRequest(`/users/${id}/active`, { method: 'PATCH', body: { isActive } }),
  issueTemporaryPassword: (id: string) =>
    apiRequest<TemporaryPasswordResult>(`/users/${id}/temporary-password`, { method: 'POST' }),
  grantFreeAccess: (userId: string, until: string, note?: string) =>
    apiRequest(`/hariharaa/members/${userId}/free`, { method: 'POST', body: { until, note } }),
  revokeFreeAccess: (userId: string) =>
    apiRequest(`/hariharaa/members/${userId}/free`, { method: 'DELETE' }),
  listMembers: () => apiRequest<MemberItem[]>('/hariharaa/members'),
  listBookings: () => apiRequest<ProductBookingItem[]>('/product-bookings'),
  // Article approvals
  listPendingArticles: () => apiRequest<KnowledgeArticleItem[]>('/knowledge/pending'),
  approveArticle: (id: string) => apiRequest(`/knowledge/${id}/approve`, { method: 'POST' }),
  rejectArticle: (id: string, reason: string) =>
    apiRequest(`/knowledge/${id}/reject`, { method: 'POST', body: { reason } }),
  // Membership plans & Hariharaa UPI settings
  listPlans: () => apiRequest<MembershipPlanItem[]>('/hariharaa/plans/manage'),
  createPlan: (body: {
    name: string;
    nameTe?: string;
    description?: string;
    priceInr: number;
    periodDays: number;
    sortOrder?: number;
    isActive?: boolean;
  }) => apiRequest<MembershipPlanItem>('/hariharaa/plans', { method: 'POST', body }),
  updatePlan: (
    id: string,
    body: {
      name?: string;
      nameTe?: string;
      description?: string;
      priceInr?: number;
      periodDays?: number;
      sortOrder?: number;
      isActive?: boolean;
    },
  ) => apiRequest<MembershipPlanItem>(`/hariharaa/plans/${id}`, { method: 'PATCH', body }),
  setMembershipRequired: (required: boolean) =>
    apiRequest('/hariharaa/membership-required', { method: 'PATCH', body: { required } }),
  getSettings: () => apiRequest<HariharaaSettingsItem>('/hariharaa/settings'),
  updateSettings: (body: {
    primaryUpiId: string;
    secondaryUpiId?: string;
    payeeName?: string;
    vendorProfileId?: string;
    upiAid?: string;
    contactPhone?: string;
    renewalWindowDays?: number;
  }) => apiRequest<HariharaaSettingsItem>('/hariharaa/settings', { method: 'PATCH', body }),
};
