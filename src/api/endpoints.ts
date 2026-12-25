import { downloadFromApi, http } from './http';
import type {
  AdminCustomerResponse,
  AnalyticsOverviewResponse,
  AddressRequest,
  AddressResponse,
  AuditLogResponse,
  AuthResponse,
  BannerRequest,
  BannerResponse,
  BrandRequest,
  BrandResponse,
  CartResponse,
  CategoryRequest,
  CategoryResponse,
  ChangePasswordRequest,
  CheckoutSummaryRequest,
  CheckoutSummaryResponse,
  CouponRequest,
  CouponResponse,
  CreateReturnRequest,
  CustomerDetailResponse,
  DashboardStatsResponse,
  DeliveryPartnerResponse,
  InventoryRowResponse,
  InventoryTransactionResponse,
  LoginRequest,
  MessageResponse,
  NotificationPreferencesRequest,
  NotificationResponse,
  OrderDetailResponse,
  OrderStatusUpdateRequest,
  OrderSummaryResponse,
  OrderTrackingResponse,
  PageResponse,
  PaymentInitResponse,
  PaymentResultResponse,
  PlaceOrderRequest,
  PlaceOrderResponse,
  ProductDetailResponse,
  ProductFacetsResponse,
  ProductQuery,
  ProductRequest,
  ProductStatus,
  ProductSummaryResponse,
  RefundResponse,
  RegisterRequest,
  ReturnResponse,
  ReturnStatus,
  ReviewPageResponse,
  ReviewRequest,
  ReviewResponse,
  Role,
  SalesReportResponse,
  SettingResponse,
  ShipmentAdminResponse,
  ShipmentStatus,
  ShippingMethodOption,
  ShippingMethodRequest,
  ShippingMethodResponse,
  StockAdjustmentRequest,
  StoreSettingsResponse,
  TrackingEventResponse,
  UpdateProfileRequest,
  UpdateRefundStatusRequest,
  UpdateReturnStatusRequest,
  UpdateShipmentStatusRequest,
  UploadResponse,
  UserResponse,
  UserStatus,
  VerifyPaymentRequest,
  VisitRequest,
  WishlistResponse,
  HelpfulResponse,
} from '@/types/api';

const json = { headers: { 'Content-Type': 'application/json' } };

// ---- Storefront analytics ---------------------------------------------------

export const analyticsApi = {
  visit: (body: VisitRequest) =>
    http.post<void>('/api/v1/analytics/visit', body, json).then(() => undefined),
};

// ---- Auth & account ---------------------------------------------------------

export const authApi = {
  register: (body: RegisterRequest) =>
    http.post<AuthResponse>('/api/v1/auth/register', body, json).then((r) => r.data),
  login: (body: LoginRequest) =>
    http.post<AuthResponse>('/api/v1/auth/login', body, json).then((r) => r.data),
  refresh: (refreshToken: string) =>
    http.post<AuthResponse>('/api/v1/auth/refresh', { refreshToken }, json).then((r) => r.data),
  logout: (refreshToken: string | null, logoutAll = false) =>
    http
      .post<MessageResponse>('/api/v1/auth/logout', { refreshToken, logoutAll }, json)
      .then((r) => r.data),
  forgotPassword: (email: string) =>
    http.post<MessageResponse>('/api/v1/auth/forgot-password', { email }, json).then((r) => r.data),
  resetPassword: (token: string, newPassword: string, confirmPassword: string) =>
    http
      .post<MessageResponse>('/api/v1/auth/reset-password', { token, newPassword, confirmPassword }, json)
      .then((r) => r.data),
  verifyEmail: (token: string) =>
    http.post<MessageResponse>('/api/v1/auth/verify-email', { token }, json).then((r) => r.data),
  resendVerification: () =>
    http.post<MessageResponse>('/api/v1/auth/resend-verification', {}, json).then((r) => r.data),
};

export const userApi = {
  me: () => http.get<UserResponse>('/api/v1/users/me').then((r) => r.data),
  updateProfile: (body: UpdateProfileRequest) =>
    http.put<UserResponse>('/api/v1/users/me', body, json).then((r) => r.data),
  changePassword: (body: ChangePasswordRequest) =>
    http.put<MessageResponse>('/api/v1/users/me/password', body, json).then((r) => r.data),
  updateNotificationPreferences: (body: NotificationPreferencesRequest) =>
    http
      .put<UserResponse>('/api/v1/users/me/notification-preferences', body, json)
      .then((r) => r.data),
  updateAvatar: (imageUrl: string) =>
    http.put<UserResponse>('/api/v1/users/me/avatar', { imageUrl }, json).then((r) => r.data),
};

// ---- Storefront catalog / content -------------------------------------------

export const catalogApi = {
  categories: () => http.get<CategoryResponse[]>('/api/v1/categories').then((r) => r.data),
  brands: () => http.get<BrandResponse[]>('/api/v1/brands').then((r) => r.data),
  banners: (position?: string) =>
    http
      .get<BannerResponse[]>('/api/v1/banners', { params: position ? { position } : {} })
      .then((r) => r.data),
  storeSettings: () =>
    http.get<StoreSettingsResponse>('/api/v1/settings/store').then((r) => r.data),
  shippingMethods: (taxableAmount?: number) =>
    http
      .get<ShippingMethodOption[]>('/api/v1/shipping-methods', {
        params: taxableAmount != null ? { taxableAmount } : {},
      })
      .then((r) => r.data),
  products: (query: ProductQuery) =>
    http
      .get<PageResponse<ProductSummaryResponse>>('/api/v1/products', {
        params: {
          ...query,
          brandIds: query.brandIds && query.brandIds.length > 0 ? query.brandIds : undefined,
        },
      })
      .then((r) => r.data),
  facets: (category?: string) =>
    http
      .get<ProductFacetsResponse>('/api/v1/products/facets', {
        params: category ? { category } : {},
      })
      .then((r) => r.data),
  featured: (limit = 8) =>
    http
      .get<ProductSummaryResponse[]>('/api/v1/products/featured', { params: { limit } })
      .then((r) => r.data),
  newArrivals: (limit = 8) =>
    http
      .get<ProductSummaryResponse[]>('/api/v1/products/new-arrivals', { params: { limit } })
      .then((r) => r.data),
  bestSellers: (limit = 8) =>
    http
      .get<ProductSummaryResponse[]>('/api/v1/products/best-sellers', { params: { limit } })
      .then((r) => r.data),
  discounted: (limit = 8) =>
    http
      .get<ProductSummaryResponse[]>('/api/v1/products/discounted', { params: { limit } })
      .then((r) => r.data),
  product: (slug: string) =>
    http.get<ProductDetailResponse>(`/api/v1/products/${encodeURIComponent(slug)}`).then((r) => r.data),
  related: (productId: number, limit = 8) =>
    http
      .get<ProductSummaryResponse[]>(`/api/v1/products/id/${productId}/related`, { params: { limit } })
      .then((r) => r.data),
  reviews: (
    productId: number,
    params: { rating?: number; sort?: string; page?: number; size?: number } = {},
  ) =>
    http
      .get<ReviewPageResponse>(`/api/v1/products/${productId}/reviews`, { params })
      .then((r) => r.data),
  createReview: (productId: number, body: ReviewRequest) =>
    http.post<ReviewResponse>(`/api/v1/products/${productId}/reviews`, body, json).then((r) => r.data),
  updateReview: (reviewId: number, body: ReviewRequest) =>
    http.put<ReviewResponse>(`/api/v1/reviews/${reviewId}`, body, json).then((r) => r.data),
  deleteReview: (reviewId: number) => http.delete(`/api/v1/reviews/${reviewId}`).then(() => undefined),
  toggleHelpful: (reviewId: number) =>
    http.post<HelpfulResponse>(`/api/v1/reviews/${reviewId}/helpful`, {}, json).then((r) => r.data),
};

// ---- Cart, wishlist & addresses ---------------------------------------------

export const cartApi = {
  get: () => http.get<CartResponse>('/api/v1/cart').then((r) => r.data),
  add: (body: { productId: number; quantity: number; size?: string | null; color?: string | null }) =>
    http.post<CartResponse>('/api/v1/cart/items', body, json).then((r) => r.data),
  update: (itemId: number, quantity: number) =>
    http.put<CartResponse>(`/api/v1/cart/items/${itemId}`, { quantity }, json).then((r) => r.data),
  remove: (itemId: number) =>
    http.delete<CartResponse>(`/api/v1/cart/items/${itemId}`).then((r) => r.data),
  clear: () => http.delete<CartResponse>('/api/v1/cart').then((r) => r.data),
  merge: (guestToken: string) =>
    http.post<CartResponse>('/api/v1/cart/merge', { guestToken }, json).then((r) => r.data),
};

export const wishlistApi = {
  get: () => http.get<WishlistResponse>('/api/v1/wishlist').then((r) => r.data),
  add: (productId: number) =>
    http.post<WishlistResponse>(`/api/v1/wishlist/${productId}`, {}, json).then((r) => r.data),
  remove: (productId: number) =>
    http.delete<WishlistResponse>(`/api/v1/wishlist/${productId}`).then((r) => r.data),
};

export const addressApi = {
  list: () => http.get<AddressResponse[]>('/api/v1/addresses').then((r) => r.data),
  create: (body: AddressRequest) =>
    http.post<AddressResponse>('/api/v1/addresses', body, json).then((r) => r.data),
  update: (id: number, body: AddressRequest) =>
    http.put<AddressResponse>(`/api/v1/addresses/${id}`, body, json).then((r) => r.data),
  remove: (id: number) => http.delete(`/api/v1/addresses/${id}`).then(() => undefined),
  setDefault: (id: number) =>
    http.put<AddressResponse>(`/api/v1/addresses/${id}/default`, {}, json).then((r) => r.data),
};

// ---- Checkout & payments ----------------------------------------------------

export const checkoutApi = {
  summary: (body: CheckoutSummaryRequest) =>
    http.post<CheckoutSummaryResponse>('/api/v1/checkout/summary', body, json).then((r) => r.data),
  placeOrder: (body: PlaceOrderRequest) =>
    http.post<PlaceOrderResponse>('/api/v1/checkout/place-order', body, json).then((r) => r.data),
};

export const paymentApi = {
  create: (orderId: number) =>
    http.post<PaymentInitResponse>('/api/v1/payments/create', { orderId }, json).then((r) => r.data),
  verify: (body: VerifyPaymentRequest) =>
    http.post<PaymentResultResponse>('/api/v1/payments/verify', body, json).then((r) => r.data),
  failed: (body: { razorpayOrderId: string; razorpayPaymentId?: string; reason: string }) =>
    http.post<PaymentResultResponse>('/api/v1/payments/failed', body, json).then((r) => r.data),
};

// ---- Orders, returns & notifications ----------------------------------------

export const orderApi = {
  list: (params: { status?: string; page?: number; size?: number } = {}) =>
    http.get<PageResponse<OrderSummaryResponse>>('/api/v1/orders', { params }).then((r) => r.data),
  detail: (id: number) => http.get<OrderDetailResponse>(`/api/v1/orders/${id}`).then((r) => r.data),
  tracking: (id: number) =>
    http.get<OrderTrackingResponse>(`/api/v1/orders/${id}/tracking`).then((r) => r.data),
  cancel: (id: number, reason: string) =>
    http.post<OrderDetailResponse>(`/api/v1/orders/${id}/cancel`, { reason }, json).then((r) => r.data),
  requestReturn: (id: number, body: CreateReturnRequest) =>
    http.post<ReturnResponse>(`/api/v1/orders/${id}/return`, body, json).then((r) => r.data),
  invoice: (id: number, orderNumber?: string) =>
    downloadFromApi(
      `/api/v1/orders/${id}/invoice`,
      `invoice-${orderNumber ?? id}.pdf`,
      'application/pdf',
    ),
};

export const returnApi = {
  list: (params: { page?: number; size?: number } = {}) =>
    http.get<PageResponse<ReturnResponse>>('/api/v1/returns', { params }).then((r) => r.data),
  detail: (id: number) => http.get<ReturnResponse>(`/api/v1/returns/${id}`).then((r) => r.data),
  cancel: (id: number) =>
    http.post<ReturnResponse>(`/api/v1/returns/${id}/cancel`, {}, json).then((r) => r.data),
};

export const notificationApi = {
  list: (params: { page?: number; size?: number; unreadOnly?: boolean } = {}) =>
    http
      .get<PageResponse<NotificationResponse>>('/api/v1/notifications', { params })
      .then((r) => r.data),
  unreadCount: () =>
    http.get<{ unread: number }>('/api/v1/notifications/unread-count').then((r) => r.data),
  markRead: (id: number) =>
    http.put<MessageResponse>(`/api/v1/notifications/${id}/read`, {}, json).then((r) => r.data),
  markAllRead: () =>
    http.put<MessageResponse>('/api/v1/notifications/read-all', {}, json).then((r) => r.data),
  remove: (id: number) => http.delete<MessageResponse>(`/api/v1/notifications/${id}`).then((r) => r.data),
};

export const uploadApi = {
  image: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return http
      .post<UploadResponse>('/api/v1/uploads/images', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};

// ---- Admin ------------------------------------------------------------------

export interface AdminProductQuery {
  q?: string;
  categoryId?: number;
  brandId?: number;
  status?: ProductStatus;
  lowStockOnly?: boolean;
  sort?: string;
  page?: number;
  size?: number;
}

export interface AdminOrderQuery {
  q?: string;
  status?: string;
  paymentStatus?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export const adminApi = {
  dashboard: () => http.get<DashboardStatsResponse>('/api/v1/admin/dashboard').then((r) => r.data),
  analytics: (params: { days?: number } = {}) =>
    http
      .get<AnalyticsOverviewResponse>('/api/v1/admin/analytics', { params })
      .then((r) => r.data),
  salesReport: (params: { from: string; to: string; groupBy: string }) =>
    http
      .get<SalesReportResponse>('/api/v1/admin/reports/sales', { params })
      .then((r) => r.data),
  exportSalesReport: (params: { from: string; to: string; groupBy: string }) =>
    downloadFromApi(
      `/api/v1/admin/reports/sales/export?from=${encodeURIComponent(params.from)}&to=${encodeURIComponent(params.to)}&groupBy=${encodeURIComponent(params.groupBy)}`,
      'sales-report.csv',
      'text/csv',
    ),

  customers: (params: { q?: string; role?: Role; status?: UserStatus; page?: number; size?: number }) =>
    http
      .get<PageResponse<AdminCustomerResponse>>('/api/v1/admin/customers', { params })
      .then((r) => r.data),
  customerDetail: (id: number) =>
    http.get<CustomerDetailResponse>(`/api/v1/admin/customers/${id}`).then((r) => r.data),
  updateCustomerStatus: (id: number, status: UserStatus) =>
    http
      .put<AdminCustomerResponse>(`/api/v1/admin/customers/${id}/status`, { status }, json)
      .then((r) => r.data),
  updateCustomerRoles: (id: number, roles: Role[]) =>
    http
      .put<AdminCustomerResponse>(`/api/v1/admin/customers/${id}/roles`, { roles }, json)
      .then((r) => r.data),

  products: (params: AdminProductQuery) =>
    http
      .get<PageResponse<ProductSummaryResponse>>('/api/v1/admin/products', { params })
      .then((r) => r.data),
  product: (id: number) => http.get<ProductDetailResponse>(`/api/v1/admin/products/${id}`).then((r) => r.data),
  createProduct: (body: ProductRequest) =>
    http.post<ProductDetailResponse>('/api/v1/admin/products', body, json).then((r) => r.data),
  updateProduct: (id: number, body: ProductRequest) =>
    http.put<ProductDetailResponse>(`/api/v1/admin/products/${id}`, body, json).then((r) => r.data),
  deleteProduct: (id: number) => http.delete(`/api/v1/admin/products/${id}`).then(() => undefined),
  addProductImage: (id: number, body: { url: string; altText?: string; primary?: boolean }) =>
    http
      .post<ProductDetailResponse>(`/api/v1/admin/products/${id}/images`, body, json)
      .then((r) => r.data),
  removeProductImage: (id: number, imageId: number) =>
    http
      .delete<ProductDetailResponse>(`/api/v1/admin/products/${id}/images/${imageId}`)
      .then((r) => r.data),

  categories: () => http.get<CategoryResponse[]>('/api/v1/admin/categories').then((r) => r.data),
  createCategory: (body: CategoryRequest) =>
    http.post<CategoryResponse>('/api/v1/admin/categories', body, json).then((r) => r.data),
  updateCategory: (id: number, body: CategoryRequest) =>
    http.put<CategoryResponse>(`/api/v1/admin/categories/${id}`, body, json).then((r) => r.data),
  deleteCategory: (id: number) => http.delete(`/api/v1/admin/categories/${id}`).then(() => undefined),

  brands: () => http.get<BrandResponse[]>('/api/v1/admin/brands').then((r) => r.data),
  createBrand: (body: BrandRequest) =>
    http.post<BrandResponse>('/api/v1/admin/brands', body, json).then((r) => r.data),
  updateBrand: (id: number, body: BrandRequest) =>
    http.put<BrandResponse>(`/api/v1/admin/brands/${id}`, body, json).then((r) => r.data),
  deleteBrand: (id: number) => http.delete(`/api/v1/admin/brands/${id}`).then(() => undefined),

  inventory: (params: { q?: string; lowStockOnly?: boolean; page?: number; size?: number }) =>
    http
      .get<PageResponse<InventoryRowResponse>>('/api/v1/admin/inventory', { params })
      .then((r) => r.data),
  adjustStock: (productId: number, body: StockAdjustmentRequest) =>
    http
      .put<InventoryTransactionResponse>(`/api/v1/admin/inventory/${productId}/adjust`, body, json)
      .then((r) => r.data),
  inventoryTransactions: (productId: number, params: { page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<InventoryTransactionResponse>>(
        `/api/v1/admin/inventory/${productId}/transactions`,
        { params },
      )
      .then((r) => r.data),

  coupons: (params: { q?: string; active?: boolean; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<CouponResponse>>('/api/v1/admin/coupons', { params })
      .then((r) => r.data),
  coupon: (id: number) => http.get<CouponResponse>(`/api/v1/admin/coupons/${id}`).then((r) => r.data),
  createCoupon: (body: CouponRequest) =>
    http.post<CouponResponse>('/api/v1/admin/coupons', body, json).then((r) => r.data),
  updateCoupon: (id: number, body: CouponRequest) =>
    http.put<CouponResponse>(`/api/v1/admin/coupons/${id}`, body, json).then((r) => r.data),
  updateCouponStatus: (id: number, active: boolean) =>
    http
      .put<CouponResponse>(`/api/v1/admin/coupons/${id}/status`, { active }, json)
      .then((r) => r.data),
  deleteCoupon: (id: number) => http.delete(`/api/v1/admin/coupons/${id}`).then(() => undefined),

  banners: () => http.get<BannerResponse[]>('/api/v1/admin/banners').then((r) => r.data),
  createBanner: (body: BannerRequest) =>
    http.post<BannerResponse>('/api/v1/admin/banners', body, json).then((r) => r.data),
  updateBanner: (id: number, body: BannerRequest) =>
    http.put<BannerResponse>(`/api/v1/admin/banners/${id}`, body, json).then((r) => r.data),
  deleteBanner: (id: number) => http.delete(`/api/v1/admin/banners/${id}`).then(() => undefined),

  shippingMethods: () =>
    http.get<ShippingMethodResponse[]>('/api/v1/admin/shipping-methods').then((r) => r.data),
  createShippingMethod: (body: ShippingMethodRequest) =>
    http.post<ShippingMethodResponse>('/api/v1/admin/shipping-methods', body, json).then((r) => r.data),
  updateShippingMethod: (id: number, body: ShippingMethodRequest) =>
    http
      .put<ShippingMethodResponse>(`/api/v1/admin/shipping-methods/${id}`, body, json)
      .then((r) => r.data),
  deleteShippingMethod: (id: number) =>
    http.delete(`/api/v1/admin/shipping-methods/${id}`).then(() => undefined),

  settings: () => http.get<SettingResponse[]>('/api/v1/admin/settings').then((r) => r.data),
  updateSettings: (settings: Record<string, string>) =>
    http.put<SettingResponse[]>('/api/v1/admin/settings', { settings }, json).then((r) => r.data),

  auditLogs: (params: { action?: string; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<AuditLogResponse>>('/api/v1/admin/audit-logs', { params })
      .then((r) => r.data),

  orders: (params: AdminOrderQuery) =>
    http
      .get<PageResponse<OrderSummaryResponse>>('/api/v1/admin/orders', { params })
      .then((r) => r.data),
  order: (id: number) => http.get<OrderDetailResponse>(`/api/v1/admin/orders/${id}`).then((r) => r.data),
  updateOrderStatus: (id: number, body: OrderStatusUpdateRequest) =>
    http.put<OrderDetailResponse>(`/api/v1/admin/orders/${id}/status`, body, json).then((r) => r.data),
  shipOrder: (id: number, body: { carrier: string; trackingNumber: string; deliveryPartnerId?: number | null }) =>
    http.post<OrderDetailResponse>(`/api/v1/admin/orders/${id}/ship`, body, json).then((r) => r.data),
  invoice: (id: number, orderNumber?: string) =>
    downloadFromApi(
      `/api/v1/admin/orders/${id}/invoice`,
      `invoice-${orderNumber ?? id}.pdf`,
      'application/pdf',
    ),

  shipments: (params: { status?: ShipmentStatus; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<ShipmentAdminResponse>>('/api/v1/admin/shipments', { params })
      .then((r) => r.data),
  assignShipment: (id: number, deliveryPartnerId: number) =>
    http
      .put<ShipmentAdminResponse>(
        `/api/v1/admin/shipments/${id}/assign`,
        { deliveryPartnerId },
        json,
      )
      .then((r) => r.data),
  updateShipmentStatus: (orderId: number, body: UpdateShipmentStatusRequest) =>
    http
      .put<ShipmentAdminResponse>(`/api/v1/admin/shipments/order/${orderId}/status`, body, json)
      .then((r) => r.data),
  deliveryPartners: () =>
    http.get<DeliveryPartnerResponse[]>('/api/v1/admin/delivery-partners').then((r) => r.data),

  returns: (params: { status?: ReturnStatus; q?: string; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<ReturnResponse>>('/api/v1/admin/returns', { params })
      .then((r) => r.data),
  returnDetail: (id: number) => http.get<ReturnResponse>(`/api/v1/admin/returns/${id}`).then((r) => r.data),
  updateReturnStatus: (id: number, body: UpdateReturnStatusRequest) =>
    http.put<ReturnResponse>(`/api/v1/admin/returns/${id}/status`, body, json).then((r) => r.data),

  refunds: (params: { status?: string; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<RefundResponse>>('/api/v1/admin/refunds', { params })
      .then((r) => r.data),
  updateRefundStatus: (id: number, body: UpdateRefundStatusRequest) =>
    http.put<RefundResponse>(`/api/v1/admin/refunds/${id}/status`, body, json).then((r) => r.data),

  reviews: (params: { q?: string; status?: string; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<ReviewResponse>>('/api/v1/admin/reviews', { params })
      .then((r) => r.data),
  moderateReview: (id: number, status: 'APPROVED' | 'REJECTED') =>
    http.put<ReviewResponse>(`/api/v1/admin/reviews/${id}/status`, { status }, json).then((r) => r.data),
  deleteReview: (id: number) => http.delete(`/api/v1/admin/reviews/${id}`).then(() => undefined),
};

export const deliveryApi = {
  shipments: (params: { status?: ShipmentStatus; page?: number; size?: number } = {}) =>
    http
      .get<PageResponse<ShipmentAdminResponse>>('/api/v1/delivery/shipments', { params })
      .then((r) => r.data),
  updateStatus: (orderId: number, body: UpdateShipmentStatusRequest) =>
    http
      .put<ShipmentAdminResponse>(`/api/v1/delivery/shipments/order/${orderId}/status`, body, json)
      .then((r) => r.data),
};

export type { TrackingEventResponse };
