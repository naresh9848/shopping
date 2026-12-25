import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import CheckoutPage from '@/pages/CheckoutPage';
import { addressApi, cartApi, checkoutApi } from '@/api/endpoints';
import {
  LocationProbe,
  makeAddress,
  makeCart,
  makeSummary,
  makeUser,
  renderWithProviders,
} from '@/test/utils';
import type { CheckoutSummaryRequest } from '@/types/api';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    cartApi: { ...actual.cartApi, get: vi.fn() },
    addressApi: { ...actual.addressApi, list: vi.fn() },
    checkoutApi: { ...actual.checkoutApi, summary: vi.fn(), placeOrder: vi.fn() },
  };
});

const EMPTY_CART = makeCart({
  items: [],
  totalItems: 0,
  productTotal: 0,
  productDiscount: 0,
  subtotal: 0,
  taxAmount: 0,
  estimatedShipping: 0,
  estimatedTotal: 0,
});

/** Simulates the backend summary endpoint, including coupon evaluation. */
function summaryResponder(request: CheckoutSummaryRequest) {
  if (request.couponCode === 'WELCOME10') {
    return Promise.resolve(
      makeSummary({
        couponCode: 'WELCOME10',
        couponApplied: true,
        couponDiscount: 110,
        grandTotal: 1043,
      }),
    );
  }
  if (request.couponCode === 'BOGUS') {
    return Promise.resolve(
      makeSummary({
        couponCode: null,
        couponApplied: false,
        couponMessage: 'This coupon code is invalid or has expired',
      }),
    );
  }
  return Promise.resolve(makeSummary());
}

function renderCheckout() {
  return renderWithProviders(
    <Routes>
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/payment" element={<div>Payment page</div>} />
      <Route path="/order-success" element={<div>Order success page</div>} />
    </Routes>,
    { route: '/checkout', user: makeUser() },
  );
}

function LocationOutside() {
  return <LocationProbe />;
}

describe('CheckoutPage', () => {
  beforeEach(() => {
    vi.mocked(cartApi.get).mockResolvedValue(makeCart());
    vi.mocked(addressApi.list).mockResolvedValue([makeAddress()]);
    vi.mocked(checkoutApi.summary).mockImplementation(summaryResponder);
  });

  it('shows the empty-cart state without requesting a summary', async () => {
    vi.mocked(cartApi.get).mockResolvedValue(EMPTY_CART);
    renderCheckout();

    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument();
    expect(checkoutApi.summary).not.toHaveBeenCalled();
  });

  it('renders addresses, delivery and payment options with the order summary', async () => {
    renderCheckout();

    expect(await screen.findByRole('heading', { name: 'Secure checkout' })).toBeInTheDocument();
    expect(await screen.findByText('Aarav Sharma')).toBeInTheDocument();
    expect(await screen.findByText('Standard Delivery')).toBeInTheDocument();
    expect(screen.getByText('Express Delivery')).toBeInTheDocument();
    expect(screen.getByText('Cash on Delivery')).toBeInTheDocument();
    expect(screen.getByTestId('grand-total')).toHaveTextContent(/₹\s?1,153\.00/);
    expect(screen.getByRole('button', { name: /Pay ₹\s?1,153\.00/ })).toBeEnabled();

    await waitFor(() => {
      expect(checkoutApi.summary).toHaveBeenCalledWith(
        expect.objectContaining({ addressId: 31, shippingMethodCode: 'STANDARD' }),
      );
    });
  });

  it('applies a valid coupon and displays the discount', async () => {
    const utils = renderCheckout();
    await screen.findByText('Aarav Sharma');
    await screen.findByText('Standard Delivery');

    fireEvent.change(screen.getByLabelText('Coupon code'), { target: { value: 'welcome10' } });
    expect(screen.getByLabelText('Coupon code')).toHaveValue('WELCOME10');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    await waitFor(() => {
      expect(checkoutApi.summary).toHaveBeenCalledWith(
        expect.objectContaining({ couponCode: 'WELCOME10' }),
      );
    });
    expect(await screen.findByText(/You saved/)).toBeInTheDocument();
    expect(await screen.findByText('Coupon (WELCOME10)')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('grand-total')).toHaveTextContent(/₹\s?1,043\.00/);
    });
    expect(utils.queryClient).toBeTruthy();
  });

  it('shows the rejection message for an invalid coupon', async () => {
    renderCheckout();
    await screen.findByText('Aarav Sharma');
    await screen.findByText('Standard Delivery');

    fireEvent.change(screen.getByLabelText('Coupon code'), { target: { value: 'BOGUS' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('This coupon code is invalid or has expired')).toBeInTheDocument();
    expect(screen.queryByText(/You saved/)).not.toBeInTheDocument();
  });

  it('places a cash-on-delivery order and redirects to the success page', async () => {
    vi.mocked(checkoutApi.placeOrder).mockResolvedValue({
      orderId: 55,
      orderNumber: 'ORD-2026-00055',
      status: 'CONFIRMED',
      paymentStatus: 'PENDING',
      paymentMethod: 'COD',
      grandTotal: 1153,
      requiresPayment: false,
    });
    renderWithProviders(
      <>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-success" element={<div>Order success page</div>} />
          <Route path="/payment" element={<div>Payment page</div>} />
        </Routes>
        <LocationOutside />
      </>,
      { route: '/checkout', user: makeUser() },
    );

    await screen.findByText('Aarav Sharma');
    await screen.findByText('Standard Delivery');
    fireEvent.click(screen.getByRole('radio', { name: /Cash on Delivery/ }));
    const placeButton = await screen.findByRole('button', { name: 'Place order (COD)' });
    await waitFor(() => expect(placeButton).toBeEnabled());
    fireEvent.click(placeButton);

    await waitFor(() => {
      expect(checkoutApi.placeOrder).toHaveBeenCalledWith({
        addressId: 31,
        shippingMethodCode: 'STANDARD',
        couponCode: undefined,
        paymentMethod: 'COD',
        customerNote: undefined,
      });
    });
    expect(await screen.findByTestId('location')).toHaveTextContent('/order-success?orderId=55');
  });

  it('places a prepaid order and redirects to the payment page', async () => {
    vi.mocked(checkoutApi.placeOrder).mockResolvedValue({
      orderId: 55,
      orderNumber: 'ORD-2026-00055',
      status: 'PENDING',
      paymentStatus: 'PENDING',
      paymentMethod: 'UPI',
      grandTotal: 1153,
      requiresPayment: true,
    });
    renderWithProviders(
      <>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/payment" element={<div>Payment page</div>} />
          <Route path="/order-success" element={<div>Order success page</div>} />
        </Routes>
        <LocationOutside />
      </>,
      { route: '/checkout', user: makeUser() },
    );

    await screen.findByText('Aarav Sharma');
    await screen.findByText('Standard Delivery');
    const payButton = await screen.findByRole('button', { name: /Pay ₹\s?1,153\.00/ });
    await waitFor(() => expect(payButton).toBeEnabled());
    fireEvent.click(payButton);

    await waitFor(() => {
      expect(checkoutApi.placeOrder).toHaveBeenCalledWith(
        expect.objectContaining({ addressId: 31, shippingMethodCode: 'STANDARD', paymentMethod: 'UPI' }),
      );
    });
    expect(await screen.findByTestId('location')).toHaveTextContent('/payment?orderId=55');
  });

  it('shows an error and keeps the checkout open when placing the order fails', async () => {
    vi.mocked(checkoutApi.placeOrder).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 409,
        data: { status: 409, error: 'Conflict', code: 'INSUFFICIENT_STOCK', message: 'Only 1 unit of Printed Cotton Kurti is available' },
      },
    });
    renderWithProviders(
      <>
        <CheckoutPage />
        <LocationProbe />
      </>,
      { route: '/checkout', user: makeUser() },
    );

    await screen.findByText('Aarav Sharma');
    await screen.findByText('Standard Delivery');
    const payButton = await screen.findByRole('button', { name: /Pay ₹\s?1,153\.00/ });
    await waitFor(() => expect(payButton).toBeEnabled());
    fireEvent.click(payButton);

    expect((await screen.findAllByText('Only 1 unit of Printed Cotton Kurti is available')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('location')).toHaveTextContent('/checkout');
  });
});
