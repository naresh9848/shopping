import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import PaymentPage from '@/pages/PaymentPage';
import { orderApi, paymentApi } from '@/api/endpoints';
import {
  makeApiError,
  makeOrderDetail,
  makePaymentInit,
  makeUser,
  renderWithProviders,
} from '@/test/utils';

vi.mock('@/api/endpoints', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/endpoints')>();
  return {
    ...actual,
    orderApi: { ...actual.orderApi, detail: vi.fn() },
    paymentApi: { ...actual.paymentApi, create: vi.fn(), verify: vi.fn(), failed: vi.fn() },
  };
});

function renderPayment(route = '/payment?orderId=55') {
  return renderWithProviders(
    <Routes>
      <Route path="/payment" element={<PaymentPage />} />
      <Route
        path="/payment/result"
        element={<div data-testid="result-page">Redirecting…</div>}
      />
      <Route path="/account/orders" element={<div>My orders</div>} />
      <Route path="/account/orders/:id" element={<div>Order detail</div>} />
    </Routes>,
    { route, user: makeUser() },
  );
}

describe('PaymentPage', () => {
  beforeEach(() => {
    vi.mocked(orderApi.detail).mockResolvedValue(makeOrderDetail());
    vi.mocked(paymentApi.create).mockResolvedValue(makePaymentInit());
    vi.mocked(paymentApi.verify).mockResolvedValue({
      paymentId: 501,
      orderId: 55,
      orderNumber: 'ORD-2026-00055',
      paymentStatus: 'CAPTURED',
      orderPaymentStatus: 'PAID',
      orderStatus: 'CONFIRMED',
      amount: 1153,
      gatewayPaymentId: 'pay_mock_55',
      message: 'Payment successful',
    });
    vi.mocked(paymentApi.failed).mockResolvedValue({
      paymentId: 501,
      orderId: 55,
      orderNumber: 'ORD-2026-00055',
      paymentStatus: 'FAILED',
      orderPaymentStatus: 'PENDING',
      orderStatus: 'PENDING',
      amount: 1153,
      gatewayPaymentId: null,
      message: 'Payment failed',
    });
  });

  it('shows an invalid-link message when no order id is present', async () => {
    renderPayment('/payment');
    expect(await screen.findByText(/Invalid payment link/)).toBeInTheDocument();
    expect(orderApi.detail).not.toHaveBeenCalled();
  });

  it('shows the payable amount and mock Razorpay details for a pending order', async () => {
    renderPayment();
    expect(await screen.findByTestId('payable-amount')).toHaveTextContent(/₹\s?1,153\.00/);
    expect(screen.getByText('Mock Razorpay mode', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('pay_mock_55')).toBeInTheDocument();
    expect(orderApi.detail).toHaveBeenCalledWith(55);
    expect(paymentApi.create).toHaveBeenCalledWith(55);
  });

  it('verifies the mock payment and redirects to the success result', async () => {
    renderPayment();

    const payButton = await screen.findByRole('button', { name: /Pay ₹\s?1,153\.00 securely/ });
    fireEvent.click(payButton);

    await waitFor(() => {
      expect(paymentApi.verify).toHaveBeenCalledWith({
        razorpayOrderId: 'order_mock_55',
        razorpayPaymentId: 'pay_mock_55',
        razorpaySignature: 'sig_mock_55',
        method: 'UPI',
      });
    });
    expect(await screen.findByTestId('result-page')).toBeInTheDocument();
  });

  it('records a simulated payment failure and redirects to the failure result', async () => {
    renderPayment();

    fireEvent.click(await screen.findByRole('button', { name: 'Simulate payment failure' }));

    await waitFor(() => {
      expect(paymentApi.failed).toHaveBeenCalledWith({
        razorpayOrderId: 'order_mock_55',
        razorpayPaymentId: 'pay_mock_55',
        reason: 'Payment declined by bank (simulated)',
      });
    });
    expect(await screen.findByTestId('result-page')).toBeInTheDocument();
  });

  it('shows the server error and stays on the page when verification fails', async () => {
    vi.mocked(paymentApi.verify).mockRejectedValue(
      makeApiError(400, 'Payment signature verification failed', 'INVALID_SIGNATURE'),
    );
    renderPayment();

    fireEvent.click(await screen.findByRole('button', { name: /Pay ₹\s?1,153\.00 securely/ }));

    expect(await screen.findByText('Payment signature verification failed')).toBeInTheDocument();
    expect(screen.queryByTestId('result-page')).not.toBeInTheDocument();
  });

  it('explains when no payment is needed for the order', async () => {
    vi.mocked(orderApi.detail).mockResolvedValue(
      makeOrderDetail({ status: 'CONFIRMED', paymentStatus: 'PAID', canPayNow: false }),
    );
    renderPayment();

    expect(await screen.findByText('No payment needed')).toBeInTheDocument();
    expect(screen.getByText(/does not require payment right now/)).toBeInTheDocument();
    expect(paymentApi.create).not.toHaveBeenCalled();
  });

  it('shows the expiry message when the payment window has closed', async () => {
    vi.mocked(orderApi.detail).mockResolvedValue(
      makeOrderDetail({ paymentExpiresAt: new Date(Date.now() - 60_000).toISOString() }),
    );
    renderPayment();

    expect(await screen.findByText('Payment window expired')).toBeInTheDocument();
    expect(paymentApi.create).not.toHaveBeenCalled();
  });
});
