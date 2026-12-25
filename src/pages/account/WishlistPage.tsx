import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { useAddToCart, useRemoveFromWishlist, useWishlist } from '@/hooks/useStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import Price from '@/components/common/Price';
import RatingStars from '@/components/common/RatingStars';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import AccountPageHeading from '@/components/account/AccountPageHeading';

export default function WishlistPage() {
  const wishlist = useWishlist();
  const removeFromWishlist = useRemoveFromWishlist();
  const addToCart = useAddToCart();
  const { notify } = useToast();
  const [pendingId, setPendingId] = useState<number | null>(null);

  const handleRemove = async (productId: number) => {
    setPendingId(productId);
    try {
      await removeFromWishlist.mutateAsync(productId);
      notify('Removed from wishlist', 'info');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setPendingId(null);
    }
  };

  const handleMoveToCart = async (productId: number, name: string) => {
    setPendingId(productId);
    try {
      await addToCart.mutateAsync({ productId, quantity: 1 });
      await removeFromWishlist.mutateAsync(productId);
      notify(`${name} moved to your cart`, 'success');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <Box>
      <AccountPageHeading
        icon={<FavoriteBorderIcon />}
        title="My wishlist"
        subtitle={
          wishlist.data?.totalItems
            ? `${wishlist.data.totalItems} saved item${wishlist.data.totalItems === 1 ? '' : 's'} — move them to your cart when you're ready.`
            : 'Save products you love and find them here later.'
        }
      />

      {wishlist.isLoading ? (
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={190} sx={{ borderRadius: 3 }} />
          ))}
        </Box>
      ) : wishlist.isError ? (
        <ErrorState message="We couldn't load your wishlist." onRetry={() => void wishlist.refetch()} />
      ) : (wishlist.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          icon={<FavoriteBorderIcon />}
          title="Your wishlist is empty"
          description="Tap the heart on any product to save it here for later."
          actionLabel="Discover products"
          actionTo="/products"
        />
      ) : (
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {wishlist.data?.items.map(({ product, id }) => {
            const outOfStock = !product.inStock || product.availableStock <= 0;
            const busy = pendingId === product.id;
            return (
              <Card
                key={id}
                data-testid="wishlist-item"
                sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, overflow: 'hidden' }}
              >
                <Box
                  component={RouterLink}
                  to={`/products/${product.slug}`}
                  sx={{ width: { xs: '100%', sm: 140, md: 132 }, flexShrink: 0, bgcolor: 'mutedSurface', display: 'block' }}
                >
                  <CardMedia
                    component="img"
                    image={resolveImageUrl(product.primaryImageUrl)}
                    alt={product.name}
                    sx={{
                      width: '100%',
                      height: { xs: 190, sm: '100%' },
                      minHeight: { sm: 170 },
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                </Box>
                <CardContent sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.5, '&:last-child': { pb: 2 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
                    <Typography
                      component={RouterLink}
                      to={`/products/${product.slug}`}
                      variant="subtitle2"
                      sx={{ fontWeight: 700, color: 'text.primary', textDecoration: 'none', '&:hover': { color: 'primary.main' } }}
                    >
                      {product.name}
                    </Typography>
                    <IconButton
                      size="small"
                      aria-label={`Remove ${product.name} from wishlist`}
                      onClick={() => void handleRemove(product.id)}
                      disabled={busy}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Box>
                  <RatingStars value={product.ratingAverage} count={product.ratingCount} />
                  <Price price={product.price} sellingPrice={product.sellingPrice} discountPercent={product.discountPercent} size="sm" />
                  <Box sx={{ mt: 0.5 }}>
                    {outOfStock ? (
                      <Chip label="Out of stock" size="small" color="error" variant="outlined" />
                    ) : (
                      <Typography variant="caption" color="success.main" sx={{ fontWeight: 700 }}>
                        In stock · {formatPrice(product.sellingPrice)}
                      </Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 1.25 }}>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<AddShoppingCartIcon fontSize="small" />}
                      disabled={outOfStock || busy}
                      onClick={() => void handleMoveToCart(product.id, product.name)}
                      sx={{ whiteSpace: 'nowrap' }}
                    >
                      Move to cart
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
