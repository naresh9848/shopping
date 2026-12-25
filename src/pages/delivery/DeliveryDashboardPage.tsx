import { useState } from 'react';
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
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import { deliveryApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime, humanize, statusColor } from '@/lib/format';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import PaginationBar from '@/components/common/PaginationBar';
import type { ShipmentAdminResponse, ShipmentStatus } from '@/types/api';

const PAGE_SIZE = 10;

const PARTNER_NEXT: Record<string, ShipmentStatus[]> = {
  ASSIGNED: ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'FAILED'],
  PICKED_UP: ['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'FAILED'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  FAILED: ['OUT_FOR_DELIVERY', 'IN_TRANSIT'],
};

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All active' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'PICKED_UP', label: 'Picked up' },
  { value: 'IN_TRANSIT', label: 'In transit' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'FAILED', label: 'Failed' },
];

const ACTION_LABELS: Record<string, string> = {
  PICKED_UP: 'Mark picked up',
  IN_TRANSIT: 'Mark in transit',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Mark delivered',
  FAILED: 'Report delivery failed',
};

function UpdateDialog({
  shipment,
  onClose,
  onUpdated,
}: {
  shipment: ShipmentAdminResponse | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const { notify } = useToast();
  const [status, setStatus] = useState<ShipmentStatus | ''>('');
  const [location, setLocation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncId, setSyncId] = useState<number | null>(null);

  if (shipment && syncId !== shipment.id) {
    setSyncId(shipment.id);
    setStatus('');
    setLocation('');
    setRemarks('');
    setError(null);
  }
  if (!shipment && syncId !== null) setSyncId(null);

  if (!shipment) return null;
  const options = PARTNER_NEXT[shipment.status] ?? [];

  const submit = async () => {
    if (!status) {
      setError('Choose the new delivery status.');
      return;
    }
    if (status === 'FAILED' && remarks.trim().length < 3) {
      setError('Please add a short remark explaining why delivery failed (e.g. customer unavailable).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await deliveryApi.updateStatus(shipment.orderId, {
        status,
        location: location.trim() || undefined,
        remarks: remarks.trim() || undefined,
      });
      notify(`Order ${shipment.orderNumber} marked ${humanize(status).toLowerCase()}`, 'success');
      onUpdated();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the shipment status.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Update delivery status</DialogTitle>
      <DialogContent>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
          Order {shipment.orderNumber}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {shipment.customerName} · {[shipment.shipCity, shipment.shipState, shipment.shipPostalCode].filter(Boolean).join(', ') || 'Address unavailable'}
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
        <Stack spacing={2}>
          <FormControl fullWidth>
            <InputLabel id="delivery-status-label">New status</InputLabel>
            <Select labelId="delivery-status-label" label="New status" value={status} onChange={(e) => setStatus(e.target.value as ShipmentStatus)}>
              <MenuItem value="">Choose status…</MenuItem>
              {options.map((option) => (
                <MenuItem key={option} value={option}>{ACTION_LABELS[option] ?? humanize(option)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Current location (optional)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Indiranagar hub"
            slotProps={{ htmlInput: { maxLength: 150 } }}
          />
          <TextField
            label={status === 'FAILED' ? 'Reason for failure *' : 'Remarks (optional)'}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            multiline
            minRows={2}
            placeholder={status === 'DELIVERED' ? 'e.g. Handed over to customer' : 'Visible to the customer in tracking history'}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button
          onClick={() => void submit()}
          variant="contained"
          color={status === 'FAILED' ? 'error' : 'primary'}
          disabled={saving || !status}
        >
          {saving ? 'Updating…' : status === 'DELIVERED' ? 'Confirm delivery' : 'Update status'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function DeliveryDashboardPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [updating, setUpdating] = useState<ShipmentAdminResponse | null>(null);

  const shipments = useQuery({
    queryKey: ['delivery-shipments', { statusFilter, page }],
    queryFn: () =>
      deliveryApi.shipments({
        status: (statusFilter || undefined) as ShipmentStatus | undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['delivery-shipments'] });
  };

  const items = shipments.data?.content ?? [];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>
            My deliveries
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Shipments assigned to you. Update the status at every step so customers can track their orders.
          </Typography>
        </Box>
        <Button variant="outlined" size="small" startIcon={<RefreshIcon />} onClick={refresh} disabled={shipments.isFetching}>
          {shipments.isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </Box>

      <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2.5, flexWrap: 'wrap' }}>
        {STATUS_FILTERS.map((filter) => (
          <Chip
            key={filter.value || 'all'}
            label={filter.label}
            clickable
            color={statusFilter === filter.value ? 'primary' : 'default'}
            variant={statusFilter === filter.value ? 'filled' : 'outlined'}
            onClick={() => {
              setStatusFilter(filter.value);
              setPage(0);
            }}
          />
        ))}
      </Stack>

      {shipments.isLoading ? (
        <Stack spacing={2}>
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} variant="rounded" height={190} sx={{ borderRadius: 3 }} />)}
        </Stack>
      ) : shipments.isError ? (
        <ErrorState
          title="Could not load deliveries"
          message={getErrorMessage(shipments.error, 'We could not load your assigned shipments.')}
          onRetry={() => void shipments.refetch()}
        />
      ) : items.length === 0 ? (
        <Paper>
          <EmptyState
            icon={<LocalShippingOutlinedIcon />}
            title={statusFilter ? 'No shipments with this status' : 'No active deliveries'}
            description={
              statusFilter
                ? 'Try choosing a different status filter or set it back to All active.'
                : 'New shipments assigned to you by the store team will appear here automatically.'
            }
            actionLabel={statusFilter ? 'Show all active' : undefined}
            onAction={statusFilter ? () => { setStatusFilter(''); setPage(0); } : undefined}
          />
        </Paper>
      ) : (
        <>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
            {items.map((shipment) => {
              const options = PARTNER_NEXT[shipment.status] ?? [];
              const delivered = shipment.status === 'DELIVERED';
              return (
                <Paper key={shipment.id} data-testid="delivery-card" sx={{ p: 2.25, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5 }}>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                        {shipment.orderNumber}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {shipment.shipmentNumber} · {shipment.carrier ?? 'Carrier pending'}
                      </Typography>
                    </Box>
                    <Chip label={humanize(shipment.status)} color={statusColor(shipment.status)} size="small" sx={{ fontWeight: 700 }} />
                  </Box>

                  <Divider />

                  <Stack spacing={0.75}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PersonOutlineIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{shipment.customerName}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PlaceOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary">
                        {[shipment.shipCity, shipment.shipState, shipment.shipPostalCode].filter(Boolean).join(', ') || 'Delivery address in order details'}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <LocalShippingOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                      <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                        {shipment.trackingNumber ?? 'Tracking number pending'}
                      </Typography>
                    </Stack>
                    {shipment.estimatedDeliveryDate && (
                      <Typography variant="caption" color="text.secondary">
                        Expected delivery: {shipment.estimatedDeliveryDate}
                      </Typography>
                    )}
                    {shipment.deliveredAt && (
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <CheckCircleOutlineIcon fontSize="small" color="success" />
                        <Typography variant="caption" color="success.main" sx={{ fontWeight: 600 }}>
                          Delivered {formatDateTime(shipment.deliveredAt)}
                        </Typography>
                      </Stack>
                    )}
                    {shipment.deliveryNotes && (
                      <Alert severity={shipment.status === 'FAILED' ? 'error' : 'info'} sx={{ py: 0.5, mt: 0.5 }}>
                        {shipment.deliveryNotes}
                      </Alert>
                    )}
                  </Stack>

                  <Box sx={{ mt: 'auto', pt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <PhoneOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                      <Typography variant="caption" color="text.secondary">Contact via store support if needed</Typography>
                    </Stack>
                    {options.length > 0 && !delivered ? (
                      <Button variant="contained" size="small" onClick={() => setUpdating(shipment)}>
                        Update status
                      </Button>
                    ) : delivered ? (
                      <Button variant="outlined" size="small" disabled>Completed</Button>
                    ) : (
                      <Chip size="small" label="No actions available" variant="outlined" />
                    )}
                  </Box>
                </Paper>
              );
            })}
          </Box>
          <PaginationBar
            page={shipments.data?.page ?? 0}
            totalPages={shipments.data?.totalPages ?? 0}
            totalElements={shipments.data?.totalElements}
            onChange={setPage}
          />
        </>
      )}

      <UpdateDialog shipment={updating} onClose={() => setUpdating(null)} onUpdated={refresh} />
    </Box>
  );
}
