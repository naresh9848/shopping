import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatDateTime, formatMoney, formatPrice, humanize, statusColor } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import type { RefundResponse, ReturnResponse, ReturnStatus } from '@/types/api';

const PAGE_SIZE = 12;
const RETURN_STATUSES: ReturnStatus[] = [
  'REQUESTED', 'APPROVED', 'REJECTED', 'RECEIVED', 'REFUND_INITIATED', 'COMPLETED', 'CANCELLED',
];
const REFUND_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] as const;

const NEXT_ACTIONS: Record<ReturnStatus, { target: ReturnStatus; label: string; color: 'primary' | 'success' | 'error' | 'warning' | 'inherit' }[]> = {
  REQUESTED: [
    { target: 'APPROVED', label: 'Approve return', color: 'primary' },
    { target: 'REJECTED', label: 'Reject', color: 'error' },
  ],
  APPROVED: [
    { target: 'RECEIVED', label: 'Mark as received', color: 'primary' },
    { target: 'REJECTED', label: 'Reject', color: 'error' },
    { target: 'CANCELLED', label: 'Cancel return', color: 'inherit' },
  ],
  RECEIVED: [
    { target: 'REFUND_INITIATED', label: 'Initiate refund', color: 'success' },
    { target: 'COMPLETED', label: 'Complete refund', color: 'success' },
  ],
  REFUND_INITIATED: [{ target: 'COMPLETED', label: 'Retry / complete refund', color: 'success' }],
  REJECTED: [],
  COMPLETED: [],
  CANCELLED: [],
};

const ACTION_COPY: Record<string, { title: string; description: string; confirm: string }> = {
  APPROVED: {
    title: 'Approve this return?',
    description: 'The customer will be asked to pack the items securely and a pickup will be arranged. You can optionally adjust the refund amount.',
    confirm: 'Approve return',
  },
  REJECTED: {
    title: 'Reject this return?',
    description: 'The return request will be closed and the customer will be notified. Add a reason so they understand the decision.',
    confirm: 'Reject return',
  },
  RECEIVED: {
    title: 'Mark items as received?',
    description: 'Confirm the returned items have reached the warehouse. Stock is restocked and a refund is initiated for the refund amount.',
    confirm: 'Mark received',
  },
  REFUND_INITIATED: {
    title: 'Retry / initiate refund?',
    description: 'A refund will be created (or retried if one exists) for the refund amount and sent to the payment gateway.',
    confirm: 'Initiate refund',
  },
  COMPLETED: {
    title: 'Complete this return?',
    description: 'This marks the refund as completed. If it is still processing, it will be settled manually.',
    confirm: 'Complete refund',
  },
  CANCELLED: {
    title: 'Cancel this return?',
    description: 'The return request will be closed without a refund and the order returns to its delivered state.',
    confirm: 'Cancel return',
  },
};

function ReturnDetailDrawer({
  returnId,
  onClose,
  onChanged,
}: {
  returnId: number | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { notify } = useToast();
  const [action, setAction] = useState<ReturnStatus | null>(null);
  const [notes, setNotes] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const detail = useQuery({
    queryKey: ['admin', 'return', returnId],
    queryFn: () => adminApi.returnDetail(returnId as number),
    enabled: returnId != null,
  });
  const data: ReturnResponse | undefined = detail.data;

  const openAction = (target: ReturnStatus) => {
    setAction(target);
    setNotes('');
    setRefundAmount(data?.refundAmount != null ? String(data.refundAmount) : '');
    setError(null);
  };

  const submitAction = async () => {
    if (!data || !action) return;
    if (action === 'REJECTED' && notes.trim().length < 3) {
      setError('Please give a short reason for rejecting the return.');
      return;
    }
    let amount: number | null = null;
    if (action === 'APPROVED' || action === 'RECEIVED' || action === 'REFUND_INITIATED') {
      if (refundAmount.trim() !== '') {
        amount = Number(refundAmount);
        if (!Number.isFinite(amount) || amount <= 0) {
          setError('Refund amount must be greater than zero.');
          return;
        }
      }
    }
    setWorking(true);
    setError(null);
    try {
      await adminApi.updateReturnStatus(data.id, {
        status: action,
        adminNotes: notes.trim() || undefined,
        refundAmount: amount,
      });
      notify(`Return ${data.returnNumber} moved to ${humanize(action)}`, 'success');
      setAction(null);
      void detail.refetch();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  const refund = data?.refund ?? null;
  const actions = data ? NEXT_ACTIONS[data.status] ?? [] : [];
  const copy = action ? ACTION_COPY[action] : null;
  const showAmount = action === 'APPROVED' || action === 'RECEIVED' || action === 'REFUND_INITIATED';

  return (
    <>
      <Drawer
        anchor="right"
        open={returnId != null}
        onClose={onClose}
        slotProps={{ paper: { sx: { width: { xs: '100%', sm: 500 }, p: 0 } } }}
      >
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>Return details</Typography>
          <IconButton onClick={onClose} aria-label="Close return details"><CloseIcon /></IconButton>
        </Box>
        {detail.isLoading ? (
          <LoadingState label="Loading return…" />
        ) : detail.isError || !data ? (
          <Box sx={{ p: 2.5 }}>
            <ErrorState message="We couldn't load this return." onRetry={() => void detail.refetch()} />
          </Box>
        ) : (
          <Box sx={{ p: 2.5, overflowY: 'auto' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{data.returnNumber}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Order{' '}
                  <Box component={RouterLink} to={`/admin/orders/${data.orderId}`} sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none' }}>
                    {data.orderNumber}
                  </Box>
                </Typography>
              </Box>
              <Chip label={humanize(data.status)} color={statusColor(data.status)} sx={{ fontWeight: 700 }} />
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 1.5, mt: 2 }}>
              <Box>
                <Typography variant="caption" color="text.secondary">Customer</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{data.customerName ?? '—'}</Typography>
                <Typography variant="caption" color="text.secondary">{data.customerEmail}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Requested</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatDateTime(data.requestedAt)}</Typography>
                {data.processedAt && (
                  <Typography variant="caption" color="text.secondary">Processed {formatDateTime(data.processedAt)}</Typography>
                )}
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">Refund amount</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{data.refundAmount != null ? formatMoney(data.refundAmount) : '—'}</Typography>
              </Box>
            </Box>

            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>Reason</Typography>
            <Typography variant="body2" color="text.secondary">{humanize(data.reason)}</Typography>
            {data.description && (
              <Typography variant="body2" sx={{ mt: 1 }}>{data.description}</Typography>
            )}
            {data.adminNotes && (
              <>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5, mt: 2 }}>Internal notes</Typography>
                <Typography variant="body2" color="text.secondary">{data.adminNotes}</Typography>
              </>
            )}

            {refund && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Refund</Typography>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.75 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatMoney(refund.amount)}</Typography>
                    <Chip size="small" label={humanize(refund.status)} color={statusColor(refund.status)} sx={{ height: 22, fontWeight: 600 }} />
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Created {formatDateTime(refund.createdAt)}
                    {refund.processedAt ? ` · Processed ${formatDateTime(refund.processedAt)}` : ''}
                  </Typography>
                  {refund.gatewayRefundId && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontFamily: 'monospace' }}>
                      Gateway ref: {refund.gatewayRefundId}
                    </Typography>
                  )}
                  {refund.failureReason && (
                    <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 0.5 }}>
                      {refund.failureReason}
                    </Typography>
                  )}
                </Paper>
              </>
            )}

            {actions.length > 0 && (
              <>
                <Divider sx={{ my: 2.5 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Actions</Typography>
                <Stack spacing={1}>
                  {actions.map((item) => (
                    <Button key={item.target} variant="outlined" color={item.color === 'inherit' ? 'inherit' : item.color} onClick={() => openAction(item.target)}>
                      {item.label}
                    </Button>
                  ))}
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  Any change notifies the customer and is recorded in the audit log.
                </Typography>
              </>
            )}
            {actions.length === 0 && (
              <Alert severity="info" sx={{ mt: 2.5 }}>This return request is closed and can no longer be changed.</Alert>
            )}
          </Box>
        )}
      </Drawer>

      <Dialog open={action != null} onClose={working ? undefined : () => setAction(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{copy?.title ?? 'Update return'}</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{copy?.description}</Typography>
          <Stack spacing={2}>
            {showAmount && (
              <TextField
                label="Refund amount (₹)"
                type="number"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                helperText="Defaults to the order total. Cannot exceed the amount paid for the order."
                slotProps={{ htmlInput: { min: 0.01, step: '0.01' } }}
              />
            )}
            <TextField
              label={action === 'REJECTED' ? 'Reason for rejection *' : 'Notes for customer / internal notes'}
              multiline
              minRows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 1000 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setAction(null)} color="inherit" disabled={working}>Close</Button>
          <Button onClick={() => void submitAction()} variant="contained" color={action === 'REJECTED' || action === 'CANCELLED' ? 'error' : 'primary'} disabled={working}>
            {working ? 'Updating…' : copy?.confirm ?? 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function RefundStatusDialog({
  refund,
  onClose,
  onSaved,
}: {
  refund: RefundResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [status, setStatus] = useState<(typeof REFUND_STATUSES)[number]>('COMPLETED');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncId, setSyncId] = useState<number | null>(null);

  if (refund && syncId !== refund.id) {
    setSyncId(refund.id);
    setStatus(refund.status === 'FAILED' ? 'PENDING' : 'COMPLETED');
    setNotes('');
    setError(null);
  }
  if (!refund && syncId !== null) setSyncId(null);

  const submit = async () => {
    if (!refund) return;
    if (status === 'FAILED' && notes.trim().length < 3) {
      setError('Please add a note explaining why the refund failed.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await adminApi.updateRefundStatus(refund.id, { status, notes: notes.trim() || undefined });
      notify(`Refund ${humanize(status).toLowerCase()}`, 'success');
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={refund != null} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Update refund</DialogTitle>
      <DialogContent>
        {refund && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Order {refund.orderNumber} · {formatMoney(refund.amount)} · currently {humanize(refund.status)}
          </Typography>
        )}
        {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
        <Stack spacing={2}>
          <FormControl fullWidth>
            <InputLabel id="refund-status-label">New status</InputLabel>
            <Select labelId="refund-status-label" label="New status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <MenuItem value="PENDING">Retry processing (gateway / manual)</MenuItem>
              <MenuItem value="PROCESSING">Mark as processing</MenuItem>
              <MenuItem value="COMPLETED">Mark as completed</MenuItem>
              <MenuItem value="FAILED">Mark as failed</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label={status === 'FAILED' ? 'Failure reason *' : 'Internal notes (optional)'}
            multiline
            minRows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Updating…' : 'Update refund'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminReturnsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [tab, setTab] = useState<'returns' | 'refunds'>('returns');

  // Returns state
  const [returnStatus, setReturnStatus] = useState('');
  const [q, setQ] = useState('');
  const [returnPage, setReturnPage] = useState(0);
  const [selectedReturnId, setSelectedReturnId] = useState<number | null>(null);

  // Refunds state
  const [refundStatus, setRefundStatus] = useState('');
  const [refundPage, setRefundPage] = useState(0);
  const [editingRefund, setEditingRefund] = useState<RefundResponse | null>(null);

  const returns = useQuery({
    queryKey: ['admin', 'returns', { returnStatus, q, returnPage }],
    queryFn: () =>
      adminApi.returns({
        status: (returnStatus || undefined) as ReturnStatus | undefined,
        q: q.trim() || undefined,
        page: returnPage,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === 'returns',
  });

  const refunds = useQuery({
    queryKey: ['admin', 'refunds', { refundStatus, refundPage }],
    queryFn: () =>
      adminApi.refunds({
        status: refundStatus || undefined,
        page: refundPage,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
    enabled: tab === 'refunds',
  });

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'returns'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'return'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const approveQuick = async (ret: ReturnResponse, status: ReturnStatus) => {
    if (status === 'REJECTED') {
      setSelectedReturnId(ret.id);
      return;
    }
    try {
      await adminApi.updateReturnStatus(ret.id, { status });
      notify(`Return ${ret.returnNumber} moved to ${humanize(status)}`, 'success');
      refreshAll();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Returns & refunds"
        subtitle="Review return requests, arrange pickups and track refunds to completion."
      />

      <Paper sx={{ mb: 2.5 }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ px: 1.5 }}>
          <Tab value="returns" label="Return requests" />
          <Tab value="refunds" label="Refunds" />
        </Tabs>
      </Paper>

      {tab === 'returns' && (
        <>
          <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              size="small"
              placeholder="Search return or order number, customer…"
              value={q}
              onChange={(e) => { setQ(e.target.value); setReturnPage(0); }}
              sx={{ flexGrow: 1, minWidth: 240, maxWidth: 420 }}
              slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search returns' } }}
            />
            <FormControl size="small" sx={{ minWidth: 190 }}>
              <InputLabel id="return-status-filter">Return status</InputLabel>
              <Select labelId="return-status-filter" label="Return status" value={returnStatus} onChange={(e) => { setReturnStatus(e.target.value); setReturnPage(0); }}>
                <MenuItem value="">All statuses</MenuItem>
                {RETURN_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
              </Select>
            </FormControl>
            {(q || returnStatus) && (
              <Button size="small" onClick={() => { setQ(''); setReturnStatus(''); setReturnPage(0); }}>Reset</Button>
            )}
          </Paper>

          {returns.isLoading ? (
            <Stack spacing={1.5}>
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={60} sx={{ borderRadius: 2 }} />)}
            </Stack>
          ) : returns.isError ? (
            <ErrorState message="We couldn't load return requests." onRetry={() => void returns.refetch()} />
          ) : (returns.data?.content.length ?? 0) === 0 ? (
            <Paper>
              <EmptyState
                title={q || returnStatus ? 'No return requests match these filters' : 'No return requests yet'}
                description={q || returnStatus ? 'Try clearing the search or status filter.' : 'Customers can request returns from their delivered orders. They will appear here.'}
                actionLabel={q || returnStatus ? 'Clear filters' : undefined}
                onAction={q || returnStatus ? () => { setQ(''); setReturnStatus(''); setReturnPage(0); } : undefined}
              />
            </Paper>
          ) : (
            <>
              <TableContainer component={Paper}>
                <Table size="small" sx={{ minWidth: 940 }}>
                  <TableHead>
                    <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                      <TableCell>Return</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell align="right">Refund</TableCell>
                      <TableCell>Requested</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {returns.data?.content.map((ret) => (
                      <TableRow key={ret.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{ret.returnNumber}</Typography>
                          <Box component={RouterLink} to={`/admin/orders/${ret.orderId}`} sx={{ typography: 'caption', color: 'primary.main', textDecoration: 'none' }}>
                            Order {ret.orderNumber}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{ret.customerName ?? '—'}</Typography>
                          <Typography variant="caption" color="text.secondary">{ret.customerEmail}</Typography>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 240 }}>
                          <Typography variant="body2">{humanize(ret.reason)}</Typography>
                          {ret.description && (
                            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{ret.description}</Typography>
                          )}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {ret.refundAmount != null ? formatMoney(ret.refundAmount) : '—'}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(ret.requestedAt)}</TableCell>
                        <TableCell>
                          <Stack spacing={0.5} alignItems="flex-start">
                            <Chip size="small" label={humanize(ret.status)} color={statusColor(ret.status)} sx={{ height: 22, fontWeight: 600 }} />
                            {ret.refund && (
                              <Typography variant="caption" color="text.secondary">
                                Refund: {humanize(ret.refund.status)}
                              </Typography>
                            )}
                          </Stack>
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            {ret.status === 'REQUESTED' && (
                              <Button size="small" variant="contained" onClick={() => void approveQuick(ret, 'APPROVED')}>
                                Approve
                              </Button>
                            )}
                            {ret.status === 'APPROVED' && (
                              <Button size="small" variant="contained" onClick={() => void approveQuick(ret, 'RECEIVED')}>
                                Mark received
                              </Button>
                            )}
                            <Button size="small" variant="outlined" startIcon={<VisibilityOutlinedIcon fontSize="small" />} onClick={() => setSelectedReturnId(ret.id)}>
                              View
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <PaginationBar
                page={returns.data?.page ?? 0}
                totalPages={returns.data?.totalPages ?? 0}
                totalElements={returns.data?.totalElements}
                onChange={setReturnPage}
              />
            </>
          )}
        </>
      )}

      {tab === 'refunds' && (
        <>
          <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 1.5, alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 190 }}>
              <InputLabel id="refund-status-filter">Refund status</InputLabel>
              <Select labelId="refund-status-filter" label="Refund status" value={refundStatus} onChange={(e) => { setRefundStatus(e.target.value); setRefundPage(0); }}>
                <MenuItem value="">All statuses</MenuItem>
                {REFUND_STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
              </Select>
            </FormControl>
            {refundStatus && <Button size="small" onClick={() => { setRefundStatus(''); setRefundPage(0); }}>Reset</Button>}
          </Paper>

          {refunds.isLoading ? (
            <Stack spacing={1.5}>
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={58} sx={{ borderRadius: 2 }} />)}
            </Stack>
          ) : refunds.isError ? (
            <ErrorState message="We couldn't load refunds." onRetry={() => void refunds.refetch()} />
          ) : (refunds.data?.content.length ?? 0) === 0 ? (
            <Paper>
              <EmptyState
                title={refundStatus ? 'No refunds with this status' : 'No refunds yet'}
                description="Refunds are created when approved returns are received or paid orders are cancelled."
                actionLabel={refundStatus ? 'Clear filter' : undefined}
                onAction={refundStatus ? () => { setRefundStatus(''); setRefundPage(0); } : undefined}
              />
            </Paper>
          ) : (
            <>
              <TableContainer component={Paper}>
                <Table size="small" sx={{ minWidth: 860 }}>
                  <TableHead>
                    <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                      <TableCell>Refund</TableCell>
                      <TableCell>Order</TableCell>
                      <TableCell align="right">Amount</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {refunds.data?.content.map((refund) => (
                      <TableRow key={refund.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>#{refund.id}</Typography>
                          {refund.returnId != null && (
                            <Button size="small" sx={{ p: 0, minWidth: 0, typography: 'caption' }} onClick={() => { setSelectedReturnId(refund.returnId); setTab('returns'); }}>
                              View return
                            </Button>
                          )}
                        </TableCell>
                        <TableCell>
                          <Box component={RouterLink} to={`/admin/orders/${refund.orderId}`} sx={{ typography: 'body2', color: 'primary.main', textDecoration: 'none', fontWeight: 600 }}>
                            {refund.orderNumber}
                          </Box>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{formatPrice(refund.amount)}</TableCell>
                        <TableCell sx={{ maxWidth: 200 }}>
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{refund.reason ?? '—'}</Typography>
                          {refund.gatewayRefundId && (
                            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }} noWrap>{refund.gatewayRefundId}</Typography>
                          )}
                          {refund.failureReason && (
                            <Typography variant="caption" color="error.main" sx={{ display: 'block' }}>{refund.failureReason}</Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(refund.createdAt)}</TableCell>
                        <TableCell>
                          <Chip size="small" label={humanize(refund.status)} color={statusColor(refund.status)} sx={{ height: 22, fontWeight: 600 }} />
                        </TableCell>
                        <TableCell align="right">
                          <Button size="small" variant="outlined" onClick={() => setEditingRefund(refund)}>
                            Update
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <PaginationBar
                page={refunds.data?.page ?? 0}
                totalPages={refunds.data?.totalPages ?? 0}
                totalElements={refunds.data?.totalElements}
                onChange={setRefundPage}
              />
            </>
          )}
        </>
      )}

      <ReturnDetailDrawer returnId={selectedReturnId} onClose={() => setSelectedReturnId(null)} onChanged={refreshAll} />
      <RefundStatusDialog refund={editingRefund} onClose={() => setEditingRefund(null)} onSaved={refreshAll} />
    </>
  );
}
