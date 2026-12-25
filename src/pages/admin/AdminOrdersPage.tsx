import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { adminApi } from '@/api/endpoints';
import { formatDate, formatMoney, humanize, statusColor } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';

const PAGE_SIZE = 15;

const ORDER_STATUSES = [
  'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED',
  'CANCELLED', 'RETURN_REQUESTED', 'RETURNED', 'REFUNDED',
];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED'];

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const status = searchParams.get('status') ?? '';
  const paymentStatus = searchParams.get('paymentStatus') ?? '';
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

  const update = (mutate: (params: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const orders = useQuery({
    queryKey: ['admin', 'orders', { q, status, paymentStatus, from, to, page }],
    queryFn: () =>
      adminApi.orders({
        q: q.trim() || undefined,
        status: status || undefined,
        paymentStatus: paymentStatus || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const hasFilters = !!(q || status || paymentStatus || from || to);

  return (
    <>
      <AdminPageHeader title="Orders" subtitle="Search, inspect and manage customer orders across the store." />

      <Paper sx={{ p: 2, mb: 2.5 }}>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr) auto' }, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search order number, customer email, phone…"
            value={q}
            onChange={(e) => update((p) => { if (e.target.value) p.set('q', e.target.value); else p.delete('q'); })}
            slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search orders' } }}
          />
          <FormControl size="small">
            <InputLabel id="admin-orders-status">Order status</InputLabel>
            <Select
              labelId="admin-orders-status"
              label="Order status"
              value={status}
              onChange={(e) => update((p) => { if (e.target.value) p.set('status', e.target.value); else p.delete('status'); })}
            >
              <MenuItem value="">All statuses</MenuItem>
              {ORDER_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel id="admin-orders-payment">Payment</InputLabel>
            <Select
              labelId="admin-orders-payment"
              label="Payment"
              value={paymentStatus}
              onChange={(e) => update((p) => { if (e.target.value) p.set('paymentStatus', e.target.value); else p.delete('paymentStatus'); })}
            >
              <MenuItem value="">All payments</MenuItem>
              {PAYMENT_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="From"
            type="date"
            value={from}
            onChange={(e) => update((p) => { if (e.target.value) p.set('from', e.target.value); else p.delete('from'); })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            size="small"
            label="To"
            type="date"
            value={to}
            onChange={(e) => update((p) => { if (e.target.value) p.set('to', e.target.value); else p.delete('to'); })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <Button
            variant="outlined"
            size="small"
            disabled={!hasFilters}
            onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
          >
            Reset
          </Button>
        </Box>
        {hasFilters && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>
            {status && <Chip size="small" label={`Status: ${humanize(status)}`} onDelete={() => update((p) => p.delete('status'))} />}
            {paymentStatus && <Chip size="small" label={`Payment: ${humanize(paymentStatus)}`} onDelete={() => update((p) => p.delete('paymentStatus'))} />}
            {from && <Chip size="small" label={`From ${from}`} onDelete={() => update((p) => p.delete('from'))} />}
            {to && <Chip size="small" label={`To ${to}`} onDelete={() => update((p) => p.delete('to'))} />}
          </Stack>
        )}
      </Paper>

      {orders.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="rounded" height={62} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : orders.isError ? (
        <ErrorState message="We couldn't load orders." onRetry={() => void orders.refetch()} />
      ) : (orders.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            title="No orders found"
            description={hasFilters ? 'Try adjusting or clearing your filters.' : 'Orders will appear here as soon as customers start buying.'}
            actionLabel={hasFilters ? 'Clear filters' : undefined}
            onAction={hasFilters ? () => setSearchParams(new URLSearchParams(), { replace: true }) : undefined}
          />
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" sx={{ minWidth: 920 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                  <TableCell>Order</TableCell>
                  <TableCell>Items</TableCell>
                  <TableCell>Placed</TableCell>
                  <TableCell>Payment</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell>Order status</TableCell>
                  <TableCell>Payment status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.data?.content.map((order) => (
                  <TableRow key={order.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                        <Box
                          component="img"
                          src={resolveImageUrl(order.firstItemImage)}
                          alt=""
                          sx={{ width: 38, height: 38, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }}
                        />
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{order.orderNumber}</Typography>
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 190 }}>
                            {order.firstItemName ?? '—'}{order.totalItems > 1 ? ` +${order.totalItems - 1} more` : ''}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>{order.totalItems}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(order.placedAt)}</TableCell>
                    <TableCell><Chip size="small" label={humanize(order.paymentMethod)} variant="outlined" sx={{ height: 22 }} /></TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatMoney(order.grandTotal)}</TableCell>
                    <TableCell><Chip size="small" label={humanize(order.status)} color={statusColor(order.status)} sx={{ height: 22, fontWeight: 600 }} /></TableCell>
                    <TableCell><Chip size="small" label={humanize(order.paymentStatus)} color={statusColor(order.paymentStatus)} variant="outlined" sx={{ height: 22 }} /></TableCell>
                    <TableCell align="right">
                      <Button
                        component={RouterLink}
                        to={`/admin/orders/${order.id}`}
                        size="small"
                        variant="outlined"
                        startIcon={<VisibilityOutlinedIcon fontSize="small" />}
                      >
                        Manage
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            page={orders.data?.page ?? 0}
            totalPages={orders.data?.totalPages ?? 0}
            totalElements={orders.data?.totalElements}
            onChange={(nextPage) => update((p) => { if (nextPage > 0) p.set('page', String(nextPage)); else p.delete('page'); }, false)}
          />
        </>
      )}
    </>
  );
}
