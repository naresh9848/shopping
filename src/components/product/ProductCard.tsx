import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  Skeleton,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { useAddToCart, useAddToWishlist, useRemoveFromWishlist, useWishlist } from '@/hooks/useStore';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import Price from '@/components/common/Price';
import RatingStars from '@/components/common/RatingStars';
import type { ProductSummaryResponse } from '@/types/api';

interface ProductCardProps {
  product: ProductSummaryResponse;
  quickAdd?: boolean;
}

export default function ProductCard({ product, quickAdd = true }: ProductCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useToast();
  const user = useAuthStore((s) => s.user);
  const wishlist = useWishlist();
  const addToWishlist = useAddToWishlist();
  const removeFromWishlist = useRemoveFromWishlist();
  const addToCart = useAddToCart();
  const [imageFailed, setImageFailed] = useState(false);

  const inWishlist = !!wishlist.data?.items.some((item) => item.product.id === product.id);
  const outOfStock = !product.inStock || product.availableStock <= 0;
  const productUrl = `/products/${product.slug}`;

  const toggleWishlist = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    try {
      if (inWishlist) {
        await removeFromWishlist.mutateAsync(product.id);
        notify('Removed from wishlist', 'info');
      } else {
        await addToWishlist.mutateAsync(product.id);
        notify('Added to wishlist', 'success');
      }
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  const handleQuickAdd = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (outOfStock) return;
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity: 1 });
      notify(`${product.name} added to cart`, 'success');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  return (
    <Card
      data-testid="product-card"
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        transition: 'transform 160ms ease, box-shadow 160ms ease',
        '&:hover': { transform: 'translateY(-3px)', boxShadow: 5 },
        '&:hover .quick-add': { opacity: 1, transform: 'translateY(0)' },
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <CardActionArea
          component={RouterLink}
          to={productUrl}
          aria-label={product.name}
          sx={{ display: 'block' }}
        >
          {imageFailed || !product.primaryImageUrl ? (
            <Box
              sx={(theme) => ({
                aspectRatio: '1 / 1',
                display: 'grid',
                placeItems: 'center',
                background:
                  theme.palette.mode === 'dark'
                    ? 'linear-gradient(135deg,#23234b,#2c1f42)'
                    : 'linear-gradient(135deg,#eef2ff,#fdf2f8)',
                color: 'primary.main',
                typography: 'h4',
                fontWeight: 800,
              })}
            >
              {product.name.slice(0, 1)}
            </Box>
          ) : (
            <CardMedia
              component="img"
              image={resolveImageUrl(product.primaryImageUrl)}
              alt={product.name}
              onError={() => setImageFailed(true)}
              sx={{ aspectRatio: '1 / 1', objectFit: 'cover', bgcolor: 'mutedSurface' }}
            />
          )}
        </CardActionArea>

        <Box sx={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 0.5, flexDirection: 'column' }}>
          {product.discountPercent > 0 && (
            <Chip
              size="small"
              label={`${product.discountPercent}% OFF`}
              color="success"
              sx={{ fontWeight: 800 }}
            />
          )}
          {product.featured && (
            <Chip size="small" label="Featured" color="secondary" variant="filled" />
          )}
        </Box>

        <Tooltip title={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}>
          <IconButton
            aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            onClick={toggleWishlist}
            size="small"
            sx={(theme) => ({
              position: 'absolute',
              top: 8,
              right: 8,
              bgcolor: alpha(theme.palette.background.paper, 0.92),
              boxShadow: 1,
              '&:hover': { bgcolor: theme.palette.background.paper },
            })}
          >
            {inWishlist ? <FavoriteIcon fontSize="small" color="error" /> : <FavoriteBorderIcon fontSize="small" />}
          </IconButton>
        </Tooltip>

        {outOfStock && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              bgcolor: 'rgba(17,24,39,0.72)',
              color: '#fff',
              textAlign: 'center',
              py: 0.75,
              typography: 'caption',
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            OUT OF STOCK
          </Box>
        )}

        {quickAdd && !outOfStock && (
          <Button
            className="quick-add"
            onClick={handleQuickAdd}
            disabled={addToCart.isPending}
            size="small"
            variant="contained"
            startIcon={<AddShoppingCartIcon fontSize="small" />}
            sx={{
              position: 'absolute',
              left: { xs: 6, sm: 10 },
              right: { xs: 6, sm: 10 },
              bottom: { xs: 6, sm: 10 },
              opacity: { xs: 1, md: 0 },
              transform: { xs: 'none', md: 'translateY(6px)' },
              transition: 'opacity 160ms ease, transform 160ms ease',
              bgcolor: 'rgba(17,24,39,0.88)',
              color: '#fff',
              whiteSpace: 'nowrap',
              px: { xs: 0.75, sm: 1.5 },
              minHeight: { xs: 32, sm: 36 },
              fontSize: { xs: '0.72rem', sm: '0.78rem' },
              '& .MuiButton-startIcon': {
                mr: { xs: 0.5, sm: 0.75 },
                ml: 0,
                '& svg': { fontSize: { xs: 15, sm: 17 } },
              },
              '&:hover': { bgcolor: '#111827' },
            }}
          >
            {addToCart.isPending ? 'Adding…' : 'Add to cart'}
          </Button>
        )}
      </Box>

      <CardContent sx={{ p: 2, pt: 1.5, display: 'flex', flexDirection: 'column', gap: 0.6, flexGrow: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
          {product.brandName ?? product.categoryName}
        </Typography>
        <Typography
          component={RouterLink}
          to={productUrl}
          variant="subtitle2"
          sx={{
            color: 'text.primary',
            textDecoration: 'none',
            fontWeight: 700,
            lineHeight: 1.35,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: '2.7em',
            '&:hover': { color: 'primary.main' },
          }}
        >
          {product.name}
        </Typography>
        <RatingStars value={product.ratingAverage} count={product.ratingCount} />
        <Box sx={{ mt: 'auto', pt: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Price price={product.price} sellingPrice={product.sellingPrice} discountPercent={product.discountPercent} size="md" />
        </Box>
        {product.availableStock > 0 && product.availableStock <= 5 && (
          <Typography variant="caption" color="warning.main" sx={{ fontWeight: 700 }}>
            Only {product.availableStock} left
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

export function ProductCardSkeleton() {
  return (
    <Card sx={{ height: '100%' }}>
      <Skeleton variant="rectangular" sx={{ aspectRatio: '1 / 1', height: 'auto' }} />
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Skeleton width="35%" height={18} />
        <Skeleton width="90%" height={22} />
        <Skeleton width="55%" height={22} />
        <Skeleton width="45%" height={26} />
      </CardContent>
    </Card>
  );
}

export function productGridSx() {
  return {
    display: 'grid',
    gap: 2.5,
    gridTemplateColumns: {
      xs: 'repeat(2, minmax(0, 1fr))',
      sm: 'repeat(3, minmax(0, 1fr))',
      md: 'repeat(3, minmax(0, 1fr))',
      lg: 'repeat(4, minmax(0, 1fr))',
      xl: 'repeat(5, minmax(0, 1fr))',
    },
  } as const;
}

export { formatPrice };
