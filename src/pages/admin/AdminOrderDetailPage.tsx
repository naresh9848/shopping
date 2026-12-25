import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatAddressLines, formatDateTime, formatMoney, formatPrice, humanize, statusColor } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { OrderDetailResponse, ShipmentStatus } from '@/types/api';

const NEXT_STATUSES: Record<string, string[]> = {
  PENDING: ['CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['PACKED', 'CANCELLED'],
  PACKED: ['CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY', 'DELIVERED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
};

const ACTION_LABELS: Record<string, string> = {
  PROCESSING: 'Start processing',
  PACKED: 'Mark as packed',
  OUT_FOR_DELIVERY: 'Mark out for delivery',
  DELIVERED: 'Mark as delivered',
  CANCELLED: 'Cancel order',
};

const SHIPMENT_NEXT: Record<string, ShipmentStatus[]> = {
  PENDING: ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'CANCELLED'],
  ASSIGNED: ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'FAILED', 'CANCELLED'],
  PICKED_UP: ['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'FAILED'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  FAILED: ['OUT_FOR_DELIVERY', 'IN_TRANSIT'],
  READY_FOR_PICKUP: ['PICKED_UP', 'IN_TRANSIT', 'CANCELLED'],
};

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = id && /^\d+$/.test(id) ? Number(id) : null;
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const [shipOpen, setShipOpen] = useState(false);
  const [carrier, setCarrier] = useState('VV Boutique Express');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [partnerId, setPartnerId] = useState<string>('');
  const [shipError, setShipError] = useState<string | null>(null);

  const [shipmentStatus, setShipmentStatus] = useState<ShipmentStatus | ''>('');
  const [shipmentLocation, setShipmentLocation] = useState('');
  const [shipmentRemarks, setShipmentRemarks] = useState('');
  const [shipmentError, setShipmentError] = useState<string | null>(null);

  const [assignPartnerId, setAssignPartnerId] = useState<string>('');
  const [downloadBusy, setDownloadBusy] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['admin', 'order', orderId],
    queryFn: () => adminApi.order(orderId as number),
    enabled: orderId != null,
  });
  const partnersQuery = useQuery({ queryKey: ['admin', 'delivery-partners'], queryFn: adminApi.deliveryPartners });
  const order: OrderDetailResponse | undefined = orderQuery.data;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'order', orderId] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  if (orderId == null) return <ErrorState title="Invalid order" message="This order link is not valid." />;
  if (orderQuery.isLoading) return <LoadingState label="Loading order…" />;
  if (orderQuery.isError || !order) {
    return (
      <Box>
        <ErrorState title="Order not found" message={getErrorMessage(orderQuery.error)} onRetry={() => void orderQuery.refetch()} />
        <Button component={RouterLink} to="/admin/orders" startIcon={<ArrowBackIcon />}>Back to orders</Button>
      </Box>
    );
  }

  const openAction = (target: string) => {
    setActionNote('');
    setActionError(null);
    setPendingAction(target);
  };

  const confirmAction = async () => {
    if (!pendingAction) return;
    if (pendingAction === 'CANCELLED' && actionNote.trim().length < 3) {
      setActionError('Please add a short reason for cancelling (min. 3 characters).');
      return;
    }
    setWorking(true);
    setActionError(null);
    try {
      await adminApi.updateOrderStatus(order.id, {
        status: pendingAction,
        note: actionNote.trim() || undefined,
      });
      notify(`Order moved to ${humanize(pendingAction)}`, 'success');
      setPendingAction(null);
      refresh();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setWorking(false);
    }
  };

  const openShip = () => {
    setCarrier(order.shipment?.carrier || 'VV Boutique Express');
    setTrackingNumber(order.shipment?.trackingNumber || `SS${order.orderNumber.replace(/\D/g, '')}`);
    setPartnerId(order.shipment?.deliveryPartnerId ? String(order.shipment.deliveryPartnerId) : '');
    setShipError(null);
    setShipOpen(true);
  };

  const submitShip = async () => {
    if (!carrier.trim() || !trackingNumber.trim()) {
      setShipError('Carrier and tracking number are required.');
      return;
    }
    setWorking(true);
    setShipError(null);
    try {
      await adminApi.shipOrder(order.id, {
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
        deliveryPartnerId: partnerId ? Number(partnerId) : null,
      });
      notify('Order marked as shipped', 'success');
      setShipOpen(false);
      refresh();
    } catch (error) {
      setShipError(getErrorMessage(error));
    } finally {
      setWorking(false);
    }
  };

  const assignPartner = async () => {
    if (!order.shipment || !assignPartnerId) return;
    setWorking(true);
    try {
      await adminApi.assignShipment(order.shipment.id, Number(assignPartnerId));
      notify('Delivery partner assigned', 'success');
      setAssignPartnerId('');
      refresh();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setWorking(false);
    }
  };

  const updateShipment = async () => {
    if (!shipmentStatus) {
      setShipmentError('Choose the new shipment status.');
      return;
    }
    setWorking(true);
    setShipmentError(null);
    try {
      await adminApi.updateShipmentStatus(order.id, {
        status: shipmentStatus,
        location: shipmentLocation.trim() || undefined,
        remarks: shipmentRemarks.trim() || undefined,
      });
      notify(`Shipment marked ${humanize(shipmentStatus)}`, 'success');
      setShipmentStatus('');
      setShipmentLocation('');
      setShipmentRemarks('');
      refresh();
    } catch (error) {
      setShipmentError(getErrorMessage(error));
    } finally {
      setWorking(false);
    }
  };

  const downloadInvoice = async () => {
    setDownloadBusy(true);
    try {
      await adminApi.invoice(order.id, order.orderNumber);
    } catch (error) {
      notify(getErrorMessage(error, 'Could not download the invoice'), 'error');
    } finally {
      setDownloadBusy(false);
    }
  };

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const addressLines = order.shippingAddress ? formatAddressLines(order.shippingAddress) : [];
  const allowedNext = NEXT_STATUSES[order.status] ?? [];
  const canShip = order.status === 'PACKED' || order.status === 'PROCESSING';
  const shipmentNext = order.shipment ? SHIPMENT_NEXT[order.shipment.status] ?? [] : [];
  const activePartners = (partnersQuery.data ?? []).filter((p) => p.status === 'ACTIVE');

  return (
    <>
      <Button component={RouterLink} to="/admin/orders" startIcon={<ArrowBackIcon />} size="small" color="inherit" sx={{ mb: 1.5 }}>
        Back to orders
      </Button>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>
            Order {order.orderNumber}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Placed {formatDateTime(order.placedAt)} · {itemCount} item{itemCount === 1 ? '' : 's'} · {humanize(order.paymentMethod)}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
            <Chip label={humanize(order.status)} color={statusColor(order.status)} size="small" sx={{ fontWeight: 700 }} />
            <Chip label={`Payment: ${humanize(order.paymentStatus)}`} color={statusColor(order.paymentStatus)} size="small" variant="outlined" />
          </Stack>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={() => void downloadInvoice()} disabled={downloadBusy}>
            {downloadBusy ? 'Preparing…' : 'Invoice'}
          </Button>
          {canShip && (
            <Button variant="contained" startIcon={<LocalShippingOutlinedIcon />} onClick={openShip}>
              Ship order
            </Button>
          )}
          {allowedNext.filter((s) => s !== 'CANCELLED').map((s) => (
            <Button key={s} variant="contained" color="primary" onClick={() => openAction(s)} disabled={working}>
              {ACTION_LABELS[s] ?? humanize(s)}
            </Button>
          ))}
          {allowedNext.includes('CANCELLED') && (
            <Button variant="outlined" color="error" onClick={() => openAction('CANCELLED')} disabled={working}>
              Cancel order
            </Button>
          )}
        </Stack>
      </Box>

      {order.status === 'PENDING' && order.paymentMethod !== 'COD' && (
        <Alert severity="info" sx={{ mb: 2.5 }}>
          This online-payment order is awaiting payment confirmation
          {order.paymentExpiresAt ? ` until ${formatDateTime(order.paymentExpiresAt)}` : ''}. It will confirm automatically
          when payment succeeds, or you can cancel it.
        </Alert>
      )}
      {order.status === 'CANCELLED' && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          Cancelled{order.cancelReason ? ` — ${order.cancelReason}` : ''}{order.cancelledAt ? ` (${formatDateTime(order.cancelledAt)})` : ''}.
        </Alert>
      )}
      {order.activeReturnId != null && (
        <Alert
          severity="warning"
          sx={{ mb: 2.5 }}
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/admin/returns">
              Open returns
            </Button>
          }
        >
          Return #{order.activeReturnId} is {humanize(order.activeReturnStatus).toLowerCase()} for this order.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 340px' }, alignItems: 'start' }}>
        <Stack spacing={2.5}>
          {/* Items */}
          <Paper sx={{ p: { xs: 2, md: 2.5 }, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>Items</Typography>
            <Stack spacing={1.75} divider={<Divider flexItem />}>
              {order.items.map((item) => (
                <Box
                  key={item.id}
                  sx={{
                    display: 'grid',
                    gap: { xs: 1.25, sm: 1.5 },
                    gridTemplateColumns: { xs: '54px minmax(0, 1fr)', sm: '54px minmax(0, 1fr) auto' },
                    alignItems: 'start',
                  }}
                >
                  <Box
                    component="img"
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.productName}
                    sx={{ width: '100%', aspectRatio: '1 / 1', borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', gridRow: { xs: 'span 2', sm: 'auto' } }}
                  />
                  <Box sx={{ minWidth: 0, gridColumn: { xs: '2', sm: 'auto' } }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{item.productName}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      SKU {item.sku}{item.size ? ` · Size ${item.size}` : ''}{item.color ? ` · ${item.color}` : ''}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.quantity} × {formatPrice(item.unitPrice)} (MRP {formatPrice(item.mrp)}) · GST {item.taxPercentage}% = {formatPrice(item.taxAmount)}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, minWidth: 0, gridColumn: { xs: '2', sm: 'auto' } }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatMoney(item.finalLineTotal)}</Typography>
                    {item.couponDiscount > 0 && (
                      <Typography variant="caption" color="success.main">Coupon −{formatPrice(item.couponDiscount)}</Typography>
                    )}
                  </Box>
                </Box>
              ))}
            </Stack>
          </Paper>

          {/* Shipment */}
          <Paper sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Shipment &amp; delivery</Typography>
              {order.shipment && <Chip size="small" label={humanize(order.shipment.status)} color={statusColor(order.shipment.status)} sx={{ fontWeight: 600 }} />}
            </Box>
            {!order.shipment ? (
              <Alert severity="info">
                No shipment yet. A shipment is created automatically when the order reaches processing/packed, or when you ship it.
              </Alert>
            ) : (
              <>
                <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(3, minmax(0, 1fr))' }, mb: 2 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Shipment number</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{order.shipment.shipmentNumber}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Carrier</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{order.shipment.carrier ?? '—'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Tracking number</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{order.shipment.trackingNumber ?? '—'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Delivery partner</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {order.shipment.deliveryPartnerName ? `${order.shipment.deliveryPartnerName}${order.shipment.deliveryPartnerPhone ? ` · ${order.shipment.deliveryPartnerPhone}` : ''}` : 'Not assigned'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Estimated delivery</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{order.shipment.estimatedDeliveryDate ?? '—'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Shipped / Delivered</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {order.shipment.shippedAt ? formatDateTime(order.shipment.shippedAt) : '—'}
                      {order.shipment.deliveredAt ? ` → ${formatDateTime(order.shipment.deliveredAt)}` : ''}
                    </Typography>
                  </Box>
                </Box>

                {!['DELIVERED', 'CANCELLED', 'RETURNED'].includes(order.shipment.status) && (
                  <>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Assign delivery partner</Typography>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 2 }}>
                      <FormControl size="small" sx={{ minWidth: 240 }}>
                        <InputLabel id="assign-partner-label">Delivery partner</InputLabel>
                        <Select labelId="assign-partner-label" label="Delivery partner" value={assignPartnerId} onChange={(e) => setAssignPartnerId(e.target.value)}>
                          <MenuItem value="">Select partner…</MenuItem>
                          {activePartners.map((partner) => (
                            <MenuItem key={partner.id} value={String(partner.id)}>
                              {partner.fullName} · {partner.phone}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <Button variant="outlined" onClick={() => void assignPartner()} disabled={!assignPartnerId || working}>
                        Assign
                      </Button>
                    </Stack>
                  </>
                )}

                {shipmentNext.length > 0 && (
                  <>
                    <Divider sx={{ my: 2 }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Update shipment status</Typography>
                    {shipmentError && <Alert severity="error" sx={{ mb: 1.5 }}>{shipmentError}</Alert>}
                    <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
                      <FormControl size="small">
                        <InputLabel id="shipment-next-label">New status</InputLabel>
                        <Select labelId="shipment-next-label" label="New status" value={shipmentStatus} onChange={(e) => setShipmentStatus(e.target.value as ShipmentStatus)}>
                          <MenuItem value="">Choose status…</MenuItem>
                          {shipmentNext.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
                        </Select>
                      </FormControl>
                      <TextField size="small" label="Location (optional)" value={shipmentLocation} onChange={(e) => setShipmentLocation(e.target.value)} placeholder="e.g. Bengaluru hub" />
                      <TextField size="small" label="Remarks (optional)" value={shipmentRemarks} onChange={(e) => setShipmentRemarks(e.target.value)} sx={{ gridColumn: { sm: '1 / -1' } }} placeholder="Update shown to the customer in tracking history" />
                    </Box>
                    <Button variant="outlined" sx={{ mt: 1.5 }} onClick={() => void updateShipment()} disabled={!shipmentStatus || working}>
                      Update shipment
                    </Button>
                  </>
                )}
              </>
            )}
          </Paper>

          {/* Payment attempts */}
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>Payment attempts</Typography>
            {order.payments.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                {order.paymentMethod === 'COD' ? 'Cash on delivery — no online payment attempt.' : 'No payment attempts recorded yet.'}
              </Typography>
            ) : (
              <Stack spacing={1.25} divider={<Divider flexItem />}>
                {order.payments.map((payment) => (
                  <Box key={payment.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {humanize(payment.method ?? order.paymentMethod)} · {formatMoney(payment.amount)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {payment.gateway} · {payment.gatewayOrderId ?? '—'}
                        {payment.gatewayPaymentId ? ` → ${payment.gatewayPaymentId}` : ''}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Created {formatDateTime(payment.createdAt)}{payment.paidAt ? ` · Paid ${formatDateTime(payment.paidAt)}` : ''}
                        {payment.refundedAmount ? ` · Refunded ${formatMoney(payment.refundedAmount)}` : ''}
                      </Typography>
                      {payment.failureReason && (
                        <Typography variant="caption" color="error.main" sx={{ display: 'block' }}>{payment.failureReason}</Typography>
                      )}
                    </Box>
                    <Chip size="small" label={humanize(payment.status)} color={statusColor(payment.status)} sx={{ fontWeight: 600 }} />
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        </Stack>

        {/* Sidebar */}
        <Stack spacing={2.5}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>Customer</Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{order.customerName}</Typography>
            <Typography variant="body2" color="text.secondary">{order.customerEmail}</Typography>
            <Typography variant="body2" color="text.secondary">{order.customerPhone}</Typography>
            <Button component={RouterLink} to={`/admin/customers?q=${encodeURIComponent(order.customerEmail)}`} size="small" sx={{ mt: 1, px: 0 }}>
              View customer profile
            </Button>
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>Shipping address</Typography>
            {order.shippingAddress ? (
              <Typography variant="body2" color="text.secondary">
                <strong>{order.shippingAddress.fullName}</strong>
                <br />
                {addressLines.map((line) => (
                  <span key={line}>{line}<br /></span>
                ))}
                Phone: {order.shippingAddress.phone}
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary">Not available</Typography>
            )}
            {order.customerNote && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>Customer note</Typography>
                <Typography variant="body2" color="text.secondary">{order.customerNote}</Typography>
              </>
            )}
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>Payment summary</Typography>
            <Stack spacing={1}>
              <Row label={`Price (${itemCount} items)`} value={formatMoney(order.productTotal)} />
              {order.productDiscount > 0 && <Row label="Product discount" value={`− ${formatMoney(order.productDiscount)}`} success />}
              <Row label="Subtotal" value={formatMoney(order.subtotal)} />
              {order.couponDiscount > 0 && <Row label={`Coupon (${order.couponCode})`} value={`− ${formatMoney(order.couponDiscount)}`} success />}
              <Row label="Taxable amount" value={formatMoney(order.taxableAmount)} />
              <Row label="GST" value={formatMoney(order.taxAmount)} />
              <Row label={`Shipping${order.shippingMethodName ? ` (${order.shippingMethodName})` : ''}`} value={order.shippingAmount === 0 ? 'FREE' : formatMoney(order.shippingAmount)} success={order.shippingAmount === 0} />
              <Divider sx={{ my: 0.75 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Grand total</Typography>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatMoney(order.grandTotal)}</Typography>
              </Box>
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Stack spacing={0.5}>
              <Typography variant="caption" color="text.secondary">Placed: {formatDateTime(order.placedAt)}</Typography>
              {order.confirmedAt && <Typography variant="caption" color="text.secondary">Confirmed: {formatDateTime(order.confirmedAt)}</Typography>}
              {order.deliveredAt && <Typography variant="caption" color="text.secondary">Delivered: {formatDateTime(order.deliveredAt)}</Typography>}
              {order.estimatedDeliveryDate && <Typography variant="caption" color="text.secondary">Estimated delivery: {order.estimatedDeliveryDate}</Typography>}
            </Stack>
          </Paper>
        </Stack>
      </Box>

      {/* Status transition confirm dialog */}
      <Dialog open={pendingAction != null} onClose={working ? undefined : () => setPendingAction(null)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {pendingAction === 'CANCELLED' ? 'Cancel this order?' : ACTION_LABELS[pendingAction ?? ''] ?? `Move order to ${humanize(pendingAction)}`}
        </DialogTitle>
        <DialogContent>
          {actionError && <Alert severity="error" sx={{ mb: 1.5 }}>{actionError}</Alert>}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {pendingAction === 'CANCELLED'
              ? 'Cancelling releases reserved stock and automatically refunds any captured online payment.'
              : `Order ${order.orderNumber} will move from ${humanize(order.status)} to ${humanize(pendingAction)}. The customer is notified automatically.`}
          </Typography>
          <TextField
            label={pendingAction === 'CANCELLED' ? 'Reason for cancelling *' : 'Internal / customer note (optional)'}
            fullWidth
            multiline
            minRows={2}
            value={actionNote}
            onChange={(e) => setActionNote(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setPendingAction(null)} color="inherit" disabled={working}>Close</Button>
          <Button onClick={() => void confirmAction()} variant="contained" color={pendingAction === 'CANCELLED' ? 'error' : 'primary'} disabled={working}>
            {working ? 'Updating…' : pendingAction === 'CANCELLED' ? 'Cancel order' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Ship dialog */}
      <Dialog open={shipOpen} onClose={working ? undefined : () => setShipOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Ship order {order.orderNumber}</DialogTitle>
        <DialogContent>
          {shipError && <Alert severity="error" sx={{ mb: 1.5 }}>{shipError}</Alert>}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter carrier details. The order moves to <strong>Shipped</strong> and the customer receives tracking information.
          </Typography>
          <Stack spacing={2}>
            <TextField label="Carrier" required value={carrier} onChange={(e) => setCarrier(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
            <TextField label="Tracking number" required value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} slotProps={{ htmlInput: { maxLength: 80 } }} />
            <FormControl fullWidth>
              <InputLabel id="ship-partner-label">Delivery partner (optional)</InputLabel>
              <Select labelId="ship-partner-label" label="Delivery partner (optional)" value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
                <MenuItem value="">Assign later</MenuItem>
                {activePartners.map((partner) => (
                  <MenuItem key={partner.id} value={String(partner.id)}>{partner.fullName} · {partner.phone}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setShipOpen(false)} color="inherit" disabled={working}>Cancel</Button>
          <Button onClick={() => void submitShip()} variant="contained" disabled={working}>
            {working ? 'Shipping…' : 'Ship order'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function Row({ label, value, success = false }: { label: string; value: string; success?: boolean }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, color: success ? 'success.main' : 'text.primary', textAlign: 'right' }}>{value}</Typography>
    </Box>
  );
}
