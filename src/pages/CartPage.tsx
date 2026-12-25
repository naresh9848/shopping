import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import {
  useCart,
  useClearCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from '@/hooks/useStore';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatMoney, formatPrice } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import QuantitySelector from '@/components/common/QuantitySelector';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import PageContainer from '@/components/layout/PageContainer';

export default function CartPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useToast();
  const user = useAuthStore((s) => s.user);
  const cartQuery = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [pendingItemId, setPendingItemId] = useState<number | null>(null);

  const cart = cartQuery.data;

  const changeQuantity = async (itemId: number, quantity: number) => {
    setPendingItemId(itemId);
    try {
      await updateItem.mutateAsync({ itemId, quantity });
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setPendingItemId(null);
    }
  };

  const handleRemove = async (itemId: number) => {
    setPendingItemId(itemId);
    try {
      await removeItem.mutateAsync(itemId);
      notify('Item removed from cart', 'info');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setPendingItemId(null);
    }
  };

  const handleClear = async () => {
    try {
      await clearCart.mutateAsync();
      setClearDialogOpen(false);
      notify('Cart cleared', 'info');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  if (cartQuery.isLoading) {
    return (
      <PageContainer sx={{ py: 4 }}>
        <LoadingState label="Loading your cart…" />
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

  if (!cart || cart.items.length === 0) {
    return (
      <Container maxWidth="md">
        <EmptyState
          icon={<ShoppingBagOutlinedIcon />}
          title="Your cart is empty"
          description="Looks like you haven't added anything yet. Explore our latest arrivals and best sellers to get started."
          actionLabel="Start shopping"
          onAction={() => navigate('/products')}
        />
      </Container>
    );
  }

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1">
          Shopping cart{' '}
          <Typography component="span" variant="h6" color="text.secondary">
            ({cart.totalItems} item{cart.totalItems === 1 ? '' : 's'})
          </Typography>
        </Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/products')} color="inherit">
          Continue shopping
        </Button>
      </Box>

      {!user && (
        <Alert severity="info" sx={{ mb: 2.5 }}>
          You are shopping as a guest. Your cart is saved on this device —{' '}
          <RouterLink to="/login" state={{ from: location.pathname }} style={{ fontWeight: 700 }}>
            sign in
          </RouterLink>{' '}
          at checkout to merge it with your account.
        </Alert>
      )}

      {cart.hasUnavailableItems && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          Some items in your cart are no longer available in the requested quantity. Update or remove them to proceed.
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gap: 3,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 360px' },
          alignItems: 'start',
        }}
      >
        {/* Items */}
        <Box>
          <Paper sx={{ overflow: 'hidden' }}>
            {cart.items.map((item, index) => {
              const unavailable = !item.available || !item.inStock;
              const maxQty = Math.max(1, Math.min(10, item.availableStock));
              const busy = pendingItemId === item.id;
              return (
                <Box key={item.id} data-testid="cart-item">
                  <Box
                    sx={{
                      p: { xs: 2, sm: 2.5 },
                      display: 'grid',
                      gap: 2,
                      gridTemplateColumns: { xs: '76px minmax(0, 1fr)', sm: '96px minmax(0, 1fr) auto' },
                      alignItems: 'start',
                    }}
                  >
                    <Box
                      component={RouterLink}
                      to={`/products/${item.slug}`}
                      sx={{
                        width: '100%',
                        aspectRatio: '1 / 1',
                        borderRadius: 2.5,
                        overflow: 'hidden',
                        bgcolor: 'mutedSurface',
                        display: 'block',
                        border: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Box
                        component="img"
                        src={resolveImageUrl(item.imageUrl)}
                        alt={item.productName}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        component={RouterLink}
                        to={`/products/${item.slug}`}
                        variant="subtitle1"
                        sx={{ fontWeight: 700, color: 'text.primary', textDecoration: 'none', display: 'block', '&:hover': { color: 'primary.main' } }}
                      >
                        {item.productName}
                      </Typography>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 0.5, flexWrap: 'wrap' }}>
                        {item.size && <Typography variant="body2" color="text.secondary">Size: <strong>{item.size}</strong></Typography>}
                        {item.color && <Typography variant="body2" color="text.secondary">Colour: <strong>{item.color}</strong></Typography>}
                      </Stack>
                      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 0.75 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                          {formatPrice(item.unitPrice)}
                        </Typography>
                        {item.mrp > item.unitPrice && (
                          <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                            {formatPrice(item.mrp)}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary">
                          each · GST {item.taxPercentage}%
                        </Typography>
                      </Box>

                      {unavailable && (
                        <Typography variant="body2" color="error.main" sx={{ mt: 1, fontWeight: 600 }}>
                          {item.availabilityMessage || 'Not enough stock available'}
                        </Typography>
                      )}
                      {!unavailable && item.availableStock <= 5 && (
                        <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 1, fontWeight: 700 }}>
                          Only {item.availableStock} left in stock
                        </Typography>
                      )}

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1.5 }}>
                        <QuantitySelector
                          value={Math.min(item.quantity, maxQty)}
                          onChange={(quantity) => void changeQuantity(item.id, quantity)}
                          min={1}
                          max={maxQty}
                          disabled={busy}
                          ariaLabel={`Quantity for ${item.productName}`}
                        />
                        <Button
                          size="small"
                          color="inherit"
                          startIcon={<DeleteOutlineIcon />}
                          onClick={() => void handleRemove(item.id)}
                          disabled={busy}
                        >
                          Remove
                        </Button>
                      </Box>
                    </Box>

                    <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, gridColumn: { xs: '1 / -1', sm: 'auto' } }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Item total
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        {formatMoney(item.lineTotal)}
                      </Typography>
                    </Box>
                  </Box>
                  {index < cart.items.length - 1 && <Divider />}
                </Box>
              );
            })}
          </Paper>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1.5 }}>
            <Button color="inherit" size="small" onClick={() => navigate('/products')}>
              ← Add more items
            </Button>
            <Button color="error" size="small" onClick={() => setClearDialogOpen(true)} disabled={clearCart.isPending}>
              Clear cart
            </Button>
          </Box>
        </Box>

        {/* Summary */}
        <Paper sx={{ p: 2.75, position: { lg: 'sticky' }, top: { lg: 150 } }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
            Price details
          </Typography>
          <Stack spacing={1.35}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">
                Price ({cart.totalItems} item{cart.totalItems === 1 ? '' : 's'})
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {formatMoney(cart.productTotal)}
              </Typography>
            </Box>
            {cart.productDiscount > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">
                  Product discount
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                  − {formatMoney(cart.productDiscount)}
                </Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">
                Subtotal
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {formatMoney(cart.subtotal)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">
                Estimated GST
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {formatMoney(cart.taxAmount)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">
                Estimated delivery
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: cart.estimatedShipping === 0 ? 'success.main' : 'text.primary' }}>
                {cart.estimatedShipping === 0 ? 'FREE' : formatMoney(cart.estimatedShipping)}
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
              Estimated total
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              {formatMoney(cart.estimatedTotal)}
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<LockOutlinedIcon />}
            disabled={cart.hasUnavailableItems}
            onClick={() => navigate('/checkout')}
          >
            Proceed to checkout
          </Button>

          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2, color: 'text.secondary' }}>
            <LocalShippingOutlinedIcon fontSize="small" />
            <Typography variant="caption">
              Coupons, delivery options and GST are confirmed at checkout. Free delivery on orders above ₹499.
            </Typography>
          </Stack>
        </Paper>
      </Box>

      <ConfirmDialog
        open={clearDialogOpen}
        title="Clear your cart?"
        message="This will remove all items from your cart. You can always add them again later."
        confirmLabel="Clear cart"
        tone="error"
        loading={clearCart.isPending}
        onConfirm={() => void handleClear()}
        onClose={() => setClearDialogOpen(false)}
      />
    </PageContainer>
  );
}
