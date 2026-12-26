export interface StaffUserSummary {
  id: string;
  userCode?: string;
  name: string;
  mobileNumber: string;
  role: string;
  isActive: boolean;
  createdAt?: string;
}

export interface ExpertProfileItem {
  id: string;
  userId: string;
  qualification: string | null;
  licenseNumber: string | null;
  credentialStatus: string;
  submittedAt?: string | null;
  verifiedAt?: string | null;
  user?: { id: string; name: string; mobileNumber: string; userCode?: string };
}

export interface CaseSummary {
  id: string;
  caseNumber?: string | null;
  status: string;
  problemDescription: string;
  evidenceNotes?: string | null;
  evidenceMediaUrls?: string[];
  priorityRequested?: boolean;
  isPriority?: boolean;
  followUpQuestion?: string | null;
  followUpResponse?: string | null;
  resolutionNotes?: string | null;
  submittedAt?: string | null;
  createdAt: string;
  cropName?: string | null;
  category?: { id: string; name: string } | null;
  crop?: { id: string; name: string; nameTe?: string | null } | null;
  farmer?: { id: string; name: string; mobileNumber?: string; userCode?: string } | null;
  farmerContact?: { id?: string; name?: string; mobileNumber?: string; userCode?: string } | null;
  farmLand?: { id: string; label: string; address?: string; landSizeAcres?: number } | null;
  assignedExpert?: { id: string; name: string } | null;
}

export interface CaseHistoryEvent {
  id: string;
  kind: string;
  text?: string | null;
  mediaUrl?: string | null;
  createdAt: string;
}

export interface KnowledgeArticleItem {
  id: string;
  title: string;
  status: string;
  problemDescription: string;
  symptoms?: string | null;
  expertSolution: string;
  rejectionReason?: string | null;
  flaggedForReview?: boolean;
  flagReason?: string | null;
  cropName?: string | null;
  crop?: { id: string; name: string; nameTe?: string | null } | null;
  category?: { id: string; name: string } | null;
  author?: { id: string; name: string } | null;
  createdAt: string;
  publishedAt?: string | null;
}

export interface SoilSampleItem {
  id: string;
  sampleCode: string;
  status: string;
  reportUrl?: string | null;
  createdAt: string;
  farmer?: { id: string; name: string; mobileNumber?: string; userCode?: string } | null;
  farmerContact?: { id?: string; name?: string; mobileNumber?: string; userCode?: string } | null;
  farmLand?: { id: string; label: string; address?: string } | null;
}

export interface ProductBookingItem {
  id: string;
  status?: string;
  cropName?: string | null;
  notes?: string | null;
  preferredDate?: string | null;
  createdAt: string;
  user?: { id: string; name: string; mobileNumber?: string; userCode?: string } | null;
  product?: { id: string; name: string } | null;
}

export interface VendorProfileItem {
  id: string;
  userId?: string;
  businessName: string;
  description?: string | null;
  isApproved: boolean;
  createdAt?: string;
  user?: { id: string; name: string; mobileNumber: string; userCode?: string } | null;
}

export interface ProductItem {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  stockQuantity: number;
  lowStockAt?: number | null;
  isActive: boolean;
  requiresBookingDetails?: boolean;
  categoryId?: string | null;
  imageUrls?: string[];
  updatedAt?: string;
  vendor?: { id: string; businessName: string; isApproved: boolean } | null;
}

export interface OrderLineItem {
  id: string;
  productId: string;
  productName?: string | null;
  unit?: string | null;
  quantity: number;
  unitPrice: number;
  dispatchStatus?: 'PENDING' | 'SENT';
  product?: { id: string; name: string; unit?: string };
}

export interface ShippingAddressSnapshot {
  recipientName?: string | null;
  phone?: string | null;
  alternatePhone?: string | null;
  email?: string | null;
  line1?: string | null;
  line2?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}

export interface OrderItem {
  id: string;
  orderNumber?: string | null;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paymentUtr?: string | null;
  totalAmount: number;
  shippingAddress?: string | ShippingAddressSnapshot | null;
  deliveryAddress?: string | null;
  createdAt: string;
  farmer?: { id: string; name: string; mobileNumber?: string; userCode?: string } | null;
  farmerContact?: { id?: string; name?: string; mobileNumber?: string; userCode?: string } | null;
  user?: { id: string; name: string; mobileNumber?: string; userCode?: string } | null;
  items: OrderLineItem[];
}

export interface PendingSubscriptionPayment {
  id: string;
  amountInr?: number;
  amount?: number;
  utr?: string | null;
  status?: string;
  planName?: string | null;
  periodDays?: number;
  createdAt: string;
  plan?: { id: string; name: string; price?: number; durationDays?: number } | null;
  user?: { id: string; name: string; mobileNumber?: string; userCode?: string } | null;
}

export interface MemberItem {
  id: string;
  userCode?: string;
  name: string;
  mobileNumber: string;
  isActive: boolean;
  label?: string | null;
  paidUntil?: string | null;
  freeUntil?: string | null;
  freeNote?: string | null;
  membershipStatus?: string | null;
  membershipTier?: string | null;
  membershipExpiry?: string | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  linkPath?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface CaseCategoryItem {
  id: string;
  name: string;
  isActive?: boolean;
}

export interface CropItem {
  id: string;
  name: string;
  nameTe?: string | null;
  categories?: string[];
  isActive: boolean;
}

export interface CropCategoryItem {
  id: string;
  key: string;
  parentKey?: string | null;
  nameEn: string;
  nameTe: string;
  sortOrder?: number;
  isActive: boolean;
}

export interface TagItem {
  id: string;
  name: string;
  isActive?: boolean;
}

export interface RegionItem {
  id: string;
  name: string;
  state: string;
  isActive?: boolean;
}

export interface ProductCategoryItem {
  id: string;
  name: string;
  nameTe?: string | null;
  parentId?: string | null;
  isActive?: boolean;
}

export interface MembershipPlanItem {
  id: string;
  name: string;
  nameTe?: string | null;
  description?: string | null;
  priceInr: number;
  periodDays: number;
  sortOrder?: number;
  isActive: boolean;
}

export interface HariharaaSettingsItem {
  id?: string;
  primaryUpiId?: string | null;
  secondaryUpiId?: string | null;
  payeeName?: string | null;
  vendorProfileId?: string | null;
  upiAid?: string | null;
  contactPhone?: string | null;
  renewalWindowDays?: number | null;
  subscriptionPriceInr?: number | null;
  membershipRequired?: boolean;
}

export interface StockMovementItem {
  id: string;
  type: string;
  quantityChange: number;
  balanceAfter: number;
  reason?: string | null;
  actorName?: string | null;
  createdAt: string;
}

export interface TemporaryPasswordResult {
  userId: string;
  name: string;
  userCode?: string;
  temporaryPassword: string;
  message?: { en?: string; te?: string };
}

export interface SeasonalTipItem {
  id: string;
  titleEn: string;
  titleTe: string;
  bodyEn: string;
  bodyTe: string;
  startMonth: number;
  endMonth: number;
  cropId?: string | null;
  crop?: { id: string; name: string } | null;
  isActive: boolean;
}

export interface CourseItem {
  id: string;
  title: string;
  description: string;
  status: 'DRAFT' | 'PUBLISHED';
  cropId?: string | null;
  crop?: { id: string; name: string } | null;
  createdAt?: string;
}

export interface LessonItem {
  id: string;
  courseId: string;
  order: number;
  title: string;
  contentType: 'VIDEO' | 'AUDIO' | 'PDF' | 'ASSIGNMENT';
  contentUrl?: string | null;
  assignmentText?: string | null;
}

export interface MediaLibraryItem {
  url: string;
  kind: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'PDF' | 'OTHER';
  source: 'CASE_EVIDENCE' | 'ARTICLE_EVIDENCE' | 'LESSON' | 'SOIL_REPORT' | 'PRODUCT_IMAGE';
  ownerId: string;
  ownerLabel: string;
  createdAt: string;
}

export interface UsageRow {
  name: string;
  count: number;
  lastAt?: string | null;
}

export interface UsageSummary {
  totals: Record<string, number>;
  pages: UsageRow[];
  pageViewsByRole: { role: string; count: number }[];
  answered: UsageRow[];
  unanswered: UsageRow[];
  errors: UsageRow[];
  tours: UsageRow[];
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actor?: { id: string; name: string; role?: string } | null;
  createdAt: string;
  metadata?: unknown;
}

export interface ReportsSummary {
  totalCases?: number;
  openCases?: number;
  resolvedCases?: number;
  abandonedCases?: number;
  avgResolutionDays?: number | null;
  casesByStatus?: { status: string; count: number }[];
  casesByCategory?: { category: string; count: number }[];
  casesByCrop?: { crop: string; count: number }[];
  articlesByStatus?: { status: string; count: number }[];
  usersByRole?: { role: string; count: number }[];
  expertWorkload?: { expertId: string; name: string; assignedCount: number; resolvedCount: number }[];
  [key: string]: unknown;
}
