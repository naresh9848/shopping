import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import CloseIcon from '@mui/icons-material/Close';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import { addressApi, checkoutApi } from '@/api/endpoints';
import { useCart } from '@/hooks/useStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatMoney } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import PageContainer from '@/components/layout/PageContainer';
import AddressFormDialog from '@/components/checkout/AddressFormDialog';
import type { AddressResponse, CheckoutSummaryResponse, PaymentMethod } from '@/types/api';

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: 'UPI', label: 'UPI', hint: 'Google Pay, PhonePe, Paytm, BHIM & more' },
  { value: 'CREDIT_CARD', label: 'Credit card', hint: 'Visa, Mastercard, RuPay, Amex' },
  { value: 'DEBIT_CARD', label: 'Debit card', hint: 'All major Indian banks' },
  { value: 'NET_BANKING', label: 'Net banking', hint: '50+ banks supported' },
  { value: 'WALLET', label: 'Wallet', hint: 'Paytm, PhonePe, Amazon Pay & more' },
  { value: 'COD', label: 'Cash on Delivery', hint: 'Pay in cash or UPI when your order arrives' },
];

function AddressBlock({ address, selected, onSelect, onEdit }: {
  address: AddressResponse;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderRadius: 2.5,
        borderColor: selected ? 'primary.main' : 'divider',
        borderWidth: selected ? 2 : 1,
        bgcolor: selected ? 'selectedSurface' : 'background.paper',
        display: 'flex',
        gap: 1,
        alignItems: 'flex-start',
        minWidth: 0,
      }}
    >
      <Radio
        checked={selected}
        onChange={onSelect}
        value={String(address.id)}
        name="shipping-address"
        slotProps={{ input: { 'aria-label': `Ship to ${address.fullName}, ${address.line1}` } }}
        sx={{ mt: -0.5 }}
      />
      <Box
        sx={{ flexGrow: 1, minWidth: 0, cursor: 'pointer' }}
        onClick={onSelect}
        role="presentation"
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {address.fullName}
          </Typography>
          {address.label && <Chip label={address.label} size="small" variant="outlined" sx={{ height: 20 }} />}
          {address.defaultAddress && <Chip label="Default" size="small" color="primary" variant="outlined" sx={{ height: 20 }} />}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {address.line1}
          {address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state} {address.postalCode}, {address.country}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Phone: {address.phone}
        </Typography>
      </Box>
      <IconButton size="small" aria-label={`Edit address for ${address.fullName}`} onClick={onEdit}>
        <EditOutlinedIcon fontSize="small" />
      </IconButton>
    </Paper>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const cartQuery = useCart();
  const addressesQuery = useQuery({ queryKey: ['addresses'], queryFn: addressApi.list });

  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [addressTouched, setAddressTouched] = useState(false);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressResponse | null>(null);
  const [shippingCode, setShippingCode] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [customerNote, setCustomerNote] = useState('');
  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  const cart = cartQuery.data;
  const addresses = addressesQuery.data ?? [];
  const cartIsEmpty = !!cart && cart.items.length === 0;

  // Preselect the default address once addresses load.
  useEffect(() => {
    if (addressTouched || selectedAddressId != null || addresses.length === 0) return;
    const preferred = addresses.find((a) => a.defaultAddress) ?? addresses[0];
    setSelectedAddressId(preferred.id);
  }, [addresses, selectedAddressId, addressTouched]);

  const summaryParams = useMemo(
    () => ({
      addressId: selectedAddressId ?? undefined,
      shippingMethodCode: shippingCode ?? undefined,
      couponCode: appliedCoupon ?? undefined,
    }),
    [selectedAddressId, shippingCode, appliedCoupon],
  );

  const summaryQuery = useQuery({
    queryKey: ['checkout-summary', summaryParams],
    queryFn: () => checkoutApi.summary(summaryParams),
    enabled: !!cart && cart.items.length > 0 && !redirecting,
    staleTime: 0,
    retry: false,
    placeholderData: keepPreviousData,
  });

  const summary: CheckoutSummaryResponse | undefined = summaryQuery.data;

  // Default the shipping method to whatever the server selected.
  useEffect(() => {
    if (summary && !shippingCode && summary.shippingMethodCode) {
      setShippingCode(summary.shippingMethodCode);
    }
  }, [summary, shippingCode]);

  const openAddAddress = () => {
    setEditingAddress(null);
    setAddressDialogOpen(true);
  };

  const openEditAddress = (address: AddressResponse) => {
    setEditingAddress(address);
    setAddressDialogOpen(true);
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    setCouponError(null);
    if (!code) {
      setCouponError('Enter a coupon code to apply');
      return;
    }
    setCheckingCoupon(true);
    try {
      const preview = await checkoutApi.summary({
        addressId: selectedAddressId ?? undefined,
        shippingMethodCode: shippingCode ?? undefined,
        couponCode: code,
      });
      if (preview.couponApplied) {
        setAppliedCoupon(code);
        setCouponInput(code);
        notify(`Coupon ${code} applied — you saved ${formatMoney(preview.couponDiscount)}`, 'success');
      } else {
        setAppliedCoupon(null);
        setCouponError(preview.couponMessage || 'This coupon is not applicable to your cart');
      }
    } catch (error) {
      setCouponError(getErrorMessage(error));
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
  };

  const placeOrder = async () => {
    setPlaceError(null);
    if (!selectedAddressId) {
      setPlaceError('Please select a delivery address');
      return;
    }
    if (!shippingCode) {
      setPlaceError('Please choose a delivery method');
      return;
    }
    if (summary && !summary.addressValid) {
      setPlaceError('The selected address is not serviceable. Please choose another address.');
      return;
    }
    setPlacing(true);
    try {
      const result = await checkoutApi.placeOrder({
        addressId: selectedAddressId,
        shippingMethodCode: shippingCode,
        couponCode: appliedCoupon ?? undefined,
        paymentMethod,
        customerNote: customerNote.trim() || undefined,
      });
      setRedirecting(true);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      notify(`Order ${result.orderNumber} placed`, 'success');
      if (result.requiresPayment) {
        navigate(`/payment?orderId=${result.orderId}`, { replace: true });
      } else {
        navigate(`/order-success?orderId=${result.orderId}`, { replace: true });
      }
    } catch (error) {
      const message = getErrorMessage(error, 'We could not place your order. Please review your cart and try again.');
      setPlaceError(message);
      notify(message, 'error');
      // Stock or pricing may have changed on the server — refresh totals and cart.
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      void summaryQuery.refetch();
    } finally {
      setPlacing(false);
    }
  };

  if (cartQuery.isLoading) {
    return (
      <PageContainer sx={{ py: 4 }}>
        <LoadingState label="Preparing checkout…" />
      </PageContainer>
    );
  }

  if (cartQuery.isError) {
    return (
      <PageContainer sx={{ py: 4 }}>
        <ErrorState message="We couldn't load your cart." onRetry={() => void cartQuery.refetch()} />
      </PageContainer>
    );
  }

  if (cartIsEmpty && !redirecting) {
    return (
      <Container maxWidth="md">
        <EmptyState
          icon={<ShoppingBagOutlinedIcon />}
          title="Your cart is empty"
          description="Add a few items to your cart before heading to checkout."
          actionLabel="Browse products"
          onAction={() => navigate('/products')}
        />
      </Container>
    );
  }

  if (summaryQuery.isLoading && !summary) {
    return (
      <PageContainer sx={{ py: 4 }}>
        <LoadingState label="Calculating your order totals…" />
      </PageContainer>
    );
  }

  if (summaryQuery.isError && !summary) {
    return (
      <PageContainer sx={{ py: 4 }}>
        <ErrorState
          title="Checkout unavailable"
          message={getErrorMessage(summaryQuery.error)}
          onRetry={() => void summaryQuery.refetch()}
        />
      </PageContainer>
    );
  }

  if (!summary) return null;

  const summaryUpdating = summaryQuery.isFetching;
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? null;
  const couponRejected = !!appliedCoupon && !summary.couponApplied && !summaryUpdating;

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4 } }}>
      <Typography variant="h4" component="h1" sx={{ mb: 0.5 }}>
        Secure checkout
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Review your delivery details, choose how you want to pay, and place your order.
      </Typography>

      {placeError && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setPlaceError(null)}>
          {placeError}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 380px' },
          alignItems: 'start',
        }}
      >
        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          {/* 1. Address */}
          <Paper sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', mb: 2, gap: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: '1.05rem', sm: '1.25rem' }, minWidth: 0 }}>
                1. Delivery address
              </Typography>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={openAddAddress}
                variant="outlined"
                sx={{ flexShrink: 0, whiteSpace: 'nowrap', px: { xs: 1.25, sm: 1.75 } }}
              >
                Add new address
              </Button>
            </Box>

            {addressesQuery.isLoading ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
                <CircularProgress size={18} /> Loading addresses…
              </Box>
            ) : addresses.length === 0 ? (
              <Alert
                severity="info"
                action={
                  <Button color="inherit" size="small" onClick={openAddAddress}>
                    Add address
                  </Button>
                }
              >
                You don&apos;t have a saved address yet. Add one to continue.
              </Alert>
            ) : (
              <Stack spacing={1.25}>
                {addresses.map((address) => (
                  <AddressBlock
                    key={address.id}
                    address={address}
                    selected={selectedAddressId === address.id}
                    onSelect={() => {
                      setAddressTouched(true);
                      setSelectedAddressId(address.id);
                    }}
                    onEdit={() => openEditAddress(address)}
                  />
                ))}
              </Stack>
            )}
            {selectedAddress && summary.warnings.length > 0 && (
              <Alert severity="warning" sx={{ mt: 1.5 }}>
                {summary.warnings.join(' ')}
              </Alert>
            )}
          </Paper>

          {/* 2. Delivery method */}
          <Paper sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              2. Delivery method
            </Typography>
            <RadioGroup
              value={shippingCode ?? ''}
              onChange={(e) => setShippingCode(e.target.value)}
              aria-label="Delivery method"
            >
              <Stack spacing={1.25}>
                {summary.shippingMethods
                  .filter((method) => method.active)
                  .map((method) => {
                    const selected = shippingCode === method.code;
                    return (
                      <Paper
                        key={method.id}
                        variant="outlined"
                        sx={{
                          p: 1.75,
                          borderRadius: 2.5,
                          borderColor: selected ? 'primary.main' : 'divider',
                          borderWidth: selected ? 2 : 1,
                          bgcolor: selected ? 'selectedSurface' : 'background.paper',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                          <FormControlLabel
                            value={method.code}
                            control={<Radio size="small" sx={{ mt: -0.25 }} />}
                            sx={{ m: 0, flexGrow: 1, alignItems: 'flex-start', '& .MuiFormControlLabel-label': { flexGrow: 1 } }}
                            label={
                              <Box>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                    {method.name}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={method.effectiveCharge === 0 ? 'FREE' : formatMoney(method.effectiveCharge)}
                                    color={method.effectiveCharge === 0 ? 'success' : 'default'}
                                    variant={method.effectiveCharge === 0 ? 'filled' : 'outlined'}
                                    sx={{ height: 22 }}
                                  />
                                </Box>
                                {method.description && (
                                  <Typography variant="body2" color="text.secondary">
                                    {method.description}
                                  </Typography>
                                )}
                                <Typography variant="caption" color="text.secondary">
                                  {method.estimatedDaysMin === method.estimatedDaysMax
                                    ? `${method.estimatedDaysMin} day delivery`
                                    : `${method.estimatedDaysMin}–${method.estimatedDaysMax} days`}
                                  {method.estimatedDeliveryDate ? ` · Arrives by ${formatDate(method.estimatedDeliveryDate)}` : ''}
                                </Typography>
                              </Box>
                            }
                          />
                          <LocalShippingOutlinedIcon sx={{ color: 'text.disabled', mt: 0.75 }} fontSize="small" />
                        </Box>
                      </Paper>
                    );
                  })}
              </Stack>
            </RadioGroup>
          </Paper>

          {/* 3. Payment method */}
          <Paper sx={{ p: { xs: 2, md: 2.75 }, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
              3. Payment method
            </Typography>
            <RadioGroup
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              aria-label="Payment method"
            >
              <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
                {PAYMENT_OPTIONS.map((option) => {
                  const selected = paymentMethod === option.value;
                  return (
                    <Paper
                      key={option.value}
                      variant="outlined"
                      sx={{
                        borderRadius: 2.5,
                        borderColor: selected ? 'primary.main' : 'divider',
                        borderWidth: selected ? 2 : 1,
                        bgcolor: selected ? 'selectedSurface' : 'background.paper',
                      }}
                    >
                      <FormControlLabel
                        value={option.value}
                        control={<Radio size="small" />}
                        sx={{ m: 0, p: 1.5, width: '100%', alignItems: 'flex-start' }}
                        label={
                          <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                              {option.label}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {option.hint}
                            </Typography>
                          </Box>
                        }
                      />
                    </Paper>
                  );
                })}
              </Box>
            </RadioGroup>
            {paymentMethod === 'COD' ? (
              <Alert severity="info" sx={{ mt: 2 }}>
                Pay {formatMoney(summary.grandTotal)} in cash or UPI at the time of delivery. Please keep exact change handy.
              </Alert>
            ) : (
              <Alert severity="info" sx={{ mt: 2 }}>
                You&apos;ll complete this payment securely via Razorpay on the next screen. Your order is confirmed once the payment succeeds.
              </Alert>
            )}

            <TextField
              label="Order note (optional)"
              placeholder="Delivery instructions, landmark, gift message…"
              fullWidth
              multiline
              minRows={2}
              margin="normal"
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
          </Paper>
        </Stack>

        {/* Summary */}
        <Paper sx={{ p: 2.75, position: { lg: 'sticky' }, top: { lg: 150 }, minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
            Order summary
          </Typography>

          <Stack spacing={1.5} sx={{ maxHeight: 230, overflowY: 'auto', pr: 0.5, mb: 2 }}>
            {summary.items.map((item) => (
              <Box key={`${item.productId}-${item.size ?? ''}-${item.color ?? ''}`} sx={{ display: 'flex', gap: 1.25, alignItems: 'center' }}>
                <Box
                  component="img"
                  src={resolveImageUrl(item.imageUrl)}
                  alt={item.productName}
                  sx={{ width: 48, height: 48, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }}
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
                <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
                  {formatMoney(item.lineTotal)}
                </Typography>
              </Box>
            ))}
          </Stack>

          <Divider sx={{ mb: 2 }} />

          {/* Coupon */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <LocalOfferOutlinedIcon fontSize="small" color="primary" /> Apply coupon
            </Typography>
            {appliedCoupon ? (
              <Box
                sx={(theme) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: alpha(theme.palette.success.main, 0.1),
                  border: '1px dashed',
                  borderColor: 'success.main',
                })}
              >
                <Chip label={appliedCoupon} color="success" size="small" sx={{ fontWeight: 800 }} />
                <Typography variant="body2" sx={{ flexGrow: 1, color: 'success.main', fontWeight: 600 }}>
                  {summary.couponApplied ? `You saved ${formatMoney(summary.couponDiscount)}` : 'Checking…'}
                </Typography>
                <IconButton size="small" aria-label="Remove coupon" onClick={handleRemoveCoupon}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  size="small"
                  placeholder="e.g. WELCOME10"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleApplyCoupon();
                    }
                  }}
                  slotProps={{ htmlInput: { 'aria-label': 'Coupon code', maxLength: 40 } }}
                  sx={{ flexGrow: 1, minWidth: 0 }}
                />
                <Button
                  variant="outlined"
                  onClick={() => void handleApplyCoupon()}
                  disabled={checkingCoupon}
                  sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                >
                  {checkingCoupon ? 'Applying…' : 'Apply'}
                </Button>
              </Box>
            )}
            {couponError && (
              <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.75 }}>
                {couponError}
              </Typography>
            )}
            {couponRejected && (
              <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.75 }}>
                {summary.couponMessage || 'This coupon is no longer applicable to your order.'}
              </Typography>
            )}
            {!appliedCoupon && !couponError && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                Try WELCOME10, FLAT200 or FESTIVE5
              </Typography>
            )}
          </Box>

          <Divider sx={{ mb: 2 }} />

          <Stack spacing={1.2}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Price ({summary.totalItems} item{summary.totalItems === 1 ? '' : 's'})</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(summary.productTotal)}</Typography>
            </Box>
            {summary.productDiscount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Product discount</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>− {formatMoney(summary.productDiscount)}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Subtotal</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(summary.subtotal)}</Typography>
            </Box>
            {summary.couponApplied && summary.couponDiscount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Coupon ({summary.couponCode})</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>− {formatMoney(summary.couponDiscount)}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">GST</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{formatMoney(summary.taxAmount)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">
                Delivery{summary.shippingMethodName ? ` (${summary.shippingMethodName})` : ''}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: summary.shippingAmount === 0 ? 'success.main' : 'text.primary' }}>
                {summary.shippingAmount === 0 ? 'FREE' : formatMoney(summary.shippingAmount)}
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Total payable</Typography>
            <Box sx={{ textAlign: 'right' }}>
              <Typography variant="h5" sx={{ fontWeight: 800 }} data-testid="grand-total">
                {formatMoney(summary.grandTotal)}
              </Typography>
              {summaryUpdating && (
                <Typography variant="caption" color="text.secondary">Updating…</Typography>
              )}
            </Box>
          </Box>
          {summary.estimatedDeliveryDate && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Estimated delivery by {formatDate(summary.estimatedDeliveryDate)}
            </Typography>
          )}

          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={placing ? <CircularProgress size={18} color="inherit" /> : <LockOutlinedIcon />}
            disabled={placing || summaryUpdating || !selectedAddressId || !shippingCode || (!!appliedCoupon && !summary.couponApplied)}
            onClick={() => void placeOrder()}
            sx={{ mt: 1 }}
          >
            {placing ? 'Placing your order…' : paymentMethod === 'COD' ? 'Place order (COD)' : `Pay ${formatMoney(summary.grandTotal)}`}
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25, textAlign: 'center' }}>
            By placing this order you agree to our{' '}
            <a href="/page/terms" style={{ color: 'inherit' }}>Terms</a> and{' '}
            <a href="/page/return-policy" style={{ color: 'inherit' }}>Return Policy</a>.
          </Typography>
        </Paper>
      </Box>

      <AddressFormDialog
        open={addressDialogOpen}
        initial={editingAddress}
        onClose={() => setAddressDialogOpen(false)}
        onSaved={(saved) => {
          setAddressTouched(true);
          setSelectedAddressId(saved.id);
        }}
      />
    </PageContainer>
  );
}
