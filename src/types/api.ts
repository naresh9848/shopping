// ---- Shared envelopes -------------------------------------------------------

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface MessageResponse {
  message: string;
}

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  code?: string;
  message?: string;
  path?: string;
  fieldErrors?: FieldError[] | Record<string, string>;
}

// ---- Auth & users -----------------------------------------------------------

export type Role = 'CUSTOMER' | 'ADMIN' | 'MANAGER' | 'DELIVERY_PARTNER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  profileImageUrl: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  status: UserStatus;
  roles: Role[];
  notifyOrderUpdates: boolean;
  notifyPromotions: boolean;
  notifyEmail: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface NotificationPreferencesRequest {
  orderUpdates: boolean;
  promotions: boolean;
  email: boolean;
}

// ---- Addresses --------------------------------------------------------------

export interface AddressRequest {
  label?: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  defaultAddress?: boolean;
}

export interface AddressResponse {
  id: number;
  label: string | null;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  defaultAddress: boolean;
  createdAt: string;
}

// ---- Catalog ----------------------------------------------------------------

export interface CategoryResponse {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  parentId: number | null;
  parentName: string | null;
  imageUrl: string | null;
  enabled: boolean;
  sortOrder: number;
  productCount: number;
  children: CategoryResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface CategoryRequest {
  name: string;
  slug?: string;
  description?: string;
  parentId?: number | null;
  imageUrl?: string;
  enabled?: boolean;
  sortOrder?: number;
}

export interface BrandResponse {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  enabled: boolean;
  productCount: number;
  createdAt: string;
}

export interface BrandRequest {
  name: string;
  slug?: string;
  description?: string;
  logoUrl?: string;
  enabled?: boolean;
}

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type VariantType = 'SIZE' | 'COLOR';

export interface ProductSummaryResponse {
  id: number;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  brandId: number | null;
  brandName: string | null;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  price: number;
  discountPrice: number | null;
  sellingPrice: number;
  discountPercent: number;
  taxPercentage: number;
  ratingAverage: number;
  ratingCount: number;
  availableStock: number;
  inStock: boolean;
  primaryImageUrl: string | null;
  featured: boolean;
  status: ProductStatus;
  createdAt: string;
}

export interface ProductImageResponse {
  id: number;
  url: string;
  altText: string | null;
  /** Colour option this image belongs to; null/undefined = shared image. */
  color?: string | null;
  sortOrder: number;
  primary: boolean;
}

export interface ProductVariantResponse {
  id: number;
  type: VariantType;
  value: string;
  hexCode: string | null;
  priceAdjustment: number;
  sortOrder: number;
}

export interface ProductAttributeResponse {
  id: number;
  name: string;
  value: string;
  sortOrder: number;
}

export interface ProductDetailResponse {
  id: number;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  description: string | null;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  brandId: number | null;
  brandName: string | null;
  brandSlug: string | null;
  price: number;
  discountPrice: number | null;
  sellingPrice: number;
  discountPercent: number;
  taxPercentage: number;
  status: ProductStatus;
  featured: boolean;
  ratingAverage: number;
  ratingCount: number;
  availableStock: number;
  reservedStock: number;
  soldStock: number;
  lowStockThreshold: number;
  stockStatus: string;
  images: ProductImageResponse[];
  sizes: ProductVariantResponse[];
  colors: ProductVariantResponse[];
  attributes: ProductAttributeResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface BrandFacet {
  id: number;
  name: string;
  productCount: number;
}

export interface ProductFacetsResponse {
  brands: BrandFacet[];
  minPrice: number;
  maxPrice: number;
  totalProducts: number;
}

export interface ProductImageRequest {
  url: string;
  altText?: string;
  color?: string | null;
  primary?: boolean;
}

export interface VariantRequest {
  type: VariantType;
  value: string;
  hexCode?: string;
  priceAdjustment?: number;
}

export interface AttributeRequest {
  name: string;
  value: string;
}

export interface ProductRequest {
  name: string;
  sku?: string;
  shortDescription?: string;
  description?: string;
  categoryId: number;
  brandId?: number | null;
  price: number;
  discountPrice?: number | null;
  taxPercentage?: number;
  status?: ProductStatus;
  featured?: boolean;
  lowStockThreshold?: number;
  initialStock?: number;
  images?: ProductImageRequest[];
  variants?: VariantRequest[];
  attributes?: AttributeRequest[];
}

export interface ProductQuery {
  q?: string;
  category?: string;
  categoryId?: number;
  brandIds?: number[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  discountedOnly?: boolean;
  sort?: string;
  page?: number;
  size?: number;
}

// ---- Cart & wishlist --------------------------------------------------------

export interface AddToCartRequest {
  productId: number;
  quantity: number;
  size?: string | null;
  color?: string | null;
}

export interface CartItemResponse {
  id: number;
  productId: number;
  productName: string;
  slug: string;
  sku: string;
  imageUrl: string | null;
  size: string | null;
  color: string | null;
  mrp: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  inStock: boolean;
  available: boolean;
  availabilityMessage: string | null;
  taxPercentage: number;
}

export interface CartResponse {
  guestToken: string | null;
  items: CartItemResponse[];
  totalItems: number;
  productTotal: number;
  productDiscount: number;
  subtotal: number;
  taxAmount: number;
  estimatedShipping: number;
  estimatedTotal: number;
  hasUnavailableItems: boolean;
}

export interface WishlistItemResponse {
  id: number;
  product: ProductSummaryResponse;
  addedAt: string;
}

export interface WishlistResponse {
  items: WishlistItemResponse[];
  totalItems: number;
}

// ---- Checkout & payments ----------------------------------------------------

export interface ShippingMethodOption {
  id: number;
  name: string;
  code: string;
  description: string | null;
  baseCharge: number;
  freeShippingThreshold: number | null;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  active: boolean;
  sortOrder: number;
  effectiveCharge: number;
  freeApplied: boolean;
  estimatedDeliveryDate: string | null;
}

export interface CheckoutSummaryRequest {
  addressId?: number | null;
  shippingMethodCode?: string | null;
  couponCode?: string | null;
}

export interface CheckoutSummaryResponse {
  items: CartItemResponse[];
  totalItems: number;
  productTotal: number;
  productDiscount: number;
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  couponApplied: boolean;
  couponMessage: string | null;
  taxableAmount: number;
  taxAmount: number;
  shippingAmount: number;
  grandTotal: number;
  shippingMethodCode: string | null;
  shippingMethodName: string | null;
  estimatedDeliveryDate: string | null;
  addressId: number | null;
  addressValid: boolean;
  shippingMethods: ShippingMethodOption[];
  warnings: string[];
}

export type PaymentMethod =
  | 'UPI'
  | 'CREDIT_CARD'
  | 'DEBIT_CARD'
  | 'NET_BANKING'
  | 'WALLET'
  | 'COD';

export interface PlaceOrderRequest {
  addressId: number;
  shippingMethodCode: string;
  couponCode?: string | null;
  paymentMethod: PaymentMethod;
  customerNote?: string;
}

export interface PlaceOrderResponse {
  orderId: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  grandTotal: number;
  requiresPayment: boolean;
}

export interface PaymentInitResponse {
  paymentId: number;
  orderId: number;
  orderNumber: string;
  gatewayOrderId: string;
  amount: number;
  currency: string;
  keyId: string | null;
  mock: boolean;
  mockPaymentId: string | null;
  mockSignature: string | null;
  status: string;
  description: string | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
}

export interface VerifyPaymentRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  method?: PaymentMethod;
}

export interface PaymentResultResponse {
  paymentId: number;
  orderId: number;
  orderNumber: string;
  paymentStatus: string;
  orderPaymentStatus: string;
  orderStatus: string;
  amount: number;
  gatewayPaymentId: string | null;
  message: string | null;
}

export interface PaymentResponse {
  id: number;
  orderId: number;
  orderNumber: string;
  gateway: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
  refundedAmount: number | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
}

// ---- Orders, returns & refunds ---------------------------------------------

export interface OrderItemResponse {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  imageUrl: string | null;
  size: string | null;
  color: string | null;
  mrp: number;
  unitPrice: number;
  quantity: number;
  taxPercentage: number;
  taxAmount: number;
  discountAmount: number;
  couponDiscount: number;
  lineTotal: number;
  finalLineTotal: number;
}

export interface OrderSummaryResponse {
  id: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  grandTotal: number;
  totalItems: number;
  firstItemImage: string | null;
  firstItemName: string | null;
  firstItemSku: string | null;
  placedAt: string;
  estimatedDeliveryDate: string | null;
  cancellable: boolean;
  returnable: boolean;
  returnRequested: boolean;
}

export interface AddressSnapshot {
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface ShipmentInfo {
  id: number;
  shipmentNumber: string;
  carrier: string | null;
  trackingNumber: string | null;
  status: string;
  deliveryPartnerId: number | null;
  deliveryPartnerName: string | null;
  deliveryPartnerPhone: string | null;
  estimatedDeliveryDate: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  deliveryNotes: string | null;
}

export interface OrderDetailResponse {
  id: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  productTotal: number;
  productDiscount: number;
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  taxableAmount: number;
  taxAmount: number;
  shippingAmount: number;
  grandTotal: number;
  currency: string;
  shippingMethodCode: string | null;
  shippingMethodName: string | null;
  estimatedDeliveryDate: string | null;
  shippingAddress: AddressSnapshot | null;
  customerNote: string | null;
  cancelReason: string | null;
  placedAt: string;
  confirmedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  paymentExpiresAt: string | null;
  items: OrderItemResponse[];
  payments: PaymentResponse[];
  shipment: ShipmentInfo | null;
  activeReturnId: number | null;
  activeReturnStatus: string | null;
  cancellable: boolean;
  returnable: boolean;
  canPayNow: boolean;
  createdAt: string;
}

export interface TrackingEventResponse {
  status: string;
  location: string | null;
  remarks: string | null;
  eventTime: string;
}

export interface OrderTrackingResponse {
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  shipmentStatus: string | null;
  shipmentNumber: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  deliveryPartnerName: string | null;
  deliveryPartnerPhone: string | null;
  estimatedDeliveryDate: string | null;
  placedAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  shippingAddress: AddressSnapshot | null;
  items: OrderItemResponse[];
  events: TrackingEventResponse[];
}

export interface CancelOrderRequest {
  reason: string;
}

export interface CreateReturnRequest {
  reason: string;
  description: string;
}

export interface RefundResponse {
  id: number;
  returnId: number | null;
  orderId: number;
  orderNumber: string;
  paymentId: number | null;
  amount: number;
  reason: string | null;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  gatewayRefundId: string | null;
  failureReason: string | null;
  processedAt: string | null;
  createdAt: string;
}

export type ReturnStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'RECEIVED'
  | 'REFUND_INITIATED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ReturnResponse {
  id: number;
  returnNumber: string;
  orderId: number;
  orderNumber: string;
  userId: number;
  customerName: string | null;
  customerEmail: string | null;
  reason: string;
  description: string | null;
  status: ReturnStatus;
  refundAmount: number | null;
  adminNotes: string | null;
  requestedAt: string;
  processedAt: string | null;
  createdAt: string;
  refund: RefundResponse | null;
}

// ---- Reviews & notifications ------------------------------------------------

export interface ReviewRequest {
  rating: number;
  title?: string;
  comment: string;
  imageUrls?: string[];
}

export interface ReviewResponse {
  id: number;
  productId: number;
  productName: string | null;
  userId: number;
  userName: string | null;
  userAvatarUrl: string | null;
  rating: number;
  title: string | null;
  comment: string;
  verifiedPurchase: boolean;
  helpfulCount: number;
  helpfulByMe: boolean;
  ownedByMe: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  imageUrls: string[];
  createdAt: string;
  updatedAt: string | null;
}

export interface ReviewSummaryResponse {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<string, number>;
}

export interface ReviewPageResponse {
  summary: ReviewSummaryResponse;
  reviews: PageResponse<ReviewResponse>;
}

export interface HelpfulResponse {
  reviewId: number;
  helpfulCount: number;
  helpfulByMe: boolean;
}

export interface NotificationResponse {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface UnreadCountResponse {
  unread: number;
}

// ---- Storefront settings, banners & shipping --------------------------------

export interface StoreSettingsResponse {
  storeName: string;
  storeTagline: string;
  announcement: string | null;
  supportEmail: string | null;
  supportPhone: string | null;
  storeAddress: string | null;
  returnWindowDays: number;
}

export type BannerPosition = 'HERO' | 'STRIP' | 'CATEGORY';

export interface BannerResponse {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  ctaLabel: string | null;
  position: BannerPosition;
  sortOrder: number;
  active: boolean;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
}

export interface UploadResponse {
  url: string;
  provider: string;
}

// ---- Admin ------------------------------------------------------------------

export interface DailySalesPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface MonthlyRevenuePoint {
  month: string;
  orders: number;
  revenue: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  unitsSold: number;
  revenue: number;
}

export interface DashboardStatsResponse {
  totalRevenue: number;
  totalRefunds: number;
  netRevenue: number;
  todayRevenue: number;
  monthRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  lowStockProducts: number;
  totalAvailableUnits: number;
  dailySales: DailySalesPoint[];
  monthlyRevenue: MonthlyRevenuePoint[];
  topProducts: TopProduct[];
  recentOrders: OrderSummaryResponse[];
  ordersByStatus: Record<string, number>;
  generatedAt: string;
}

export interface SalesReportRow {
  period: string;
  orders: number;
  revenue: number;
}

export interface SalesReportResponse {
  from: string;
  to: string;
  groupBy: string;
  grossRevenue: number;
  totalRefunds: number;
  netRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  rows: SalesReportRow[];
  topProducts: TopProduct[];
}

export interface VisitRequest {
  visitorId: string;
  sessionId?: string;
  path: string;
  referrer?: string;
}

export interface FunnelStep {
  key: string;
  label: string;
  count: number;
  conversionFromVisitors: number;
  conversionFromPrevious: number;
}

export interface DailyAnalyticsPoint {
  date: string;
  visitors: number;
  pageViews: number;
  sessions: number;
  addToCartActions: number;
  shoppersAddedToCart: number;
  orders: number;
  customersOrdered: number;
}

export interface TopPageResponse {
  path: string;
  views: number;
  uniqueVisitors: number;
}

export interface TopAddedProductResponse {
  productId: number | null;
  productName: string;
  addToCartActions: number;
  units: number;
  uniqueShoppers: number;
}

export interface AnalyticsOverviewResponse {
  from: string;
  to: string;
  days: number;
  generatedAt: string;
  totalVisitors: number;
  totalPageViews: number;
  totalSessions: number;
  visitorsInRange: number;
  pageViewsInRange: number;
  sessionsInRange: number;
  todayVisitors: number;
  todayPageViews: number;
  shoppersAddedToCart: number;
  shoppersAddedToCartInRange: number;
  addToCartEvents: number;
  addToCartEventsInRange: number;
  customersAddedToCart: number;
  guestsAddedToCart: number;
  customersAddedToCartInRange: number;
  guestsAddedToCartInRange: number;
  customersOrdered: number;
  customersOrderedInRange: number;
  totalOrders: number;
  ordersInRange: number;
  repeatCustomers: number;
  visitorToCartRate: number;
  cartToOrderRate: number;
  visitorToOrderRate: number;
  funnel: FunnelStep[];
  daily: DailyAnalyticsPoint[];
  topPages: TopPageResponse[];
  topAddedProducts: TopAddedProductResponse[];
}

export interface AdminCustomerResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  status: UserStatus;
  roles: Role[];
  emailVerified: boolean;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CustomerDetailResponse {
  customer: AdminCustomerResponse;
  addresses: AddressResponse[];
  recentOrders: OrderSummaryResponse[];
}

export interface InventoryRowResponse {
  productId: number;
  productName: string;
  sku: string;
  status: string;
  availableStock: number;
  reservedStock: number;
  soldStock: number;
  lowStockThreshold: number;
  lowStock: boolean;
  outOfStock: boolean;
  updatedAt: string;
}

export interface StockAdjustmentRequest {
  quantityDelta: number;
  lowStockThreshold?: number;
  reason: string;
}

export interface InventoryTransactionResponse {
  id: number;
  productId: number;
  productName: string | null;
  type: string;
  quantity: number;
  availableAfter: number;
  reservedAfter: number;
  soldAfter: number;
  reason: string | null;
  reference: string | null;
  orderId: number | null;
  createdAt: string;
}

export type DiscountType = 'PERCENTAGE' | 'FIXED';

export interface CouponRequest {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  firstOrderOnly?: boolean;
  active?: boolean;
  productIds?: number[];
  categoryIds?: number[];
}

export interface CouponResponse {
  id: number;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  startDate: string | null;
  endDate: string | null;
  usageLimit: number | null;
  perCustomerLimit: number;
  firstOrderOnly: boolean;
  active: boolean;
  usageCount: number;
  productIds: number[];
  categoryIds: number[];
  currentlyValid: boolean;
  createdAt: string;
}

export interface BannerRequest {
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl?: string;
  ctaLabel?: string;
  position: BannerPosition;
  sortOrder?: number;
  active?: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export interface ShippingMethodRequest {
  name: string;
  code: string;
  description?: string;
  baseCharge: number;
  freeShippingThreshold?: number | null;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  active?: boolean;
  sortOrder?: number;
}

export interface ShippingMethodResponse {
  id: number;
  name: string;
  code: string;
  description: string | null;
  baseCharge: number;
  freeShippingThreshold: number | null;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  active: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface SettingResponse {
  key: string;
  value: string;
  description: string | null;
}

export type ShipmentStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'READY_FOR_PICKUP'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'FAILED'
  | 'RETURNED'
  | 'CANCELLED';

export interface ShipmentAdminResponse {
  id: number;
  shipmentNumber: string;
  orderId: number;
  orderNumber: string;
  orderStatus: string;
  customerName: string;
  customerEmail: string;
  shipCity: string | null;
  shipState: string | null;
  shipPostalCode: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  status: ShipmentStatus;
  deliveryPartnerId: number | null;
  deliveryPartnerName: string | null;
  deliveryPartnerPhone: string | null;
  estimatedDeliveryDate: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  deliveryNotes: string | null;
  createdAt: string;
}

export interface DeliveryPartnerResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  status: string;
}

export interface OrderStatusUpdateRequest {
  status: string;
  note?: string;
}

export interface ShipOrderRequest {
  carrier: string;
  trackingNumber: string;
  deliveryPartnerId?: number | null;
}

export interface UpdateShipmentStatusRequest {
  status: ShipmentStatus;
  location?: string;
  remarks?: string;
}

export interface UpdateReturnStatusRequest {
  status: ReturnStatus;
  adminNotes?: string;
  refundAmount?: number | null;
}

export interface UpdateRefundStatusRequest {
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  notes?: string;
}

export interface AuditLogResponse {
  id: number;
  userId: number | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
}
