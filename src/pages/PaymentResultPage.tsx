import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import { orderApi } from '@/api/endpoints';
import { formatMoney, formatDateTime } from '@/lib/format';
import StatusChip from '@/components/common/StatusChip';
import LoadingState from '@/components/common/LoadingState';

type Outcome = 'success' | 'failed' | 'cancelled';

const COPY: Record<Outcome, { title: string; color: string; text: string }> = {
  success: {
    title: 'Payment successful!',
    color: 'success.main',
    text: 'We have received your payment and your order is confirmed. We will notify you as soon as it ships.',
  },
  failed: {
    title: 'Payment failed',
    color: 'error.main',
    text: 'Your bank or payment provider declined this attempt. No money was deducted. Your order is still reserved for a short while — you can retry the payment.',
  },
  cancelled: {
    title: 'Payment cancelled',
    color: 'warning.main',
    text: 'The payment window was closed before the transaction completed. Your order is still pending while the reservation is active.',
  },
};

export default function PaymentResultPage() {
  const [searchParams] = useSearchParams();
  const orderIdRaw = searchParams.get('orderId');
  const orderId = orderIdRaw && /^\d+$/.test(orderIdRaw) ? Number(orderIdRaw) : null;
  const rawStatus = searchParams.get('status');
  const outcome: Outcome = rawStatus === 'success' || rawStatus === 'failed' || rawStatus === 'cancelled' ? rawStatus : 'failed';

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.detail(orderId as number),
    enabled: orderId != null,
  });
  const order = orderQuery.data;
  const copy = COPY[outcome];
  const Icon = outcome === 'success' ? CheckCircleRoundedIcon : outcome === 'cancelled' ? CancelRoundedIcon : ErrorRoundedIcon;

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Paper sx={{ p: { xs: 3, md: 5 }, textAlign: 'center', borderRadius: 4 }}>
        <Icon sx={{ fontSize: 76, color: copy.color, mb: 1 }} />
        <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
          {copy.title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 560, mx: 'auto' }}>
          {copy.text}
        </Typography>

        {orderQuery.isLoading && orderId != null && (
          <Box sx={{ mt: 3 }}>
            <LoadingState label="Fetching order details…" minHeight={80} />
          </Box>
        )}

        {order && (
          <Paper variant="outlined" sx={{ mt: 3.5, p: 2.5, textAlign: 'left', borderRadius: 3, bgcolor: 'subtle' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 1.5 }}>
              <Box>
                <Typography variant="caption" color="text.secondary">Order number</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{order.orderNumber}</Typography>
              </Box>
              <Stack direction="row" spacing={1}>
                <StatusChip status={order.paymentStatus} />
                <StatusChip status={order.status} />
              </Stack>
            </Box>
            <Divider sx={{ mb: 1.5 }} />
            <Stack spacing={1}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">Order total</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatMoney(order.grandTotal)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">Payment method</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{order.paymentMethod.replace('_', ' ')}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                <Typography variant="body2" color="text.secondary">Placed on</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatDateTime(order.placedAt)}</Typography>
              </Box>
              {order.estimatedDeliveryDate && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Typography variant="body2" color="text.secondary">Expected delivery</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{order.estimatedDeliveryDate}</Typography>
                </Box>
              )}
            </Stack>
          </Paper>
        )}

        {outcome === 'success' ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ mt: 3.5 }}>
            <Button component={RouterLink} to={order ? `/account/orders/${order.id}` : '/account/orders'} variant="contained" size="large">
              View order details
            </Button>
            <Button component={RouterLink} to={order ? `/account/orders/${order.id}/track` : '/account/orders'} variant="outlined" size="large">
              Track order
            </Button>
            <Button component={RouterLink} to="/products" color="inherit" size="large">
              Continue shopping
            </Button>
          </Stack>
        ) : (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center" sx={{ mt: 3.5 }}>
            {order?.canPayNow && (
              <Button component={RouterLink} to={`/payment?orderId=${order.id}`} variant="contained" size="large">
                Retry payment
              </Button>
            )}
            <Button component={RouterLink} to={order ? `/account/orders/${order.id}` : '/account/orders'} variant={order?.canPayNow ? 'outlined' : 'contained'} size="large">
              View order
            </Button>
            <Button component={RouterLink} to="/products" color="inherit" size="large">
              Continue shopping
            </Button>
          </Stack>
        )}
      </Paper>
    </Container>
  );
}
