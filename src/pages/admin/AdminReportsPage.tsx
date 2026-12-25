import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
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
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatMoney, formatPrice, humanize } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';

function isoDate(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function defaultRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { from: isoDate(from), to: isoDate(to) };
}

type GroupBy = 'day' | 'week' | 'month';

export default function AdminReportsPage() {
  const { notify } = useToast();
  const initial = defaultRange();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [groupBy, setGroupBy] = useState<GroupBy>('day');
  const [applied, setApplied] = useState({ from: initial.from, to: initial.to, groupBy: 'day' as GroupBy });
  const [exporting, setExporting] = useState(false);
  const [rangeError, setRangeError] = useState<string | null>(null);

  const report = useQuery({
    queryKey: ['admin', 'sales-report', applied],
    queryFn: () => adminApi.salesReport(applied),
  });

  const apply = () => {
    if (!from || !to) {
      setRangeError('Choose both a start and end date.');
      return;
    }
    if (from > to) {
      setRangeError('The start date must be on or before the end date.');
      return;
    }
    setRangeError(null);
    setApplied({ from, to, groupBy });
  };

  const quickRange = (days: number) => {
    const end = new Date();
    const start = new Date(end.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
    const nextFrom = isoDate(start);
    const nextTo = isoDate(end);
    setFrom(nextFrom);
    setTo(nextTo);
    setRangeError(null);
    setApplied({ from: nextFrom, to: nextTo, groupBy });
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await adminApi.exportSalesReport(applied);
      notify('Sales report downloaded', 'success');
    } catch (err) {
      notify(getErrorMessage(err, 'Could not export the report'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const data = report.data;
  const maxRowRevenue = Math.max(1, ...(data?.rows.map((row) => row.revenue) ?? [0]));

  return (
    <>
      <AdminPageHeader
        title="Sales reports"
        subtitle="Analyse revenue, order volume and best-selling products over any period."
        actions={
          <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={() => void exportCsv()} disabled={exporting}>
            {exporting ? 'Preparing…' : 'Export CSV'}
          </Button>
        }
      />

      <Paper sx={{ p: 2, mb: 2.5 }}>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr) auto' }, alignItems: 'center' }}>
          <TextField
            label="From"
            type="date"
            size="small"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To"
            type="date"
            size="small"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <FormControl size="small">
            <InputLabel id="report-group-label">Group by</InputLabel>
            <Select labelId="report-group-label" label="Group by" value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
              <MenuItem value="day">Day</MenuItem>
              <MenuItem value="week">Week</MenuItem>
              <MenuItem value="month">Month</MenuItem>
            </Select>
          </FormControl>
          <Button variant="contained" onClick={apply}>Apply</Button>
        </Box>
        <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }} alignItems="center">
          <Typography variant="caption" color="text.secondary">Quick ranges:</Typography>
          <ToggleButtonGroup size="small" exclusive onChange={(_, value) => { if (value) quickRange(Number(value)); }}>
            <ToggleButton value="7">7 days</ToggleButton>
            <ToggleButton value="30">30 days</ToggleButton>
            <ToggleButton value="90">90 days</ToggleButton>
          </ToggleButtonGroup>
          {rangeError && <Typography variant="caption" color="error.main">{rangeError}</Typography>}
        </Stack>
      </Paper>

      {report.isLoading ? (
        <Stack spacing={2}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" height={92} sx={{ borderRadius: 3 }} />)}
          </Box>
          <Skeleton variant="rounded" height={280} sx={{ borderRadius: 3 }} />
        </Stack>
      ) : report.isError ? (
        <ErrorState
          title="Report unavailable"
          message={getErrorMessage(report.error, "We couldn't generate the sales report.")}
          onRetry={() => void report.refetch()}
        />
      ) : !data ? null : (
        <>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, mb: 2.5 }}>
            <Stat label="Gross revenue" value={formatPrice(data.grossRevenue)} hint="Before refunds" />
            <Stat label="Refunds" value={formatPrice(data.totalRefunds)} hint="Completed refunds in period" tone="error" />
            <Stat label="Net revenue" value={formatPrice(data.netRevenue)} hint="Gross minus refunds" tone="success" />
            <Stat label="Orders" value={String(data.totalOrders)} hint={`Average ${formatPrice(data.averageOrderValue)}`} />
          </Box>

          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.3fr) minmax(0, 0.7fr)' }, alignItems: 'start' }}>
            <Paper sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, gap: 1, flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Revenue by {applied.groupBy}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatDate(data.from)} – {formatDate(data.to)}
                  </Typography>
                </Box>
                <Button size="small" startIcon={<RefreshIcon />} onClick={() => void report.refetch()} disabled={report.isFetching}>
                  {report.isFetching ? 'Refreshing…' : 'Refresh'}
                </Button>
              </Box>
              {data.rows.length === 0 ? (
                <EmptyState title="No sales in this period" description="Try a wider date range or wait for orders to come in." />
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ '& th': { fontWeight: 700, typography: 'caption', color: 'text.secondary', textTransform: 'uppercase' } }}>
                        <TableCell>Period</TableCell>
                        <TableCell align="right">Orders</TableCell>
                        <TableCell align="right">Revenue</TableCell>
                        <TableCell sx={{ width: '38%' }}>Share</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.rows.map((row) => (
                        <TableRow key={row.period} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{row.period}</TableCell>
                          <TableCell align="right">{row.orders}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatMoney(row.revenue)}</TableCell>
                          <TableCell>
                            <Box sx={{ height: 8, borderRadius: 99, bgcolor: 'mutedSurface', overflow: 'hidden' }}>
                              <Box
                                sx={{
                                  height: '100%',
                                  width: `${Math.max(row.revenue > 0 ? 3 : 0, Math.round((row.revenue / maxRowRevenue) * 100))}%`,
                                  borderRadius: 99,
                                  background: 'linear-gradient(90deg,#4f46e5,#8b5cf6)',
                                }}
                              />
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>

            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2 }}>Top products in period</Typography>
              {data.topProducts.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No product sales in this period.</Typography>
              ) : (
                <Stack spacing={1.75} divider={<Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }} />}>
                  {data.topProducts.map((product, index) => (
                    <Box key={product.productId} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Typography variant="subtitle2" sx={{ width: 22, fontWeight: 800, color: 'text.secondary' }}>#{index + 1}</Typography>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{product.productName}</Typography>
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

          <Alert severity="info" sx={{ mt: 2.5 }}>
            Reports count paid and delivered orders placed in the selected period ({humanize(applied.groupBy)} granularity). Export the CSV to
            analyse the figures in a spreadsheet.
          </Alert>
        </>
      )}
    </>
  );
}

function Stat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'success' | 'error';
}) {
  return (
    <Paper sx={{ p: 2.25 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
      <Typography
        variant="h5"
        sx={{
          fontWeight: 800,
          mt: 0.25,
          color: tone === 'success' ? 'success.main' : tone === 'error' ? 'error.main' : 'text.primary',
        }}
      >
        {value}
      </Typography>
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Paper>
  );
}
