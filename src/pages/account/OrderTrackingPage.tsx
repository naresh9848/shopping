import { Link as RouterLink, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  Step,
  StepConnector,
  stepConnectorClasses,
  StepLabel,
  Stepper,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { orderApi } from '@/api/endpoints';
import { formatAddressLines, formatDateTime, formatMoney, humanize } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import { getErrorMessage } from '@/lib/errors';
import StatusChip from '@/components/common/StatusChip';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';

const HAPPY_FLOW = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const FLOW_LABELS: Record<string, string> = {
  PENDING: 'Order placed',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
};

function activeStep(status: string): number {
  if (status === 'CANCELLED') return 0;
  const idx = HAPPY_FLOW.indexOf(status);
  if (idx >= 0) return idx;
  // Return states mean the order was delivered.
  if (status.startsWith('RETURN') || status === 'REFUNDED' || status === 'RETURN_REQUESTED') return HAPPY_FLOW.length;
  return 0;
}

export default function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = id && /^\d+$/.test(id) ? Number(id) : null;
  const theme = useTheme();
  const compactStepper = useMediaQuery(theme.breakpoints.down('md'));

  const tracking = useQuery({
    queryKey: ['order-tracking', orderId],
    queryFn: () => orderApi.tracking(orderId as number),
    enabled: orderId != null,
    refetchInterval: 30_000,
  });
  const data = tracking.data;

  if (orderId == null) {
    return <ErrorState title="Invalid order" message="This tracking link is not valid." />;
  }

  if (tracking.isLoading) return <LoadingState label="Loading tracking details…" />;

  if (tracking.isError || !data) {
    return (
      <Box>
        <ErrorState
          title="Tracking unavailable"
          message={getErrorMessage(tracking.error, "We couldn't load tracking for this order.")}
          onRetry={() => void tracking.refetch()}
        />
        <Button component={RouterLink} to="/account/orders" startIcon={<ArrowBackIcon />}>
          Back to my orders
        </Button>
      </Box>
    );
  }

  const step = activeStep(data.orderStatus);
  const cancelled = data.orderStatus === 'CANCELLED';
  const events = [...data.events].sort(
    (a, b) => new Date(b.eventTime).getTime() - new Date(a.eventTime).getTime(),
  );
  const addressLines = data.shippingAddress ? formatAddressLines(data.shippingAddress) : [];

  return (
    <Box>
      <Button
        component={RouterLink}
        to={`/account/orders/${data.orderId}`}
        startIcon={<ArrowBackIcon />}
        size="small"
        color="inherit"
        sx={{ mb: 1.5 }}
      >
        Back to order
      </Button>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            Track order {data.orderNumber}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Placed on {formatDateTime(data.placedAt)}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <StatusChip status={data.orderStatus} size="medium" />
          <StatusChip status={data.paymentStatus} size="medium" variant="outlined" />
        </Stack>
      </Box>

      {cancelled ? (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          This order was cancelled, so it is no longer being delivered.
        </Alert>
      ) : (
        <Paper sx={{ p: { xs: 2, md: 3 }, mb: 2.5 }}>
          <Stepper
            orientation={compactStepper ? 'vertical' : 'horizontal'}
            alternativeLabel={!compactStepper}
            activeStep={step}
            connector={<StepConnector />}
            sx={{
              '& .MuiStepConnector-line': { borderColor: 'divider' },
              [`& .${stepConnectorClasses.active}`]: { '& .MuiStepConnector-line': { borderColor: 'primary.main' } },
            }}
          >
            {HAPPY_FLOW.map((status, index) => (
              <Step key={status} completed={index < step}>
                <StepLabel
                  icon={
                    index < step ? (
                      <CheckCircleIcon color="primary" />
                    ) : (
                      <RadioButtonUncheckedIcon color={index === step ? 'primary' : 'disabled'} />
                    )
                  }
                  sx={{
                    '& .MuiStepLabel-label': {
                      typography: compactStepper ? 'body2' : 'caption',
                      fontWeight: 600,
                      mt: compactStepper ? 0 : 0.5,
                    },
                  }}
                >
                  {FLOW_LABELS[status]}
                </StepLabel>
              </Step>
            ))}
          </Stepper>
        </Paper>
      )}

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 320px' }, alignItems: 'start' }}>
        <Stack spacing={2.5}>
          {/* Shipment info */}
          <Paper sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
              Shipment
            </Typography>
            {data.shipmentStatus || data.carrier || data.trackingNumber ? (
              <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Shipment status</Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <StatusChip status={data.shipmentStatus} />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Carrier</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{data.carrier ?? '—'}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Tracking number</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                    {data.trackingNumber ?? '—'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Shipment number</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{data.shipmentNumber ?? '—'}</Typography>
                </Box>
                {data.deliveryPartnerName && (
                  <Box>
                    <Typography variant="caption" color="text.secondary">Delivery partner</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {data.deliveryPartnerName}
                      {data.deliveryPartnerPhone ? ` · ${data.deliveryPartnerPhone}` : ''}
                    </Typography>
                  </Box>
                )}
                <Box>
                  <Typography variant="caption" color="text.secondary">Estimated delivery</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {data.estimatedDeliveryDate ?? '—'}
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Alert severity="info">
                Your order hasn&apos;t shipped yet. We&apos;ll add carrier and tracking details here as soon as it is dispatched.
              </Alert>
            )}
          </Paper>

          {/* Timeline */}
          <Paper sx={{ p: { xs: 2, md: 2.5 } }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              Tracking history
            </Typography>
            {events.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No tracking events yet. Updates will appear here once your order is on the move.
              </Typography>
            ) : (
              <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {events.map((event, index) => {
                  const latest = index === 0;
                  return (
                    <Box component="li" key={`${event.status}-${event.eventTime}-${index}`} sx={{ display: 'flex', gap: 2, pb: index === events.length - 1 ? 0 : 2.5, position: 'relative' }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            mt: 0.6,
                            bgcolor: latest ? 'primary.main' : 'grey.400',
                            boxShadow: latest ? '0 0 0 4px rgba(79,70,229,0.15)' : 'none',
                            flexShrink: 0,
                          }}
                        />
                        {index < events.length - 1 && (
                          <Box sx={{ width: 2, flexGrow: 1, bgcolor: 'divider', mt: 0.5 }} />
                        )}
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {humanize(event.status)}
                          </Typography>
                          {latest && <Chip label="Latest" size="small" color="primary" sx={{ height: 20 }} />}
                        </Box>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          {formatDateTime(event.eventTime)}
                          {event.location ? ` · ${event.location}` : ''}
                        </Typography>
                        {event.remarks && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {event.remarks}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            )}
          </Paper>
        </Stack>

        <Stack spacing={2.5}>
          <Paper sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <LocalShippingOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                Delivery address
              </Typography>
            </Stack>
            {data.shippingAddress ? (
              <Typography variant="body2" color="text.secondary">
                <strong>{data.shippingAddress.fullName}</strong>
                <br />
                {addressLines.map((line) => (
                  <span key={line}>
                    {line}
                    <br />
                  </span>
                ))}
                Phone: {data.shippingAddress.phone}
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary">Not available</Typography>
            )}
          </Paper>

          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>
              Items ({data.items.reduce((sum, item) => sum + item.quantity, 0)})
            </Typography>
            <Stack spacing={1.5} divider={<Divider flexItem />}>
              {data.items.map((item) => (
                <Box key={item.id} sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}>
                  <Box
                    component="img"
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.productName}
                    sx={{ width: 46, height: 46, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }}
                  />
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {item.productName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Qty {item.quantity}
                      {item.size ? ` · ${item.size}` : ''}
                      {item.color ? ` · ${item.color}` : ''}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatMoney(item.finalLineTotal)}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
