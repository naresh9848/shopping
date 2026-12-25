import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import { adminApi } from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { formatDate, formatMoney, formatPrice, humanize, statusColor } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';

function KpiCard({
  label,
  value,
  hint,
  icon,
  color = 'primary',
}: {
  label: string;
  value: string;
  hint?: string;
  icon: React.ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
}) {
  return (
    <Paper sx={{ p: 2.25, display: 'flex', gap: 1.75, alignItems: 'flex-start', height: '100%' }}>
      <Box
        sx={{
          width: 42,
          height: 42,
          borderRadius: 2.5,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
          bgcolor: `${color}.main`,
          color: `${color}.contrastText`,
          opacity: 0.92,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }}>
          {label}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.25 }} noWrap>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
            {hint}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const query = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: adminApi.dashboard, refetchInterval: 120_000 });
  const data = query.data;

  const header = (
    <AdminPageHeader
      title={`Welcome back, ${user?.fullName?.split(' ')[0] ?? 'there'}`}
      subtitle="Here is how VV Boutique is performing right now."
      actions={
        <>
          <Button
            component={RouterLink}
            to="/admin/analytics"
            variant="outlined"
            size="small"
            startIcon={<InsightsOutlinedIcon />}
          >
            Website analytics
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
          >
            {query.isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
        </>
      }
    />
  );

  if (query.isLoading) {
    return (
      <>
        {header}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, mb: 3 }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={92} sx={{ borderRadius: 3 }} />
          ))}
        </Box>
        <Skeleton variant="rounded" height={280} sx={{ borderRadius: 3 }} />
      </>
    );
  }

  if (query.isError || !data) {
    return (
      <>
        {header}
        <ErrorState
          title="Dashboard unavailable"
          message={getErrorMessage(query.error, "We couldn't load the dashboard stats.")}
          onRetry={() => void query.refetch()}
        />
      </>
    );
  }

  const dailyMax = Math.max(1, ...data.dailySales.map((d) => d.revenue));
  const monthlyMax = Math.max(1, ...data.monthlyRevenue.map((d) => d.revenue));
  const statusCounts = Object.entries(data.ordersByStatus ?? {});

  return (
    <>
      {header}

      {data.lowStockProducts > 0 && (
        <Alert
          severity="warning"
          icon={<WarningAmberIcon />}
          sx={{ mb: 2.5 }}
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/admin/inventory?lowStockOnly=true">
              View inventory
            </Button>
          }
        >
          {data.lowStockProducts} product{data.lowStockProducts === 1 ? ' is' : 's are'} running low on stock.
        </Alert>
      )}

      {/* Primary KPIs */}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, mb: 3 }}>
        <KpiCard
          label="Net revenue"
          value={formatPrice(data.netRevenue)}
          hint={`Gross ${formatPrice(data.totalRevenue)} · Refunds ${formatPrice(data.totalRefunds)}`}
          icon={<CurrencyRupeeIcon />}
          color="success"
        />
        <KpiCard
          label="Revenue today"
          value={formatPrice(data.todayRevenue)}
          hint={`This month ${formatPrice(data.monthRevenue)}`}
          icon={<TrendingUpIcon />}
          color="primary"
        />
        <KpiCard
          label="Total orders"
          value={String(data.totalOrders)}
          hint={`${data.pendingOrders} pending · ${data.deliveredOrders} delivered · ${data.cancelledOrders} cancelled`}
          icon={<ShoppingBagOutlinedIcon />}
          color="info"
        />
        <KpiCard
          label="Customers"
          value={String(data.totalCustomers)}
          hint="Registered accounts"
          icon={<PeopleOutlineIcon />}
          color="secondary"
        />
        <KpiCard
          label="Products"
          value={String(data.totalProducts)}
          hint={`${data.totalAvailableUnits} units available`}
          icon={<Inventory2OutlinedIcon />}
          color="primary"
        />
        <KpiCard
          label="Low stock alerts"
          value={String(data.lowStockProducts)}
          hint="At or below threshold"
          icon={<WarningAmberIcon />}
          color={data.lowStockProducts > 0 ? 'warning' : 'success'}
        />
        <KpiCard
          label="Average order value"
          value={data.totalOrders > 0 ? formatPrice(data.totalRevenue / data.totalOrders) : formatPrice(0)}
          hint="Gross revenue ÷ orders"
          icon={<TrendingUpIcon />}
          color="info"
        />
        <KpiCard
          label="Delivered orders"
          value={String(data.deliveredOrders)}
          hint={`${data.cancelledOrders} cancelled`}
          icon={<ShoppingBagOutlinedIcon />}
          color="success"
        />
      </Box>

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.35fr) minmax(0, 0.65fr)' }, alignItems: 'start', mb: 2.5 }}>
        {/* Daily sales */}
        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, mb: 2 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Revenue trend
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Last {data.dailySales.length} days
              </Typography>
            </Box>
            <Button
              component={RouterLink}
              to="/admin/reports"
              size="small"
              endIcon={<ArrowForwardIcon fontSize="small" />}
              sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              Full report
            </Button>
          </Box>
          {data.dailySales.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
              No sales data yet.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: 0.5, sm: 1 }, height: 190, pt: 1 }}>
              {data.dailySales.map((point, index) => {
                const heightPct = Math.max(2, Math.round((point.revenue / dailyMax) * 100));
                return (
                  <Tooltip
                    key={point.date}
                    title={`${formatDate(point.date)} · ${point.orders} order${point.orders === 1 ? '' : 's'} · ${formatMoney(point.revenue)}`}
                  >
                    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, height: '100%', justifyContent: 'flex-end', cursor: 'default' }}>
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 34,
                          height: `${heightPct}%`,
                          borderRadius: '6px 6px 2px 2px',
                          background: point.revenue > 0 ? 'linear-gradient(180deg,#6366f1,#4f46e5)' : 'divider',
                          transition: 'height 200ms ease',
                        }}
                      />
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{
                          fontSize: '0.65rem',
                          display: { xs: index % 2 === 0 ? 'block' : 'none', sm: 'block' },
                        }}
                      >
                        {new Date(point.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </Typography>
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          )}
        </Paper>

        {/* Orders by status */}
        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>
            Orders by status
          </Typography>
          {statusCounts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
              No orders yet.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {statusCounts.map(([status, count]) => (
                <Box key={status} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                  <Chip label={humanize(status)} size="small" color={statusColor(status)} variant="outlined" sx={{ fontWeight: 600 }} />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{count}</Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>
      </Box>

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, alignItems: 'start', mb: 2.5 }}>
        {/* Monthly revenue */}
        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>
            Monthly revenue
          </Typography>
          {data.monthlyRevenue.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
              No monthly data yet.
            </Typography>
          ) : (
            <Stack spacing={1.5}>
              {data.monthlyRevenue.map((row) => (
                <Box key={row.month}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.month}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatMoney(row.revenue)} · {row.orders} orders
                    </Typography>
                  </Box>
                  <Box sx={{ height: 8, borderRadius: 99, bgcolor: 'mutedSurface', overflow: 'hidden' }}>
                    <Box
                      sx={{
                        height: '100%',
                        width: `${Math.max(3, Math.round((row.revenue / monthlyMax) * 100))}%`,
                        borderRadius: 99,
                        background: 'linear-gradient(90deg,#4f46e5,#8b5cf6)',
                      }}
                    />
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>

        {/* Top products */}
        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>
            Top selling products
          </Typography>
          {data.topProducts.length === 0 ? (
            <EmptyState title="No sales yet" description="Top products will appear here after your first orders." />
          ) : (
            <Stack spacing={1.5} divider={<Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }} />}>
              {data.topProducts.map((product, index) => (
                <Box key={product.productId} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ width: 22, color: 'text.secondary', fontWeight: 800 }}>
                    #{index + 1}
                  </Typography>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {product.productName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {product.unitsSold} unit{product.unitsSold === 1 ? '' : 's'} sold
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatPrice(product.revenue)}</Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>
      </Box>

      {/* Recent orders */}
      <Paper sx={{ p: 2.5, minWidth: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
            Recent orders
          </Typography>
          <Button
            component={RouterLink}
            to="/admin/orders"
            size="small"
            endIcon={<ArrowForwardIcon fontSize="small" />}
            sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            View all orders
          </Button>
        </Box>
        {data.recentOrders.length === 0 ? (
          <EmptyState title="No orders yet" description="New orders will show up here as customers check out." />
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', minWidth: 640, '& th': { textAlign: 'left', typography: 'caption', color: 'text.secondary', fontWeight: 700, px: 1.25, pb: 1, borderBottom: '1px solid', borderColor: 'divider', textTransform: 'uppercase', letterSpacing: '0.04em' }, '& td': { px: 1.25, py: 1.35, borderBottom: '1px solid', borderColor: 'divider', typography: 'body2' }, '& tr:last-of-type td': { borderBottom: 'none' } }}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Items</th>
                  <th>Placed</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                        <Box
                          component="img"
                          src={resolveImageUrl(order.firstItemImage)}
                          alt=""
                          sx={{ width: 36, height: 36, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface' }}
                        />
                        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                          {order.orderNumber}
                        </Typography>
                      </Box>
                    </td>
                    <td>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 180 }} color="text.secondary">
                        {order.firstItemName ?? '—'}{order.totalItems > 1 ? ` +${order.totalItems - 1}` : ''}
                      </Typography>
                    </td>
                    <td color="text.secondary">{formatDate(order.placedAt)}</td>
                    <td>
                      <Chip label={humanize(order.paymentMethod)} size="small" variant="outlined" sx={{ height: 22 }} />
                    </td>
                    <td style={{ fontWeight: 700 }}>{formatMoney(order.grandTotal)}</td>
                    <td>
                      <Chip label={humanize(order.status)} size="small" color={statusColor(order.status)} sx={{ height: 22, fontWeight: 600 }} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <IconButton size="small" component={RouterLink} to={`/admin/orders/${order.id}`} aria-label={`Open order ${order.orderNumber}`}>
                        <ArrowForwardIcon fontSize="small" />
                      </IconButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Box>
          </Box>
        )}
      </Paper>
    </>
  );
}
