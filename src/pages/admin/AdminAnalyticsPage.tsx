import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import AddShoppingCartOutlinedIcon from '@mui/icons-material/AddShoppingCartOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { adminApi } from '@/api/endpoints';
import { getErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import type { AnalyticsOverviewResponse } from '@/types/api';

const numberFormatter = new Intl.NumberFormat('en-IN');
const formatCount = (value: number) => numberFormatter.format(value ?? 0);
const formatPercent = (value: number) => `${(value ?? 0).toFixed(1)}%`;

const FUNNEL_BARS = [
  'linear-gradient(90deg,#6366f1,#4f46e5)',
  'linear-gradient(90deg,#f59e0b,#d97706)',
  'linear-gradient(90deg,#10b981,#059669)',
];

function MetricCard({
  label,
  value,
  hint,
  icon,
  color = 'primary',
}: {
  label: string;
  value: string;
  hint: string;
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
        <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.25 }} noWrap>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          {hint}
        </Typography>
      </Box>
    </Paper>
  );
}

function FunnelPanel({ data }: { data: AnalyticsOverviewResponse }) {
  const max = Math.max(1, ...data.funnel.map((step) => step.count));
  return (
    <Paper sx={{ p: 2.5, minWidth: 0, height: '100%' }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
        Visitor funnel
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2.5 }}>
        Visitors → added a product to cart → placed an order · last {data.days} days
      </Typography>
      {data.funnel.every((step) => step.count === 0) ? (
        <EmptyState
          title="No funnel activity yet"
          description="Visitors, add-to-cart shoppers and ordering customers will show up here."
        />
      ) : (
        <Stack spacing={2.25}>
          {data.funnel.map((step, index) => {
            const width = step.count > 0 ? Math.max(2, Math.round((step.count / max) * 100)) : 0;
            return (
              <Box key={step.key}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, mb: 0.75 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {step.label}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 800 }}>
                    {formatCount(step.count)}
                  </Typography>
                </Box>
                <Box sx={{ height: 12, borderRadius: 99, bgcolor: 'mutedSurface', overflow: 'hidden' }}>
                  <Box
                    sx={{
                      height: '100%',
                      width: `${width}%`,
                      borderRadius: 99,
                      background: FUNNEL_BARS[index] ?? FUNNEL_BARS[0],
                      transition: 'width 250ms ease',
                    }}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {index === 0
                    ? `${formatPercent(step.conversionFromVisitors)} of unique visitors in this period`
                    : `${formatPercent(step.conversionFromVisitors)} of visitors · ${formatPercent(step.conversionFromPrevious)} from ${data.funnel[index - 1]?.label.toLowerCase() ?? 'previous step'}`}
                </Typography>
              </Box>
            );
          })}
        </Stack>
      )}
      <Box
        sx={{
          display: 'grid',
          gap: 1,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' },
          mt: 2.75,
          pt: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">Visitor → cart</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{formatPercent(data.visitorToCartRate)}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">Cart → order</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{formatPercent(data.cartToOrderRate)}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">Visitor → order</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{formatPercent(data.visitorToOrderRate)}</Typography>
        </Box>
      </Box>
    </Paper>
  );
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState(30);
  const query = useQuery({
    queryKey: ['admin', 'analytics', days],
    queryFn: () => adminApi.analytics({ days }),
    refetchInterval: 60_000,
  });
  const data = query.data;

  const header = (
    <AdminPageHeader
      title="Website analytics"
      subtitle="See how many visitors came to the store, how many added products to their cart, and how many customers ordered."
      actions={
        <>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={days}
            onChange={(_, value: number | null) => {
              if (value) setDays(value);
            }}
            aria-label="Analytics date range"
          >
            <ToggleButton value={7}>7 days</ToggleButton>
            <ToggleButton value={30}>30 days</ToggleButton>
            <ToggleButton value={90}>90 days</ToggleButton>
          </ToggleButtonGroup>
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
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={112} sx={{ borderRadius: 3 }} />
          ))}
        </Box>
        <Skeleton variant="rounded" height={300} sx={{ borderRadius: 3 }} />
      </>
    );
  }

  if (query.isError || !data) {
    return (
      <>
        {header}
        <ErrorState
          title="Analytics unavailable"
          message={getErrorMessage(query.error, "We couldn't load the website analytics.")}
          onRetry={() => void query.refetch()}
        />
      </>
    );
  }

  const maxPageViews = Math.max(1, ...data.daily.map((point) => point.pageViews));
  const labelStep = data.days > 60 ? 15 : data.days > 14 ? 5 : 1;
  const hasTraffic = data.pageViewsInRange > 0;
  const hasAnyActivity =
    data.pageViewsInRange > 0 || data.addToCartEventsInRange > 0 || data.ordersInRange > 0;

  return (
    <>
      {header}

      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
          mb: 2.5,
        }}
      >
        <MetricCard
          label="Total visitors"
          value={formatCount(data.totalVisitors)}
          hint={`${formatCount(data.visitorsInRange)} in last ${data.days} days · ${formatCount(data.todayVisitors)} today`}
          icon={<PeopleAltOutlinedIcon />}
          color="primary"
        />
        <MetricCard
          label="Added product to cart"
          value={formatCount(data.shoppersAddedToCart)}
          hint={`${formatCount(data.addToCartEvents)} add actions · ${formatCount(data.customersAddedToCart)} signed-in, ${formatCount(data.guestsAddedToCart)} guests`}
          icon={<AddShoppingCartOutlinedIcon />}
          color="info"
        />
        <MetricCard
          label="Customers who ordered"
          value={formatCount(data.customersOrdered)}
          hint={`${formatCount(data.ordersInRange)} orders in last ${data.days} days · ${formatCount(data.repeatCustomers)} repeat customers`}
          icon={<ShoppingBagOutlinedIcon />}
          color="success"
        />
        <MetricCard
          label="Visitor → order conversion"
          value={formatPercent(data.visitorToOrderRate)}
          hint={`Last ${data.days} days · ${formatCount(data.pageViewsInRange)} page views by ${formatCount(data.visitorsInRange)} visitors`}
          icon={<TrendingUpIcon />}
          color="warning"
        />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 0.9fr) minmax(0, 1.1fr)' },
          alignItems: 'stretch',
          mb: 2.5,
        }}
      >
        <FunnelPanel data={data} />

        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, mb: 2 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Daily page views
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {formatDate(data.from)} – {formatDate(data.to)} · {formatCount(data.pageViewsInRange)} page views by{' '}
                {formatCount(data.visitorsInRange)} unique visitors
              </Typography>
            </Box>
          </Box>
          {!hasTraffic ? (
            <EmptyState
              title="No visits tracked in this period"
              description="Open the storefront in a browser and page views will appear here immediately."
            />
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: { xs: 0.4, sm: 0.75 }, height: 205, pt: 1 }}>
              {data.daily.map((point, index) => {
                const heightPct = point.pageViews > 0
                  ? Math.max(2, Math.round((point.pageViews / maxPageViews) * 100))
                  : 0;
                return (
                  <Tooltip
                    key={point.date}
                    title={`${formatDate(point.date)} · ${formatCount(point.visitors)} visitors · ${formatCount(point.pageViews)} page views · ${formatCount(point.addToCartActions)} add-to-cart · ${formatCount(point.orders)} orders`}
                  >
                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 0.5,
                        height: '100%',
                        justifyContent: 'flex-end',
                        cursor: 'default',
                      }}
                    >
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 34,
                          height: `${heightPct}%`,
                          minHeight: point.pageViews > 0 ? 3 : 1,
                          borderRadius: '6px 6px 2px 2px',
                          background: point.pageViews > 0
                            ? 'linear-gradient(180deg,#6366f1,#4f46e5)'
                            : 'divider',
                          transition: 'height 200ms ease',
                        }}
                      />
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{
                          fontSize: '0.65rem',
                          display: index % labelStep === 0 || index === data.daily.length - 1 ? 'block' : 'none',
                        }}
                      >
                        {new Date(`${point.date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </Typography>
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          )}
        </Paper>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' },
          alignItems: 'start',
          mb: 2.5,
        }}
      >
        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
            Most visited pages
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            Last {data.days} days
          </Typography>
          {data.topPages.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No page views tracked in this period yet.
            </Typography>
          ) : (
            <Stack spacing={1.5} divider={<Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }} />}>
              {data.topPages.map((page, index) => (
                <Box key={page.path} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ width: 24, color: 'text.secondary', fontWeight: 800 }}>
                    #{index + 1}
                  </Typography>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }} noWrap title={page.path}>
                      {page.path}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatCount(page.uniqueVisitors)} unique visitor{page.uniqueVisitors === 1 ? '' : 's'}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatCount(page.views)} view{page.views === 1 ? '' : 's'}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>

        <Paper sx={{ p: 2.5, minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
            Most added-to-cart products
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
            Last {data.days} days
          </Typography>
          {data.topAddedProducts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No add-to-cart activity in this period yet.
            </Typography>
          ) : (
            <Stack spacing={1.5} divider={<Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }} />}>
              {data.topAddedProducts.map((product, index) => (
                <Box key={`${product.productId ?? 'deleted'}-${product.productName}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ width: 24, color: 'text.secondary', fontWeight: 800 }}>
                    #{index + 1}
                  </Typography>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {product.productName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatCount(product.units)} unit{product.units === 1 ? '' : 's'} · {formatCount(product.uniqueShoppers)} shopper{product.uniqueShoppers === 1 ? '' : 's'}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatCount(product.addToCartActions)} add{product.addToCartActions === 1 ? '' : 's'}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>
      </Box>

      <Paper sx={{ p: 2.5, minWidth: 0 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, mb: 2, flexWrap: 'wrap' }}>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              Daily breakdown
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Visitors, page views, add-to-cart actions and orders for every day in the selected period.
            </Typography>
          </Box>
        </Box>
        {!hasAnyActivity ? (
          <EmptyState
            title="No activity in this period"
            description="Try a longer date range or check back after visitors start browsing the storefront."
          />
        ) : (
          <TableContainer sx={{ maxHeight: 440 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, typography: 'caption', color: 'text.secondary', textTransform: 'uppercase' } }}>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Visitors</TableCell>
                  <TableCell align="right">Page views</TableCell>
                  <TableCell align="right">Add to cart</TableCell>
                  <TableCell align="right">Shoppers added</TableCell>
                  <TableCell align="right">Orders</TableCell>
                  <TableCell align="right">Customers ordered</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {[...data.daily].reverse().map((point) => (
                  <TableRow key={point.date} hover>
                    <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatDate(point.date)}</TableCell>
                    <TableCell align="right">{formatCount(point.visitors)}</TableCell>
                    <TableCell align="right">{formatCount(point.pageViews)}</TableCell>
                    <TableCell align="right">{formatCount(point.addToCartActions)}</TableCell>
                    <TableCell align="right">{formatCount(point.shoppersAddedToCart)}</TableCell>
                    <TableCell align="right">{formatCount(point.orders)}</TableCell>
                    <TableCell align="right">{formatCount(point.customersOrdered)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
        Unique visitors are counted per browser/device. Page views count each storefront page opened, and staff
        workspaces (/admin, /delivery) are excluded. Historical add-to-cart activity is inferred from existing open
        carts and order items; live visitor tracking starts from when this feature was enabled.
      </Typography>
    </>
  );
}
