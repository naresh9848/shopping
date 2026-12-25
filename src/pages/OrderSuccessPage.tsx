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
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { orderApi } from '@/api/endpoints';
import { formatDate, formatMoney } from '@/lib/format';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';

export default function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const orderIdRaw = searchParams.get('orderId');
  const orderId = orderIdRaw && /^\d+$/.test(orderIdRaw) ? Number(orderIdRaw) : null;

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.detail(orderId as number),
    enabled: orderId != null,
  });
  const order = orderQuery.data;

  if (orderId == null) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <ErrorState title="Missing order" message="We couldn't find which order to show." />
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
        <LoadingState label="Confirming your order…" />
      </Container>
    );
  }

  if (orderQuery.isError || !order) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <ErrorState title="Order not found" message="We couldn't load this order." />
        <Box sx={{ textAlign: 'center' }}>
          <Button component={RouterLink} to="/account/orders" variant="contained">
            Go to my orders
          </Button>
        </Box>
      </Container>
    );
  }

  const isCod = order.paymentMethod === 'COD';
  const address = order.shippingAddress;

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Paper sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, textAlign: 'center' }}>
        <CheckCircleRoundedIcon sx={{ fontSize: 78, color: 'success.main', mb: 1 }} />
        <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
          Thank you for your order!
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Order <strong>{order.orderNumber}</strong> has been placed successfully.
          {isCod
            ? ` Please keep ${formatMoney(order.grandTotal)} ready to pay on delivery.`
            : ' Your payment is confirmed and we are getting your order ready.'}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' },
            mt: 3.5,
            textAlign: 'left',
          }}
        >
          <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <LocalShippingOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                Delivery estimate
              </Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {order.estimatedDeliveryDate
                ? `Expected by ${formatDate(order.estimatedDeliveryDate)}`
                : 'We will share the delivery estimate shortly.'}
            </Typography>
            {order.shippingMethodName && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                via {order.shippingMethodName}
              </Typography>
            )}
          </Paper>

          <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 3 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
              Shipping to
            </Typography>
            {address ? (
              <Typography variant="body2" color="text.secondary">
                <strong>{address.fullName}</strong>
                <br />
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ''}
                <br />
                {address.city}, {address.state} {address.postalCode}
                <br />
                Phone: {address.phone}
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Address on file
              </Typography>
            )}
          </Paper>
        </Box>

        <Divider sx={{ my: 3 }} />

        <Stack direction="row" justifyContent="space-between" sx={{ maxWidth: 360, mx: 'auto', mb: 3 }}>
          <Typography color="text.secondary">Total ({order.items.reduce((sum, item) => sum + item.quantity, 0)} items)</Typography>
          <Typography sx={{ fontWeight: 800 }}>{formatMoney(order.grandTotal)}</Typography>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
          <Button component={RouterLink} to={`/account/orders/${order.id}`} variant="contained" size="large">
            View order details
          </Button>
          <Button component={RouterLink} to={`/account/orders/${order.id}/track`} variant="outlined" size="large">
            Track order
          </Button>
          <Button component={RouterLink} to="/products" color="inherit" size="large">
            Continue shopping
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
