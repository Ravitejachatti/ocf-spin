import { apiRequest, apiUpload } from './client';

export interface AccountUser {
  id: string;
  userCode: string | null;
  mobileNumber: string;
  role: string;
  name: string;
  isActive: boolean;
  whatsappOptIn?: boolean;
  whatsappAvailable?: boolean;
  postalAddress?: string | null;
}

export interface MembershipStatus {
  userCode: string | null;
  hasAccess: boolean;
  accessKind: 'PAID' | 'FREE' | 'NONE' | 'OPEN';
  membershipRequired: boolean;
  daysLeft: number | null;
  renewalWindowDays: number;
  renewalOpensOn: string | null;
  plans: MembershipPlan[];
  freeNote: string | null;
  activeUntil: string | null;
  state: 'NOT_PAID' | 'AWAITING_VERIFICATION' | 'ACTIVE' | 'FREE' | 'OPEN' | 'REJECTED' | 'EXPIRED';
  latestPayment: {
    id: string;
    status: 'CREATED' | 'CLAIMED' | 'VERIFIED' | 'REJECTED';
    amountInr: number;
    planName: string | null;
    periodDays: number;
    utr: string | null;
    rejectionReason: string | null;
    createdAt: string;
    claimedAt: string | null;
  } | null;
}

export interface MembershipPlan {
  id: string;
  name: string;
  nameTe: string | null;
  description: string | null;
  priceInr: number;
  periodDays: number;
}

export interface StartedPayment {
  paymentId: string;
  amountInr: number;
  planName: string | null;
  periodDays: number;
  userCode: string | null;
  payeeName: string;
  upiLink: string;
}

export interface CropDetail {
  variety?: string;
  status?: 'PLANTED' | 'PLANNED';
  date?: string;
}

export interface CropDetailInput extends CropDetail {
  crop: string;
}

export type LandType = 'MAGANI' | 'MERAKA';

export interface FarmLand {
  id: string;
  label: string;
  address: string;
  landSizeAcres: number;
  primaryCrops: string[];
  cropAddedAt?: Record<string, string> | null;
  cropDetails?: Record<string, CropDetail> | null;
  latitude: number | null;
  longitude: number | null;
  landType?: LandType | null;
  state?: string | null;
  district?: string | null;
  mandal?: string | null;
  village?: string | null;
  surveyNumber?: string | null;
  surveyNumberUnknown?: boolean;
  createdAt: string;
}

export interface CaseCategory {
  id: string;
  name: string;
}

export interface Crop {
  id: string;
  name: string;
}

export type CaseStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'EXPERT_WORKING'
  | 'WAITING_FARMER'
  | 'ANSWERED'
  | 'FARMER_CONFIRMED'
  | 'REOPENED'
  | 'CLOSED';

export interface CaseItem {
  id: string;
  caseNumber: string | null;
  farmLandId: string;
  farmLand: { id: string; label: string };
  categoryId: string;
  category: { id: string; name: string };
  cropId: string | null;
  crop: { id: string; name: string } | null;
  cropName: string | null;
  relatedCaseId: string | null;
  relatedCase?: { id: string; caseNumber: string | null } | null;
  problemDescription: string;
  evidenceNotes: string | null;
  evidenceMediaUrls: string[];
  status: CaseStatus;
  closureReason: 'RESOLVED' | 'ABANDONED' | null;
  priorityRequested: boolean;
  isPriority: boolean;
  followUpQuestion: string | null;
  followUpResponse: string | null;
  resolutionNotes: string | null;
  submittedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
  knowledgeArticle: {
    id: string;
    title: string;
    status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'REJECTED';
  } | null;
}

export interface CaseEvent {
  id: string;
  kind: 'SUBMITTED' | 'ASSIGNED' | 'FOLLOW_UP_ASKED' | 'FOLLOW_UP_ANSWERED' | 'ANSWERED' | 'DISPUTED' | 'CONFIRMED' | 'PRACTICE_DONE' | 'EXPERT_VOICE';
  text: string | null;
  mediaUrl?: string | null;
  createdAt: string;
  actorName: string | null;
  actorRole: string | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  linkPath: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface FarmInput {
  label: string;
  address: string;
  landSizeAcres: number;
  primaryCrops: string[];
  cropDetails?: CropDetailInput[];
  latitude?: number;
  longitude?: number;
  landType?: LandType;
  state?: string;
  district?: string;
  mandal?: string;
  village?: string;
  surveyNumber?: string;
  surveyNumberUnknown?: boolean;
}

export interface CaseInput {
  farmLandId: string;
  categoryId: string;
  cropId?: string;
  cropName?: string;
  relatedCaseId?: string;
  problemDescription: string;
  evidenceNotes?: string;
  requestPriority?: boolean;
}

export const domainApi = {
  me: () => apiRequest<AccountUser>('/users/me'),
  updatePreferences: (whatsappOptIn: boolean) =>
    apiRequest<AccountUser>('/users/me/preferences', { method: 'PATCH', body: { whatsappOptIn } }),
  updatePostalAddress: (postalAddress: string) =>
    apiRequest<AccountUser>('/users/me/address', { method: 'PATCH', body: { postalAddress } }),
  membership: () => apiRequest<MembershipStatus | null>('/hariharaa/subscription/me'),
  startMembershipPayment: (planId?: string) =>
    apiRequest<StartedPayment>('/hariharaa/payments/start', {
      method: 'POST',
      body: planId ? { planId } : {},
    }),
  claimMembershipPayment: (paymentId: string, utr: string, note?: string) =>
    apiRequest<any>(`/hariharaa/payments/${paymentId}/claim`, {
      method: 'POST',
      body: { utr, ...(note ? { note } : {}) },
    }),
  farms: () => apiRequest<FarmLand[]>('/farms'),
  createFarm: (body: FarmInput) =>
    apiRequest<FarmLand>('/farms', { method: 'POST', body }),
  updateFarm: (id: string, body: Partial<FarmInput>) =>
    apiRequest<FarmLand>(`/farms/${id}`, { method: 'PATCH', body }),
  deleteFarm: (id: string) =>
    apiRequest<{ archived: boolean; message: string }>(`/farms/${id}`, { method: 'DELETE' }),
  caseCategories: () => apiRequest<CaseCategory[]>('/configuration/case-categories'),
  crops: () => apiRequest<Crop[]>('/configuration/crops'),
  cases: () => apiRequest<CaseItem[]>('/cases/mine'),
  case: (id: string) => apiRequest<CaseItem>(`/cases/${id}`),
  history: (id: string) => apiRequest<CaseEvent[]>(`/cases/${id}/history`),
  createCase: (body: CaseInput) =>
    apiRequest<CaseItem>('/cases', { method: 'POST', body }),
  updateCase: (id: string, body: Partial<Pick<CaseInput, 'farmLandId' | 'categoryId' | 'problemDescription' | 'evidenceNotes'>>) =>
    apiRequest<CaseItem>(`/cases/${id}`, { method: 'PATCH', body }),
  submitCase: (id: string) =>
    apiRequest<CaseItem>(`/cases/${id}/submit`, { method: 'POST' }),
  uploadEvidence: (id: string, uri: string, name: string, mimeType: string) =>
    apiUpload<CaseItem>(`/cases/${id}/evidence`, uri, name, mimeType),
  removeEvidence: (id: string, url: string) =>
    apiRequest<CaseItem>(`/cases/${id}/evidence/remove`, { method: 'POST', body: { url } }),
  respondFollowUp: (id: string, answer: string) =>
    apiRequest<CaseItem>(`/cases/${id}/respond-followup`, { method: 'POST', body: { answer } }),
  practiceDone: (id: string, note: string, photos: number) =>
    apiRequest<CaseItem>(`/cases/${id}/practice-done`, { method: 'POST', body: { note, photos } }),
  confirm: (id: string) =>
    apiRequest<CaseItem>(`/cases/${id}/confirm`, { method: 'POST' }),
  dispute: (id: string) =>
    apiRequest<CaseItem>(`/cases/${id}/dispute`, { method: 'POST' }),
  notifications: () => apiRequest<NotificationItem[]>('/notifications'),
  unreadCount: () => apiRequest<{ count: number }>('/notifications/unread-count'),
  readNotification: (id: string) =>
    apiRequest<void>(`/notifications/${id}/read`, { method: 'POST' }),
  readAllNotifications: () =>
    apiRequest<void>('/notifications/read-all', { method: 'POST' }),
};
