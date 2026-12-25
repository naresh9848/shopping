import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { orderApi } from '@/api/endpoints';
import { formatDate, formatMoney, humanize } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import StatusChip from '@/components/common/StatusChip';
import PaginationBar from '@/components/common/PaginationBar';
import AccountPageHeading from '@/components/account/AccountPageHeading';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';

const STATUS_TABS: { value: string; label: string }[] = [
  { value: '', label: 'All orders' },
  { value: 'PENDING', label: 'Payment pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'RETURN_REQUESTED', label: 'Return requested' },
];

const PAGE_SIZE = 5;

export default function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

  const orders = useQuery({
    queryKey: ['orders', { status, page, size: PAGE_SIZE }],
    queryFn: () => orderApi.list({ status: status || undefined, page, size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const setStatus = (next: string) => {
    const params = new URLSearchParams();
    if (next) params.set('status', next);
    setSearchParams(params, { replace: true });
  };

  const setPage = (next: number) => {
    const params = new URLSearchParams(searchParams);
    if (next > 0) params.set('page', String(next));
    else params.delete('page');
    setSearchParams(params, { replace: true });
  };

  return (
    <Box>
      <AccountPageHeading
        icon={<ReceiptLongOutlinedIcon />}
        title="My orders"
        subtitle="View, track, cancel or return your orders."
      />

      <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2.5, flexWrap: 'wrap' }}>
        {STATUS_TABS.map((tab) => (
          <Chip
            key={tab.value || 'all'}
            label={tab.label}
            clickable
            color={status === tab.value ? 'primary' : 'default'}
            variant={status === tab.value ? 'filled' : 'outlined'}
            onClick={() => setStatus(tab.value)}
            sx={{ flexShrink: 0 }}
          />
        ))}
      </Stack>

      {orders.isLoading ? (
        <Stack spacing={2}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={128} sx={{ borderRadius: 3 }} />
          ))}
        </Stack>
      ) : orders.isError ? (
        <ErrorState message="We couldn't load your orders." onRetry={() => void orders.refetch()} />
      ) : (orders.data?.content.length ?? 0) === 0 ? (
        <EmptyState
          icon={<ReceiptLongOutlinedIcon />}
          title={status ? 'No orders with this status' : 'You have no orders yet'}
          description={
            status
              ? 'Try a different status filter, or view all your orders.'
              : 'When you place an order, it will appear here with live tracking and invoice details.'
          }
          actionLabel={status ? 'View all orders' : 'Start shopping'}
          onAction={() => (status ? setStatus('') : navigate('/products'))}
        />
      ) : (
        <>
          <Stack spacing={2}>
            {orders.data?.content.map((order) => (
              <Paper
                key={order.id}
                data-testid="order-card"
                component={RouterLink}
                to={`/account/orders/${order.id}`}
                sx={{
                  p: { xs: 1.75, sm: 2.25 },
                  display: 'flex',
                  gap: 2,
                  alignItems: 'center',
                  flexWrap: { xs: 'wrap', sm: 'nowrap' },
                  textDecoration: 'none',
                  color: 'inherit',
                  borderRadius: 3.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'box-shadow 150ms ease, transform 150ms ease, border-color 150ms ease',
                  '&:hover': { boxShadow: '0 20px 40px -30px rgba(79,70,229,0.55)', borderColor: 'rgba(79,70,229,0.35)', transform: 'translateY(-1px)' },
                }}
              >
                <Box
                  component="img"
                  src={resolveImageUrl(order.firstItemImage)}
                  alt={order.firstItemName ?? 'Order item'}
                  sx={{ width: 84, height: 84, borderRadius: 2.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }}
                />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {order.orderNumber}
                    </Typography>
                    <StatusChip status={order.status} />
                    <StatusChip status={order.paymentStatus} variant="outlined" />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }} noWrap>
                    {order.firstItemName ?? 'Items in this order'}
                    {order.totalItems > 1 ? ` and ${order.totalItems - 1} more` : ''}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Placed on {formatDate(order.placedAt)} · {order.totalItems} item{order.totalItems === 1 ? '' : 's'} ·{' '}
                    {humanize(order.paymentMethod)}
                    {order.estimatedDeliveryDate ? ` · Delivery by ${formatDate(order.estimatedDeliveryDate)}` : ''}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, flexShrink: 0 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Order total
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {formatMoney(order.grandTotal)}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} flexShrink={0}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/account/orders/${order.id}`);
                    }}
                  >
                    Details
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<LocalShippingOutlinedIcon fontSize="small" />}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/account/orders/${order.id}/track`);
                    }}
                  >
                    Track
                  </Button>
                </Stack>
              </Paper>
            ))}
          </Stack>
          <PaginationBar
            page={orders.data?.page ?? 0}
            totalPages={orders.data?.totalPages ?? 0}
            totalElements={orders.data?.totalElements}
            onChange={setPage}
          />
        </>
      )}
    </Box>
  );
}
