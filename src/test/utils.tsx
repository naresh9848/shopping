import type { ReactElement, ReactNode } from 'react';
import { render, type RenderOptions, type RenderResult } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from '@/theme';
import { ToastProvider } from '@/components/common/ToastProvider';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import type {
  AddressResponse,
  AuthResponse,
  CartItemResponse,
  CartResponse,
  CategoryResponse,
  CheckoutSummaryResponse,
  OrderDetailResponse,
  PaymentInitResponse,
  ProductSummaryResponse,
  Role,
  UserResponse,
} from '@/types/api';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

export interface RenderOptionsWithProviders extends Omit<RenderOptions, 'wrapper'> {
  /** Initial URL for the MemoryRouter. */
  route?: string;
  queryClient?: QueryClient;
  /** When provided, seeds the auth store. Pass null for an explicit guest session. */
  user?: UserResponse | null;
  authenticated?: boolean;
  /** Optional history state for the initial entry (e.g. { from: '/account/orders' }). */
  routeState?: unknown;
}

export interface RenderResultWithProviders extends RenderResult {
  queryClient: QueryClient;
}

export function renderWithProviders(
  ui: ReactElement,
  options: RenderOptionsWithProviders = {},
): RenderResultWithProviders {
  const { route = '/', queryClient = createTestQueryClient(), user, authenticated = true, routeState, ...renderOptions } = options;

  const sessionUser = user ?? null;
  useAuthStore.setState({
    user: sessionUser,
    accessToken: sessionUser ? 'test-access-token' : null,
    refreshToken: sessionUser ? 'test-refresh-token' : null,
    initialized: user !== undefined ? true : authenticated,
  });
  useCartStore.setState({ guestToken: null });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <MemoryRouter
            initialEntries={[
              routeState !== undefined
                ? {
                    pathname: route.split('?')[0],
                    search: route.includes('?') ? `?${route.split('?').slice(1).join('?')}` : '',
                    state: routeState,
                  }
                : route,
            ]}
          >
            {children}
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );

  return { ...render(ui, { wrapper: Wrapper, ...renderOptions }), queryClient };
}

/** Renders a location probe so tests can assert redirects and navigation. */
export function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

// ---- Fixture builders -------------------------------------------------------

export function makeUser(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: 7,
    fullName: 'Aarav Sharma',
    email: 'customer@vvboutique.local',
    phone: '9000000000',
    profileImageUrl: null,
    emailVerified: true,
    phoneVerified: false,
    status: 'ACTIVE',
    roles: ['CUSTOMER'] as Role[],
    notifyOrderUpdates: true,
    notifyPromotions: true,
    notifyEmail: true,
    createdAt: '2026-01-10T09:00:00Z',
    ...overrides,
  };
}

export function makeAdmin(overrides: Partial<UserResponse> = {}): UserResponse {
  return makeUser({
    id: 1,
    fullName: 'Priya Admin',
    email: 'admin@vvboutique.local',
    phone: '9000000001',
    roles: ['ADMIN', 'CUSTOMER'],
    ...overrides,
  });
}

export function makeAuthResponse(user: UserResponse = makeUser()): AuthResponse {
  return {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-123',
    tokenType: 'Bearer',
    expiresIn: 900,
    user,
  };
}

export function makeProduct(overrides: Partial<ProductSummaryResponse> = {}): ProductSummaryResponse {
  return {
    id: 11,
    name: 'Printed Cotton Kurti',
    slug: 'printed-cotton-kurti',
    sku: 'SS-KUR-1',
    shortDescription: 'Soft breathable printed cotton kurti for everyday wear.',
    brandId: 1,
    brandName: 'Aadhya Ethnics',
    categoryId: 1,
    categoryName: 'Kurtis',
    categorySlug: 'kurtis',
    price: 799,
    discountPrice: 549,
    sellingPrice: 549,
    discountPercent: 31,
    taxPercentage: 5,
    ratingAverage: 4.5,
    ratingCount: 24,
    availableStock: 100,
    inStock: true,
    primaryImageUrl: '/images/demo/products/printed-cotton-kurti-mustard-1.svg',
    featured: true,
    status: 'ACTIVE',
    createdAt: '2026-02-01T10:00:00Z',
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<CategoryResponse> = {}): CategoryResponse {
  return {
    id: 1,
    name: 'Kurtis',
    slug: 'kurtis',
    description: 'Everyday and office-ready kurtis in fresh prints and weaves.',
    parentId: null,
    parentName: null,
    imageUrl: '/images/demo/kurtis.svg',
    enabled: true,
    sortOrder: 0,
    productCount: 4,
    children: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function makeCartItem(overrides: Partial<CartItemResponse> = {}): CartItemResponse {
  return {
    id: 101,
    productId: 11,
    productName: 'Printed Cotton Kurti',
    slug: 'printed-cotton-kurti',
    sku: 'SS-KUR-1',
    imageUrl: '/images/demo/products/printed-cotton-kurti-mustard-1.svg',
    size: 'M',
    color: 'Navy',
    mrp: 799,
    unitPrice: 549,
    quantity: 2,
    lineTotal: 1098,
    availableStock: 100,
    inStock: true,
    available: true,
    availabilityMessage: null,
    taxPercentage: 5,
    ...overrides,
  };
}

export function makeCart(overrides: Partial<CartResponse> = {}): CartResponse {
  const items = overrides.items ?? [makeCartItem()];
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return {
    guestToken: null,
    items,
    totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    productTotal: items.reduce((sum, item) => sum + item.mrp * item.quantity, 0),
    productDiscount: 0,
    subtotal,
    taxAmount: 0,
    estimatedShipping: 0,
    estimatedTotal: subtotal,
    hasUnavailableItems: false,
    ...overrides,
  };
}

export function makeAddress(overrides: Partial<AddressResponse> = {}): AddressResponse {
  return {
    id: 31,
    label: 'Home',
    fullName: 'Aarav Sharma',
    phone: '9000000000',
    line1: '14 MG Road',
    line2: 'Near Metro Station',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    country: 'India',
    defaultAddress: true,
    createdAt: '2026-02-01T10:00:00Z',
    ...overrides,
  };
}

export function makeSummary(overrides: Partial<CheckoutSummaryResponse> = {}): CheckoutSummaryResponse {
  const items = overrides.items ?? [makeCartItem()];
  return {
    items,
    totalItems: 2,
    productTotal: 1598,
    productDiscount: 500,
    subtotal: 1098,
    couponCode: null,
    couponDiscount: 0,
    couponApplied: false,
    couponMessage: null,
    taxableAmount: 1098,
    taxAmount: 55,
    shippingAmount: 0,
    grandTotal: 1153,
    shippingMethodCode: 'STANDARD',
    shippingMethodName: 'Standard Delivery',
    estimatedDeliveryDate: '2026-12-28',
    addressId: 31,
    addressValid: true,
    shippingMethods: [
      {
        id: 1,
        name: 'Standard Delivery',
        code: 'STANDARD',
        description: 'Delivered in 3–5 business days',
        baseCharge: 49,
        freeShippingThreshold: 499,
        estimatedDaysMin: 3,
        estimatedDaysMax: 5,
        active: true,
        sortOrder: 0,
        effectiveCharge: 0,
        freeApplied: true,
        estimatedDeliveryDate: '2026-12-28',
      },
      {
        id: 2,
        name: 'Express Delivery',
        code: 'EXPRESS',
        description: 'Delivered in 1–2 business days',
        baseCharge: 99,
        freeShippingThreshold: null,
        estimatedDaysMin: 1,
        estimatedDaysMax: 2,
        active: true,
        sortOrder: 1,
        effectiveCharge: 99,
        freeApplied: false,
        estimatedDeliveryDate: '2026-12-25',
      },
    ],
    warnings: [],
    ...overrides,
  };
}

/** Creates a rejected error shaped like an Axios error carrying a backend ApiError body. */
export function makeApiError(status: number, message: string, code = 'ERROR', fieldErrors?: Record<string, string> | { field: string; message: string }[]) {
  return {
    isAxiosError: true,
    response: {
      status,
      data: { status, error: 'Error', code, message, fieldErrors },
    },
    message,
  };
}

export function makeOrderDetail(overrides: Partial<OrderDetailResponse> = {}): OrderDetailResponse {
  return {
    id: 55,
    orderNumber: 'ORD-2026-00055',
    userId: 7,
    customerName: 'Aarav Sharma',
    customerEmail: 'customer@vvboutique.local',
    customerPhone: '9000000000',
    status: 'PENDING',
    paymentStatus: 'PENDING',
    paymentMethod: 'UPI',
    productTotal: 1598,
    productDiscount: 500,
    subtotal: 1098,
    couponCode: null,
    couponDiscount: 0,
    taxableAmount: 1098,
    taxAmount: 55,
    shippingAmount: 0,
    grandTotal: 1153,
    currency: 'INR',
    shippingMethodCode: 'STANDARD',
    shippingMethodName: 'Standard Delivery',
    estimatedDeliveryDate: '2026-12-28',
    shippingAddress: {
      fullName: 'Aarav Sharma',
      phone: '9000000000',
      line1: '14 MG Road',
      line2: 'Near Metro Station',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
      country: 'India',
    },
    customerNote: null,
    cancelReason: null,
    placedAt: '2026-12-24T09:30:00Z',
    confirmedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    paymentExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    items: [],
    payments: [],
    shipment: null,
    activeReturnId: null,
    activeReturnStatus: null,
    cancellable: true,
    returnable: false,
    canPayNow: true,
    createdAt: '2026-12-24T09:30:00Z',
    ...overrides,
  };
}

export function makePaymentInit(overrides: Partial<PaymentInitResponse> = {}): PaymentInitResponse {
  return {
    paymentId: 501,
    orderId: 55,
    orderNumber: 'ORD-2026-00055',
    gatewayOrderId: 'order_mock_55',
    amount: 1153,
    currency: 'INR',
    keyId: null,
    mock: true,
    mockPaymentId: 'pay_mock_55',
    mockSignature: 'sig_mock_55',
    status: 'PENDING',
    description: 'Order ORD-2026-00055',
    customerName: 'Aarav Sharma',
    customerEmail: 'customer@vvboutique.local',
    customerPhone: '9000000000',
    ...overrides,
  };
}
