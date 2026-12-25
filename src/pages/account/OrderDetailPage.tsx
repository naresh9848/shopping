import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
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
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PaymentOutlinedIcon from '@mui/icons-material/PaymentOutlined';
import AssignmentReturnOutlinedIcon from '@mui/icons-material/AssignmentReturnOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import { orderApi, returnApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatAddressLines, formatDateTime, formatMoney, formatPrice, humanize } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import StatusChip from '@/components/common/StatusChip';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';

const RETURN_REASONS = [
  'Damaged or defective item',
  'Wrong item delivered',
  'Item missing from order',
  'Quality not as expected',
  'Received a different size or colour',
  'Other',
];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = id && /^\d+$/.test(id) ? Number(id) : null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [returnDescription, setReturnDescription] = useState('');
  const [returnError, setReturnError] = useState<string | null>(null);
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const [returnCancelOpen, setReturnCancelOpen] = useState(false);
  const [cancellingReturn, setCancellingReturn] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.detail(orderId as number),
    enabled: orderId != null,
  });
  const order = orderQuery.data;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    void queryClient.invalidateQueries({ queryKey: ['orders'] });
    void queryClient.invalidateQueries({ queryKey: ['cart'] });
  };

  const handleCancel = async () => {
    if (!order) return;
    const reason = cancelReason.trim();
    if (reason.length < 3) {
      setCancelError('Please tell us why you are cancelling (at least 3 characters).');
      return;
    }
    setCancelError(null);
    setCancelling(true);
    try {
      await orderApi.cancel(order.id, reason);
      notify(`Order ${order.orderNumber} cancelled`, 'success');
      setCancelOpen(false);
      setCancelReason('');
      refresh();
    } catch (error) {
      setCancelError(getErrorMessage(error));
      refresh();
    } finally {
      setCancelling(false);
    }
  };

  const handleRequestReturn = async () => {
    if (!order) return;
    if (!returnReason) {
      setReturnError('Please select a reason for the return.');
      return;
    }
    if (returnDescription.trim().length < 10) {
      setReturnError('Please describe the issue in at least 10 characters.');
      return;
    }
    setReturnError(null);
    setSubmittingReturn(true);
    try {
      await orderApi.requestReturn(order.id, { reason: returnReason, description: returnDescription.trim() });
      notify('Return request submitted. We will review it shortly.', 'success');
      setReturnOpen(false);
      setReturnReason('');
      setReturnDescription('');
      refresh();
    } catch (error) {
      setReturnError(getErrorMessage(error));
    } finally {
      setSubmittingReturn(false);
    }
  };

  const handleCancelReturn = async () => {
    if (!order?.activeReturnId) return;
    setCancellingReturn(true);
    try {
      await returnApi.cancel(order.activeReturnId);
      notify('Return request cancelled', 'info');
      setReturnCancelOpen(false);
      refresh();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setCancellingReturn(false);
    }
  };

  const handleInvoice = async () => {
    if (!order) return;
    setDownloading(true);
    try {
      await orderApi.invoice(order.id, order.orderNumber);
    } catch (error) {
      notify(getErrorMessage(error, 'Could not download the invoice'), 'error');
    } finally {
      setDownloading(false);
    }
  };

  if (orderId == null) {
    return <ErrorState title="Invalid order" message="This order link is not valid." />;
  }

  if (orderQuery.isLoading) return <LoadingState label="Loading order details…" />;

  if (orderQuery.isError || !order) {
    return (
      <Box>
        <ErrorState title="Order not found" message={getErrorMessage(orderQuery.error)} onRetry={() => void orderQuery.refetch()} />
        <Button component={RouterLink} to="/account/orders" startIcon={<ArrowBackIcon />}>
          Back to my orders
        </Button>
      </Box>
    );
  }

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const addressLines = order.shippingAddress ? formatAddressLines(order.shippingAddress) : [];

  return (
    <Box>
      <Button component={RouterLink} to="/account/orders" startIcon={<ArrowBackIcon />} size="small" color="inherit" sx={{ mb: 1.5 }}>
        Back to orders
      </Button>

      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Order {order.orderNumber}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Placed on {formatDateTime(order.placedAt)} · {itemCount} item{itemCount === 1 ? '' : 's'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <StatusChip status={order.status} size="medium" />
          <StatusChip status={order.paymentStatus} size="medium" variant="outlined" />
          <Chip label={humanize(order.paymentMethod)} size="medium" variant="outlined" />
        </Stack>
      </Box>

      {order.status === 'CANCELLED' && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          This order was cancelled{order.cancelReason ? ` — ${order.cancelReason}` : ''}.
          {order.cancelledAt ? ` (${formatDateTime(order.cancelledAt)})` : ''}
        </Alert>
      )}
      {order.status === 'PENDING' && (
        <Alert
          severity="warning"
          sx={{ mb: 2.5 }}
          action={
            order.canPayNow ? (
              <Button color="inherit" size="small" component={RouterLink} to={`/payment?orderId=${order.id}`}>
                Pay now
              </Button>
            ) : undefined
          }
        >
          Awaiting payment. Your items are reserved until {formatDateTime(order.paymentExpiresAt)}.
        </Alert>
      )}
      {order.status === 'DELIVERED' && (
        <Alert severity="success" sx={{ mb: 2.5 }}>
          Delivered{order.deliveredAt ? ` on ${formatDateTime(order.deliveredAt)}` : ''}. Thank you for shopping with us!
        </Alert>
      )}
      {order.activeReturnId != null && (
        <Alert
          severity="warning"
          sx={{ mb: 2.5 }}
          action={
            order.activeReturnStatus === 'REQUESTED' ? (
              <Button color="inherit" size="small" onClick={() => setReturnCancelOpen(true)}>
                Cancel return
              </Button>
            ) : undefined
          }
        >
          Return request #{order.activeReturnId} is <strong>{humanize(order.activeReturnStatus).toLowerCase()}</strong>.
          {order.activeReturnStatus === 'REFUND_INITIATED' || order.activeReturnStatus === 'COMPLETED'
            ? ' Your refund is being processed to the original payment method.'
            : ''}
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 330px' }, alignItems: 'start' }}>
        <Stack spacing={2.5}>
          {/* Items */}
          <Paper sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
              Items in this order
            </Typography>
            <Stack spacing={2} divider={<Divider flexItem />}>
              {order.items.map((item) => (
                <Box
                  key={item.id}
                  sx={{
                    display: 'grid',
                    gap: { xs: 1.25, sm: 1.75 },
                    gridTemplateColumns: { xs: '56px minmax(0, 1fr)', sm: '72px minmax(0, 1fr) auto' },
                    alignItems: 'start',
                  }}
                >
                  <Box
                    component="img"
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.productName}
                    sx={{
                      width: '100%',
                      aspectRatio: '1 / 1',
                      borderRadius: 2,
                      objectFit: 'cover',
                      bgcolor: 'mutedSurface',
                      gridRow: { xs: 'span 2', sm: 'auto' },
                    }}
                  />
                  <Box sx={{ minWidth: 0, gridColumn: { xs: '2', sm: 'auto' } }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {item.productName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      SKU {item.sku}
                      {item.size ? ` · Size ${item.size}` : ''}
                      {item.color ? ` · ${item.color}` : ''}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      Qty {item.quantity} × {formatPrice(item.unitPrice)}
                      {item.mrp > item.unitPrice ? ` (MRP ${formatPrice(item.mrp)})` : ''} · GST {item.taxPercentage}% ({formatPrice(item.taxAmount)})
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, minWidth: 0, gridColumn: { xs: '2', sm: 'auto' } }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                      {formatMoney(item.finalLineTotal)}
                    </Typography>
                    {item.couponDiscount > 0 && (
                      <Typography variant="caption" color="success.main">
                        Coupon −{formatPrice(item.couponDiscount)}
                      </Typography>
                    )}
                  </Box>
                </Box>
              ))}
            </Stack>
          </Paper>

          {/* Shipping */}
          <Paper sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
              Delivery details
            </Typography>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                  Shipping address
                </Typography>
                {order.shippingAddress ? (
                  <Typography variant="body2" color="text.secondary">
                    <strong>{order.shippingAddress.fullName}</strong>
                    <br />
                    {addressLines.map((line) => (
                      <span key={line}>
                        {line}
                        <br />
                      </span>
                    ))}
                    Phone: {order.shippingAddress.phone}
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary">Not available</Typography>
                )}
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                  Shipping
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {order.shippingMethodName ?? 'Standard delivery'}
                  <br />
                  {order.estimatedDeliveryDate ? `Estimated delivery: ${order.estimatedDeliveryDate}` : ''}
                </Typography>
                {order.shipment && (
                  <Box sx={{ mt: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <LocalShippingOutlinedIcon fontSize="small" color="primary" />
                      <StatusChip status={order.shipment.status} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {order.shipment.carrier ? `Carrier: ${order.shipment.carrier}` : ''}
                      {order.shipment.trackingNumber ? ` · Tracking: ${order.shipment.trackingNumber}` : ''}
                    </Typography>
                    {order.shipment.deliveryPartnerName && (
                      <Typography variant="body2" color="text.secondary">
                        Delivery partner: {order.shipment.deliveryPartnerName}
                        {order.shipment.deliveryPartnerPhone ? ` (${order.shipment.deliveryPartnerPhone})` : ''}
                      </Typography>
                    )}
                    <Button
                      component={RouterLink}
                      to={`/account/orders/${order.id}/track`}
                      size="small"
                      sx={{ mt: 0.5, px: 0 }}
                    >
                      View tracking history
                    </Button>
                  </Box>
                )}
                {order.customerNote && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    <strong>Note:</strong> {order.customerNote}
                  </Typography>
                )}
              </Box>
            </Box>
          </Paper>

          {/* Payments */}
          {order.payments.length > 0 && (
            <Paper sx={{ p: { xs: 2, md: 2.5 } }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
                Payment attempts
              </Typography>
              <Stack spacing={1.25}>
                {order.payments.map((payment) => (
                  <Box
                    key={payment.id}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', justifyContent: 'space-between' }}
                  >
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {humanize(payment.method ?? order.paymentMethod)} · {formatMoney(payment.amount)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDateTime(payment.paidAt ?? payment.createdAt)}
                        {payment.gatewayPaymentId ? ` · ${payment.gatewayPaymentId}` : ''}
                      </Typography>
                      {payment.failureReason && (
                        <Typography variant="caption" color="error.main" sx={{ display: 'block' }}>
                          {payment.failureReason}
                        </Typography>
                      )}
                    </Box>
                    <StatusChip status={payment.status} />
                  </Box>
                ))}
              </Stack>
            </Paper>
          )}
        </Stack>

        {/* Summary */}
        <Paper sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 100 } }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
            Order summary
          </Typography>
          <Stack spacing={1.1}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Price ({itemCount} items)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(order.productTotal)}</Typography>
            </Box>
            {order.productDiscount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Product discount</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>− {formatMoney(order.productDiscount)}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(order.subtotal)}</Typography>
            </Box>
            {order.couponDiscount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Coupon ({order.couponCode})</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>− {formatMoney(order.couponDiscount)}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">GST</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(order.taxAmount)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Delivery</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: order.shippingAmount === 0 ? 'success.main' : 'text.primary' }}>
                {order.shippingAmount === 0 ? 'FREE' : formatMoney(order.shippingAmount)}
              </Typography>
            </Box>
          </Stack>
          <Divider sx={{ my: 1.75 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Total</Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>{formatMoney(order.grandTotal)}</Typography>
          </Box>

          <Stack spacing={1.25}>
            {order.canPayNow && (
              <Button component={RouterLink} to={`/payment?orderId=${order.id}`} variant="contained" size="large" startIcon={<PaymentOutlinedIcon />}>
                Pay now
              </Button>
            )}
            <Button component={RouterLink} to={`/account/orders/${order.id}/track`} variant="outlined" startIcon={<LocalShippingOutlinedIcon />}>
              Track order
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<DownloadOutlinedIcon />}
              onClick={() => void handleInvoice()}
              disabled={downloading}
            >
              {downloading ? 'Preparing invoice…' : 'Download invoice'}
            </Button>
            {order.returnable && (
              <Button
                variant="outlined"
                color="warning"
                startIcon={<AssignmentReturnOutlinedIcon />}
                onClick={() => {
                  setReturnReason('');
                  setReturnDescription('');
                  setReturnError(null);
                  setReturnOpen(true);
                }}
              >
                Request return
              </Button>
            )}
            {order.cancellable && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<CancelOutlinedIcon />}
                onClick={() => {
                  setCancelReason('');
                  setCancelError(null);
                  setCancelOpen(true);
                }}
              >
                Cancel order
              </Button>
            )}
          </Stack>
          {order.status === 'DELIVERED' && !order.returnable && order.activeReturnId == null && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              The return window for this order has closed. Contact support if you need help.
            </Typography>
          )}
        </Paper>
      </Box>

      {/* Cancel dialog */}
      <Dialog open={cancelOpen} onClose={cancelling ? undefined : () => setCancelOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Cancel this order?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Cancelling order {order.orderNumber} releases your reserved items. Any online payment will be refunded to the
            original payment method.
          </Typography>
          {cancelError && <Alert severity="error" sx={{ mb: 1.5 }}>{cancelError}</Alert>}
          <TextField
            label="Reason for cancelling"
            fullWidth
            multiline
            minRows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Ordered the wrong size by mistake"
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setCancelOpen(false)} color="inherit" disabled={cancelling}>
            Keep order
          </Button>
          <Button onClick={() => void handleCancel()} variant="contained" color="error" disabled={cancelling}>
            {cancelling ? 'Cancelling…' : 'Cancel order'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Return dialog */}
      <Dialog open={returnOpen} onClose={submittingReturn ? undefined : () => setReturnOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Request a return</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Tell us what went wrong with order {order.orderNumber}. Once approved, we will arrange a pickup and refund
            the amount to your original payment method.
          </Typography>
          {returnError && <Alert severity="error" sx={{ mb: 1.5 }}>{returnError}</Alert>}
          <FormControl fullWidth margin="dense" required>
            <InputLabel id="return-reason-label">Reason</InputLabel>
            <Select
              labelId="return-reason-label"
              label="Reason"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
            >
              {RETURN_REASONS.map((reason) => (
                <MenuItem key={reason} value={reason}>
                  {reason}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Describe the issue"
            fullWidth
            multiline
            minRows={3}
            margin="dense"
            value={returnDescription}
            onChange={(e) => setReturnDescription(e.target.value)}
            placeholder="Share a few details so we can process your return quickly (min. 10 characters)"
            slotProps={{ htmlInput: { maxLength: 1000 } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setReturnOpen(false)} color="inherit" disabled={submittingReturn}>
            Close
          </Button>
          <Button onClick={() => void handleRequestReturn()} variant="contained" disabled={submittingReturn}>
            {submittingReturn ? 'Submitting…' : 'Submit return request'}
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={returnCancelOpen}
        title="Cancel return request?"
        message="If you cancel this return request, your order will be marked as delivered again."
        confirmLabel="Cancel return"
        cancelLabel="Keep request"
        tone="warning"
        loading={cancellingReturn}
        onConfirm={() => void handleCancelReturn()}
        onClose={() => setReturnCancelOpen(false)}
      />
    </Box>
  );
}
