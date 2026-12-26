import { apiRequest, apiUpload } from './client';

export interface Article {
  id: string;
  sourceCaseId: string;
  title: string;
  crop: { id: string; name: string } | null;
  cropName: string | null;
  category: { id: string; name: string } | null;
  symptoms: string | null;
  problemDescription: string;
  expertSolution: string;
  evidenceMediaUrls: string[];
  tags: { id: string; name: string }[];
  author?: { id: string; name: string };
  publishedAt: string | null;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  crop: { id: string; name: string } | null;
  tags: { id: string; name: string }[];
  _count?: { lessons: number };
  updatedAt: string;
}

export interface Lesson {
  id: string;
  title: string;
  contentType: 'VIDEO' | 'AUDIO' | 'PDF' | 'ASSIGNMENT';
  contentUrl: string | null;
  assignmentText: string | null;
  order: number;
}

export interface CourseProgress {
  totalLessons: number;
  completedLessonIds: string[];
  certificateIssued: boolean;
}

export interface SoilSample {
  id: string;
  sampleCode: string;
  farmLandId: string;
  farmLand: { id: string; label: string };
  case: { id: string; caseNumber: string | null } | null;
  status: 'CREATED' | 'DISPATCHED' | 'RECEIVED' | 'TESTED' | 'REPORT_AVAILABLE';
  reportUrl: string | null;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  stockQuantity: number;
  imageUrls: string[];
  categoryId: string | null;
  category: { id: string; name: string } | null;
  vendor: { id: string; businessName: string } | null;
  requiresBookingDetails?: boolean;
  updatedAt: string;
}

export interface Cart {
  items: { id: string; productId: string; quantity: number; product: Product }[];
  total: number;
}

export interface Address {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface AddressInput {
  label?: string;
  recipientName: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  totalAmount: number;
  deliveryAddress: string;
  shippingAddress: Address | null;
  paymentMethod: 'COD' | 'UPI' | string;
  paymentStatus: 'PENDING' | 'CLAIMED' | 'PAID' | 'REJECTED';
  paymentUtr: string | null;
  paymentRejectionReason: string | null;
  items: { id: string; productId: string; productName: string; unit: string; unitPrice: number; quantity: number; lineTotal: number }[];
  createdAt: string;
  bookings?: { id: string; productId: string }[];
}

export interface BookingInput {
  productId: string;
  mode: 'EXISTING_CROP' | 'PLANNING';
  cropName?: string;
  cropAge?: string;
  variety?: string;
  extent?: string;
  note?: string;
}

export const memberApi = {
  publishedArticles: () => apiRequest<Article[]>('/knowledge/published'),
  adviceForMe: () => apiRequest<{ hasParcels: boolean; items: (Article & { why: 'YOUR_CASE' | 'YOUR_CROP' | 'LATEST' })[] }>('/knowledge/for-me'),
  article: (id: string) => apiRequest<Article>(`/knowledge/${id}`),
  bookmarks: () => apiRequest<Article[]>('/knowledge/bookmarks'),
  recentlyViewed: () => apiRequest<Article[]>('/knowledge/recently-viewed'),
  bookmark: (id: string) => apiRequest<{ bookmarked: boolean }>(`/knowledge/${id}/bookmark`, { method: 'POST' }),
  feedback: (id: string) => apiRequest<{ averageRating: number | null; totalCount: number; helpfulCount: number; myFeedback: { helpful: boolean; rating: number; comment: string | null } | null }>(`/knowledge/${id}/feedback`),
  submitFeedback: (id: string, helpful: boolean, rating: number, comment?: string) =>
    apiRequest(`/knowledge/${id}/feedback`, { method: 'POST', body: { helpful, rating, comment } }),
  recommendedProducts: (id: string) => apiRequest<Product[]>(`/marketplace/recommendations/article/${id}`),
  courses: () => apiRequest<Course[]>('/courses/published'),
  certificates: () => apiRequest<{ id: string; course: { id: string; title: string }; issuedAt: string }[]>('/courses/certificates'),
  course: (id: string) => apiRequest<Course>(`/courses/${id}`),
  lessons: (id: string) => apiRequest<Lesson[]>(`/courses/${id}/lessons`),
  progress: (id: string) => apiRequest<CourseProgress>(`/courses/${id}/progress`),
  completeLesson: (id: string) => apiRequest<CourseProgress>(`/courses/lessons/${id}/complete`, { method: 'POST' }),
  soilSamples: () => apiRequest<SoilSample[]>('/soil-samples/mine'),
  soilSample: (id: string) => apiRequest<SoilSample>(`/soil-samples/${id}`),
  createSoilSample: (farmLandId: string, caseId?: string) =>
    apiRequest<SoilSample>('/soil-samples', { method: 'POST', body: { farmLandId, caseId, collectionVideoWatched: true } }),
  products: () => apiRequest<Product[]>('/marketplace/catalog/products'),
  productCategories: () => apiRequest<{ id: string; name: string; nameTe: string | null; parentId: string | null; level: number; isActive: boolean }[]>('/marketplace/catalog/categories'),
  product: (id: string) => apiRequest<Product>(`/marketplace/catalog/products/${id}`),
  reviews: (id: string) => apiRequest<{ averageRating: number | null; totalCount: number; reviews: { id: string; rating: number; comment: string | null; user: { name: string } }[] }>(`/marketplace/catalog/products/${id}/reviews`),
  submitReview: (id: string, rating: number, comment?: string) =>
    apiRequest(`/marketplace/products/${id}/reviews`, { method: 'POST', body: { rating, comment } }),
  wishlist: () => apiRequest<Product[]>('/marketplace/wishlist'),
  toggleWishlist: (id: string) => apiRequest<{ wishlisted: boolean }>(`/marketplace/products/${id}/wishlist`, { method: 'POST' }),
  cart: () => apiRequest<Cart>('/marketplace/cart'),
  setCartItem: (productId: string, quantity: number) =>
    apiRequest<Cart>('/marketplace/cart', { method: 'POST', body: { productId, quantity } }),
  removeCartItem: (productId: string) =>
    apiRequest<Cart>(`/marketplace/cart/${productId}/remove`, { method: 'POST' }),
  addresses: () => apiRequest<Address[]>('/addresses'),
  createAddress: (body: AddressInput) => apiRequest<Address>('/addresses', { method: 'POST', body }),
  updateAddress: (id: string, body: Partial<AddressInput>) => apiRequest<Address>(`/addresses/${id}`, { method: 'PATCH', body }),
  defaultAddress: (id: string) => apiRequest<Address>(`/addresses/${id}/default`, { method: 'POST' }),
  deleteAddress: (id: string) => apiRequest<{ deleted: boolean }>(`/addresses/${id}`, { method: 'DELETE' }),
  checkout: (addressId: string, bookings?: BookingInput[]) =>
    apiRequest<Order>('/marketplace/orders/checkout', { method: 'POST', body: { addressId, paymentMethod: 'UPI', ...(bookings?.length ? { bookings } : {}) } }),
  uploadBookingPhoto: (id: string, uri: string, name: string, mimeType: string) =>
    apiUpload(`/product-bookings/${id}/photos`, uri, name, mimeType),
  orders: () => apiRequest<Order[]>('/marketplace/orders/mine'),
  order: (id: string) => apiRequest<Order>(`/marketplace/orders/${id}`),
  startOrderPayment: (id: string) => apiRequest<{ orderId: string; orderNumber: string; amountInr: number; payeeName: string; upiLink: string }>(`/marketplace/orders/${id}/payment/start`, { method: 'POST' }),
  claimOrderPayment: (id: string, utr: string) =>
    apiRequest<Order>(`/marketplace/orders/${id}/payment/claim`, { method: 'POST', body: { utr } }),
  cancelOrder: (id: string) =>
    apiRequest<Order>(`/marketplace/orders/${id}/cancel`, { method: 'POST' }),
};
