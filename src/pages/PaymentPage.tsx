import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import { orderApi, paymentApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage, normalizeApiError } from '@/lib/errors';
import { formatCountdown, formatMoney, formatPrice, humanize } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import PageContainer from '@/components/layout/PageContainer';
import type { PaymentMethod } from '@/types/api';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise<boolean>((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.dataset.razorpay = 'true';
      script.onload = () => resolve(typeof window.Razorpay === 'function');
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

const ONLINE_METHODS: PaymentMethod[] = ['UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'NET_BANKING', 'WALLET'];

function asOnlineMethod(value: string): PaymentMethod | undefined {
  return (ONLINE_METHODS as string[]).includes(value) ? (value as PaymentMethod) : undefined;
}

function useCountdown(target: string | null | undefined): number {
  const [remaining, setRemaining] = useState(() =>
    target ? Math.max(0, new Date(target).getTime() - Date.now()) : 0,
  );
  useEffect(() => {
    if (!target) return undefined;
    const update = () => setRemaining(Math.max(0, new Date(target).getTime() - Date.now()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [target]);
  return remaining;
}

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const orderIdRaw = searchParams.get('orderId');
  const orderId = orderIdRaw && /^\d+$/.test(orderIdRaw) ? Number(orderIdRaw) : null;

  const [paying, setPaying] = useState(false);
  const [failing, setFailing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scriptStatus, setScriptStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [rzpDismissed, setRzpDismissed] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.detail(orderId as number),
    enabled: orderId != null,
  });
  const order = orderQuery.data;
  const payable = !!order && order.canPayNow && order.status === 'PENDING';
  const remaining = useCountdown(order?.paymentExpiresAt ?? null);
  const expired = !!order?.paymentExpiresAt && remaining <= 0;

  const initQuery = useQuery({
    queryKey: ['payment-init', orderId],
    queryFn: () => paymentApi.create(orderId as number),
    enabled: payable && !expired,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const init = initQuery.data;

  useEffect(() => {
    if (!init || init.mock) return undefined;
    let cancelled = false;
    setScriptStatus('loading');
    void loadRazorpayScript().then((ok) => {
      if (!cancelled) setScriptStatus(ok ? 'ready' : 'error');
    });
    return () => {
      cancelled = true;
    };
  }, [init]);

  const refreshAfterSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    void queryClient.invalidateQueries({ queryKey: ['orders'] });
    void queryClient.invalidateQueries({ queryKey: ['cart'] });
  };

  const payWithMock = async () => {
    if (!init || !order) return;
    if (!init.mockPaymentId || !init.mockSignature) {
      setError('Mock payment details are unavailable. Please reload and try again.');
      return;
    }
    setError(null);
    setPaying(true);
    try {
      await paymentApi.verify({
        razorpayOrderId: init.gatewayOrderId,
        razorpayPaymentId: init.mockPaymentId,
        razorpaySignature: init.mockSignature,
        method: asOnlineMethod(order.paymentMethod),
      });
      refreshAfterSuccess();
      navigate(`/payment/result?orderId=${order.id}&status=success`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'We could not confirm your payment. Please try again.'));
      void initQuery.refetch();
    } finally {
      setPaying(false);
    }
  };

  const simulateFailure = async () => {
    if (!init || !order) return;
    setError(null);
    setFailing(true);
    try {
      await paymentApi.failed({
        razorpayOrderId: init.gatewayOrderId,
        razorpayPaymentId: init.mockPaymentId ?? undefined,
        reason: 'Payment declined by bank (simulated)',
      });
      refreshAfterSuccess();
      navigate(`/payment/result?orderId=${order.id}&status=failed`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not record the failed payment attempt.'));
    } finally {
      setFailing(false);
    }
  };

  const openRazorpay = () => {
    if (!init || !order) return;
    if (!window.Razorpay) {
      setError('Razorpay checkout could not be loaded. Check your connection and try again.');
      return;
    }
    setError(null);
    setRzpDismissed(false);
    const method = asOnlineMethod(order.paymentMethod);
    const rzp = new window.Razorpay({
      key: init.keyId ?? '',
      amount: Math.round(init.amount * 100),
      currency: init.currency,
      order_id: init.gatewayOrderId,
      name: 'VV Boutique',
      description: init.description ?? `Order ${init.orderNumber}`,
      prefill: {
        name: init.customerName ?? '',
        email: init.customerEmail ?? '',
        contact: init.customerPhone ?? '',
      },
      notes: { orderNumber: init.orderNumber },
      theme: { color: '#4f46e5' },
      modal: {
        ondismiss: () => setRzpDismissed(true),
      },
      handler: (response: {
        razorpay_payment_id?: string;
        razorpay_order_id?: string;
        razorpay_signature?: string;
      }) => {
        setPaying(true);
        setError(null);
        paymentApi
          .verify({
            razorpayOrderId: response.razorpay_order_id ?? init.gatewayOrderId,
            razorpayPaymentId: response.razorpay_payment_id ?? '',
            razorpaySignature: response.razorpay_signature ?? '',
            method,
          })
          .then(() => {
            refreshAfterSuccess();
            navigate(`/payment/result?orderId=${order.id}&status=success`, { replace: true });
          })
          .catch((err) => {
            setError(getErrorMessage(err, 'Payment verification failed. If money was deducted it will be refunded automatically.'));
          })
          .finally(() => setPaying(false));
      },
    });
    rzp.open();
  };

  if (orderId == null) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <ErrorState title="Invalid payment link" message="No order was specified. Open 'My orders' to pay for a pending order." />
        <Box sx={{ textAlign: 'center' }}>
          <Button component={RouterLink} to="/account/orders" variant="contained">
            Go to my orders
          </Button>
        </Box>
      </Container>
    );
  }

  if (orderQuery.isLoading) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <LoadingState label="Loading your order…" />
      </Container>
    );
  }

  if (orderQuery.isError || !order) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <ErrorState
          title="Order not found"
          message={getErrorMessage(orderQuery.error)}
          onRetry={() => void orderQuery.refetch()}
        />
      </Container>
    );
  }

  if (!payable || expired) {
    return (
      <Container maxWidth="md" sx={{ py: { xs: 4, sm: 6 } }}>
        <Paper sx={{ p: { xs: 3, sm: 4 }, textAlign: 'center' }}>
          <ErrorOutlineIcon sx={{ fontSize: 54, color: expired ? 'warning.main' : 'info.main', mb: 1 }} />
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>
            {expired ? 'Payment window expired' : 'No payment needed'}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {expired
              ? 'The payment window for this order has closed. The order will be cancelled automatically and any reserved stock released.'
              : `Order ${order.orderNumber} is ${humanize(order.status).toLowerCase()} and does not require payment right now.`}
          </Typography>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            justifyContent="center"
            sx={{ '& .MuiButton-root': { whiteSpace: 'nowrap', width: { xs: '100%', sm: 'auto' } } }}
          >
            <Button component={RouterLink} to={`/account/orders/${order.id}`} variant="contained">
              View order
            </Button>
            <Button component={RouterLink} to="/account/orders" variant="outlined">
              My orders
            </Button>
          </Stack>
        </Paper>
      </Container>
    );
  }

  const methodChip = order.paymentMethod;

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 1 }}>
        <Typography variant="h4" component="h1">
          Complete your payment
        </Typography>
        {order.paymentExpiresAt && (
          <Chip
            icon={<TimerOutlinedIcon />}
            label={`Time remaining ${formatCountdown(remaining)}`}
            color={remaining < 120_000 ? 'error' : 'warning'}
            variant="outlined"
          />
        )}
      </Box>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Order <strong>{order.orderNumber}</strong> is reserved for you until the payment window closes.
      </Typography>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.15fr) minmax(0, 0.85fr)' }, alignItems: 'start' }}>
        <Paper sx={{ p: { xs: 2.5, md: 3.5 } }}>
          {initQuery.isLoading || !init ? (
            initQuery.isError ? (
              <ErrorState
                title="Could not start payment"
                message={getErrorMessage(initQuery.error)}
                onRetry={() => void initQuery.refetch()}
              />
            ) : (
              <LoadingState label="Initialising secure payment…" minHeight={260} />
            )
          ) : (
            <>
              <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: '0.12em' }}>
                    Amount payable
                  </Typography>
                  <Typography variant="h3" sx={{ fontWeight: 800 }} data-testid="payable-amount">
                    {formatMoney(init.amount)}
                  </Typography>
                </Box>
                <Chip label={`${humanize(methodChip)}`} variant="outlined" color="primary" />
              </Box>

              <Divider sx={{ my: 2.5 }} />

              {error && (
                <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setError(null)}>
                  {error}
                </Alert>
              )}

              {init.mock ? (
                <Box>
                  <Alert severity="info" icon={<ScienceOutlinedIcon />} sx={{ mb: 2.5 }}>
                    <strong>Mock Razorpay mode</strong> — payments are simulated locally so you can test the full flow without
                    real money or Razorpay credentials. In production this screen opens the real Razorpay checkout.
                  </Alert>
                  <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderRadius: 2.5, bgcolor: 'subtle' }}>
                    <Stack spacing={0.75}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                        <Typography variant="body2" color="text.secondary">Razorpay order id</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all', textAlign: 'right' }}>{init.gatewayOrderId}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                        <Typography variant="body2" color="text.secondary">Simulated payment id</Typography>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all', textAlign: 'right' }}>{init.mockPaymentId}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                        <Typography variant="body2" color="text.secondary">Payment attempt</Typography>
                        <Typography variant="body2">#{init.paymentId} · {humanize(init.status)}</Typography>
                      </Box>
                    </Stack>
                  </Paper>
                  <Stack spacing={1.5}>
                    <Button
                      variant="contained"
                      size="large"
                      fullWidth
                      startIcon={paying ? <CircularProgress size={18} color="inherit" /> : <LockOutlinedIcon />}
                      disabled={paying || failing}
                      onClick={() => void payWithMock()}
                    >
                      {paying ? 'Confirming payment…' : `Pay ${formatMoney(init.amount)} securely`}
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      fullWidth
                      disabled={paying || failing}
                      onClick={() => void simulateFailure()}
                    >
                      {failing ? 'Recording failure…' : 'Simulate payment failure'}
                    </Button>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                    Your payment is verified server-side with an HMAC signature before the order is confirmed.
                  </Typography>
                </Box>
              ) : (
                <Box>
                  {rzpDismissed && (
                    <Alert severity="warning" sx={{ mb: 2.5 }}>
                      The payment window was closed before completing payment. Your order is still pending — you can retry below
                      while the reservation is active.
                    </Alert>
                  )}
                  {scriptStatus === 'error' ? (
                    <Alert
                      severity="error"
                      sx={{ mb: 2.5 }}
                      action={
                        <Button color="inherit" size="small" onClick={() => setScriptStatus('idle')}>
                          Retry
                        </Button>
                      }
                    >
                      We couldn&apos;t load the Razorpay checkout script. Check your internet connection and try again.
                    </Alert>
                  ) : null}
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    startIcon={paying ? <CircularProgress size={18} color="inherit" /> : <LockOutlinedIcon />}
                    disabled={paying || scriptStatus !== 'ready'}
                    onClick={openRazorpay}
                  >
                    {scriptStatus === 'loading' || scriptStatus === 'idle'
                      ? 'Loading Razorpay checkout…'
                      : paying
                        ? 'Verifying payment…'
                        : `Pay ${formatMoney(init.amount)} with Razorpay`}
                  </Button>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                    Payments are processed by Razorpay. VV Boutique never sees or stores your card details.
                  </Typography>
                </Box>
              )}

              <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Button component={RouterLink} to={`/account/orders/${order.id}`} color="inherit" size="small">
                  View order details
                </Button>
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => {
                    void orderQuery.refetch();
                    void initQuery.refetch();
                  }}
                >
                  Refresh payment status
                </Button>
              </Box>
            </>
          )}
        </Paper>

        <Paper sx={{ p: 2.75 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
            Order summary
          </Typography>
          <Stack spacing={1.5} sx={{ mb: 2 }}>
            {order.items.map((item) => (
              <Box key={item.id} sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}>
                <Box
                  component="img"
                  src={resolveImageUrl(item.imageUrl)}
                  alt={item.productName}
                  sx={{ width: 46, height: 46, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }}
                />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{item.productName}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Qty {item.quantity}{item.size ? ` · ${item.size}` : ''}{item.color ? ` · ${item.color}` : ''}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatPrice(item.finalLineTotal)}</Typography>
              </Box>
            ))}
          </Stack>
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(order.subtotal)}</Typography>
            </Box>
            {order.couponDiscount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Coupon ({order.couponCode})</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>− {formatMoney(order.couponDiscount)}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">GST</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(order.taxAmount)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Delivery</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: order.shippingAmount === 0 ? 'success.main' : 'text.primary' }}>
                {order.shippingAmount === 0 ? 'FREE' : formatMoney(order.shippingAmount)}
              </Typography>
            </Box>
            <Divider sx={{ my: 0.5 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Total</Typography>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatMoney(order.grandTotal)}</Typography>
            </Box>
          </Stack>

          {order.shippingAddress && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                Delivering to
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {order.shippingAddress.fullName} · {order.shippingAddress.line1}
                {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}, {order.shippingAddress.city},{' '}
                {order.shippingAddress.state} {order.shippingAddress.postalCode}
              </Typography>
            </>
          )}

          <Alert severity="success" icon={<CheckCircleOutlineIcon />} sx={{ mt: 2.5 }}>
            Your items are reserved. Complete payment before the timer runs out to confirm the order.
          </Alert>
        </Paper>
      </Box>
    </PageContainer>
  );
}
