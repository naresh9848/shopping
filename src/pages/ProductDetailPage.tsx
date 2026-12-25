import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Container,
  IconButton,
  Link,
  Paper,
  Skeleton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FlashOnOutlinedIcon from '@mui/icons-material/FlashOnOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CachedOutlinedIcon from '@mui/icons-material/CachedOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { catalogApi } from '@/api/endpoints';
import {
  useAddToCart,
  useAddToWishlist,
  useRemoveFromWishlist,
  useStoreSettings,
  useWishlist,
} from '@/hooks/useStore';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage, normalizeApiError } from '@/lib/errors';
import { resolveImageUrl, PLACEHOLDER_IMAGE } from '@/lib/images';
import Price from '@/components/common/Price';
import RatingStars from '@/components/common/RatingStars';
import QuantitySelector from '@/components/common/QuantitySelector';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ProductGrid from '@/components/product/ProductGrid';
import PageContainer from '@/components/layout/PageContainer';
import ReviewSection from '@/components/product/ReviewSection';

/** Picks dark or light text so colour-name pills stay readable on any swatch. */
function readableTextOn(hex?: string | null): string {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return '#ffffff';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 158 ? '#1f2937' : '#ffffff';
}

function swatchHex(hex?: string | null): string {
  return hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#94a3b8';
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useToast();
  const settings = useStoreSettings();
  const user = useAuthStore((s) => s.user);

  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [imageFailed, setImageFailed] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const productQuery = useQuery({
    queryKey: ['product', slug],
    queryFn: () => catalogApi.product(slug as string),
    enabled: !!slug,
  });
  const product = productQuery.data;

  const related = useQuery({
    queryKey: ['related', product?.id],
    queryFn: () => catalogApi.related(product!.id, 4),
    enabled: !!product,
  });

  const wishlist = useWishlist();
  const addToWishlist = useAddToWishlist();
  const removeFromWishlist = useRemoveFromWishlist();
  const addToCart = useAddToCart();

  const gallery = useMemo(() => {
    const placeholder = {
      id: -1,
      url: PLACEHOLDER_IMAGE,
      altText: product?.name ?? 'Product image',
      color: null,
      sortOrder: 0,
      primary: true,
    };
    if (!product) return [placeholder];
    const all = product.images.length > 0 ? product.images : [placeholder];
    if (color) {
      const matching = all.filter((image) => image.color === color);
      if (matching.length > 0) return matching;
      const shared = all.filter((image) => !image.color);
      if (shared.length > 0) return shared;
    }
    return all;
  }, [product, color]);

  // Reset selections whenever a different product is opened.
  useEffect(() => {
    setActiveImage(0);
    setSize(null);
    setColor(null);
    setQuantity(1);
    setImageFailed(false);
  }, [product?.id]);

  useEffect(() => {
    if (activeImage >= gallery.length) setActiveImage(0);
  }, [gallery.length, activeImage]);

  // Selecting another colour swaps the gallery to that colour's own photos.
  useEffect(() => {
    setActiveImage(0);
    setImageFailed(false);
  }, [color]);

  if (productQuery.isLoading) {
    return (
      <PageContainer sx={{ py: 4 }}>
        <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
          <Box>
            <Skeleton variant="rounded" sx={{ aspectRatio: '1 / 1', height: 'auto', borderRadius: 4 }} />
          </Box>
          <Box>
            <Skeleton width="30%" height={24} />
            <Skeleton width="85%" height={48} sx={{ mt: 1 }} />
            <Skeleton width="45%" height={36} sx={{ mt: 1.5 }} />
            <Skeleton variant="rounded" height={56} sx={{ mt: 3 }} />
            <Skeleton variant="rounded" height={120} sx={{ mt: 2 }} />
            <Skeleton variant="rounded" height={52} sx={{ mt: 3 }} />
          </Box>
        </Box>
      </PageContainer>
    );
  }

  if (productQuery.isError || !product) {
    const status = productQuery.error ? normalizeApiError(productQuery.error).status : 0;
    if (status === 404) {
      return (
        <Container maxWidth="md">
          <EmptyState
            title="Product not found"
            description="This product may have been removed or is no longer available."
            actionLabel="Browse products"
            onAction={() => navigate('/products')}
          />
        </Container>
      );
    }
    return (
      <Container maxWidth="md">
        <ErrorState message="We couldn't load this product." onRetry={() => void productQuery.refetch()} />
      </Container>
    );
  }

  const outOfStock = product.availableStock <= 0 || product.stockStatus === 'OUT_OF_STOCK';
  const lowStock = !outOfStock && product.availableStock <= Math.min(Math.max(product.lowStockThreshold, 1), 10);
  const maxQty = Math.max(1, Math.min(10, product.availableStock));
  const inWishlist = !!wishlist.data?.items.some((item) => item.product.id === product.id);
  const activeImageObj = gallery[Math.min(activeImage, gallery.length - 1)];
  const showFallback = imageFailed || !activeImageObj?.url;
  const canSlide = gallery.length > 1;

  const showImage = (index: number) => {
    setActiveImage(((index % gallery.length) + gallery.length) % gallery.length);
    setImageFailed(false);
  };
  const showPrevImage = () => showImage(activeImage - 1);
  const showNextImage = () => showImage(activeImage + 1);

  const handleGalleryTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };
  const handleGalleryTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current == null || !canSlide) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 45) return;
    if (delta < 0) showNextImage();
    else showPrevImage();
  };

  const validateSelections = (): boolean => {
    if (outOfStock) {
      notify('This product is currently out of stock', 'warning');
      return false;
    }
    if (product.sizes.length > 0 && !size) {
      notify('Please select a size', 'warning');
      return false;
    }
    if (product.colors.length > 0 && !color) {
      notify('Please select a colour', 'warning');
      return false;
    }
    return true;
  };

  const handleAddToCart = async () => {
    if (!validateSelections()) return;
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity, size, color });
      notify(`${product.name} added to cart`, 'success');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  const handleBuyNow = async () => {
    if (!validateSelections()) return;
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity, size, color });
      navigate('/checkout');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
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

  const busy = addToCart.isPending;

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 4 } }}>
      <Breadcrumbs sx={{ mb: 2.5, typography: 'body2' }}>
        <Link component={RouterLink} to="/" color="inherit">
          Home
        </Link>
        <Link component={RouterLink} to={`/category/${product.categorySlug}`} color="inherit">
          {product.categoryName}
        </Link>
        <Typography color="text.primary" noWrap sx={{ maxWidth: 260 }}>
          {product.name}
        </Typography>
      </Breadcrumbs>

      <Box sx={{ display: 'grid', gap: { xs: 3, md: 5 }, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
        {/* Gallery */}
        <Box sx={{ width: '100%', maxWidth: { md: 620, xl: 680 }, mx: { md: 'auto' } }}>
          <Box sx={{ position: 'sticky', top: 150 }}>
            <Paper
              role="group"
              aria-roledescription="carousel"
              aria-label={`${product.name} image gallery`}
              onTouchStart={handleGalleryTouchStart}
              onTouchEnd={handleGalleryTouchEnd}
              sx={{
                overflow: 'hidden',
                borderRadius: 4,
                bgcolor: 'mutedSurface',
                position: 'relative',
                aspectRatio: '1 / 1',
                display: 'grid',
                placeItems: 'center',
                '@keyframes galleryFade': {
                  from: { opacity: 0.35, transform: 'scale(0.985)' },
                  to: { opacity: 1, transform: 'scale(1)' },
                },
              }}
            >
              {showFallback ? (
                <Box sx={{ textAlign: 'center', color: 'text.secondary' }}>
                  <Typography variant="h2" sx={{ fontWeight: 800, color: 'primary.main' }}>
                    {product.name.slice(0, 1)}
                  </Typography>
                  <Typography variant="body2">Image coming soon</Typography>
                </Box>
              ) : (
                <Box
                  key={`${activeImageObj.id}-${activeImage}`}
                  component="img"
                  src={resolveImageUrl(activeImageObj.url)}
                  alt={activeImageObj.altText || product.name}
                  onError={() => setImageFailed(true)}
                  sx={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    p: { xs: 1.5, sm: 2 },
                    animation: 'galleryFade 260ms ease',
                    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                  }}
                />
              )}
              {product.discountPercent > 0 && (
                <Chip
                  label={`${product.discountPercent}% OFF`}
                  color="success"
                  sx={{ position: 'absolute', top: 16, left: 16, fontWeight: 800 }}
                />
              )}

              {canSlide && (
                <>
                  <IconButton
                    size="small"
                    aria-label="Previous image"
                    onClick={showPrevImage}
                    sx={{
                      position: 'absolute',
                      left: { xs: 8, sm: 12 },
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: { xs: 36, sm: 42 },
                      height: { xs: 36, sm: 42 },
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider',
                      boxShadow: '0 10px 24px -12px rgba(0,0,0,0.45)',
                      color: 'text.primary',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <ChevronLeftRoundedIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label="Next image"
                    onClick={showNextImage}
                    sx={{
                      position: 'absolute',
                      right: { xs: 8, sm: 12 },
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: { xs: 36, sm: 42 },
                      height: { xs: 36, sm: 42 },
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider',
                      boxShadow: '0 10px 24px -12px rgba(0,0,0,0.45)',
                      color: 'text.primary',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <ChevronRightRoundedIcon />
                  </IconButton>
                  <Box
                    component="span"
                    aria-live="polite"
                    sx={{
                      position: 'absolute',
                      right: { xs: 10, sm: 14 },
                      bottom: { xs: 10, sm: 14 },
                      px: 1.25,
                      py: 0.4,
                      borderRadius: 999,
                      bgcolor: 'rgba(15,15,35,0.62)',
                      color: '#fff',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                      backdropFilter: 'blur(6px)',
                    }}
                  >
                    {Math.min(activeImage, gallery.length - 1) + 1} / {gallery.length}
                  </Box>
                </>
              )}

              {color && (
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    left: { xs: 10, sm: 14 },
                    bottom: { xs: 10, sm: 14 },
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.75,
                    px: 1.25,
                    py: 0.45,
                    borderRadius: 999,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    boxShadow: '0 8px 20px -12px rgba(0,0,0,0.4)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: 'text.primary',
                    maxWidth: 'calc(100% - 120px)',
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      flexShrink: 0,
                      bgcolor: swatchHex(product.colors.find((variant) => variant.value === color)?.hexCode),
                      border: '1px solid',
                      borderColor: 'divider',
                    }}
                  />
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {color}
                  </Box>
                </Box>
              )}
            </Paper>
            {gallery.length > 1 && (
              <Stack
                direction="row"
                spacing={1.25}
                aria-label="Product image thumbnails"
                sx={{ mt: 1.5, overflowX: 'auto', pb: 0.75, px: 0.25 }}
              >
                {gallery.map((image, index) => {
                  const imageColor = image.color
                    ? product.colors.find((variant) => variant.value === image.color)
                    : undefined;
                  return (
                    <Box
                      key={`${image.id}-${image.url}`}
                      component="button"
                      type="button"
                      aria-label={`View image ${index + 1}`}
                      aria-current={index === activeImage ? 'true' : undefined}
                      onClick={() => showImage(index)}
                      sx={{
                        position: 'relative',
                        width: { xs: 64, sm: 74 },
                        height: { xs: 64, sm: 74 },
                        flexShrink: 0,
                        p: 0.5,
                        borderRadius: 2.5,
                        overflow: 'hidden',
                        cursor: 'pointer',
                        bgcolor: 'mutedSurface',
                        border: '2px solid',
                        borderColor: index === activeImage ? 'primary.main' : 'divider',
                        boxShadow: index === activeImage ? '0 8px 18px -12px rgba(79,70,229,0.7)' : 'none',
                        transition: 'border-color 150ms ease, transform 150ms ease',
                        '&:hover': { transform: 'translateY(-1px)' },
                      }}
                    >
                      <Box
                        component="img"
                        src={resolveImageUrl(image.url)}
                        alt={image.altText || `${product.name} thumbnail ${index + 1}`}
                        sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                      />
                      {image.color && (
                        <Box
                          component="span"
                          title={image.color}
                          sx={{
                            position: 'absolute',
                            right: 5,
                            bottom: 5,
                            width: 13,
                            height: 13,
                            borderRadius: '50%',
                            bgcolor: swatchHex(imageColor?.hexCode),
                            border: '2px solid #fff',
                            boxShadow: '0 0 0 1px rgba(15,23,42,0.14)',
                          }}
                        />
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Box>

        {/* Buy box */}
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }} flexWrap="wrap" useFlexGap>
            <Chip
              label={product.brandName ?? 'VV Boutique'}
              size="small"
              color="primary"
              variant="outlined"
              component={RouterLink}
              to={`/products?q=${encodeURIComponent(product.brandName ?? '')}`}
              clickable
            />
            <Chip
              label={product.categoryName}
              size="small"
              variant="outlined"
              component={RouterLink}
              to={`/category/${product.categorySlug}`}
              clickable
            />
            {product.featured && <Chip label="Featured" size="small" color="secondary" />}
          </Stack>

          <Typography variant="h4" component="h1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            {product.name}
          </Typography>
          {product.shortDescription && (
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              {product.shortDescription}
            </Typography>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1.5, flexWrap: 'wrap' }}>
            <RatingStars value={product.ratingAverage} showValue size="medium" />
            <Link href="#reviews-heading" color="text.secondary" variant="body2">
              {product.ratingCount} review{product.ratingCount === 1 ? '' : 's'}
            </Link>
            <Typography variant="caption" color="text.secondary">
              SKU: {product.sku}
            </Typography>
          </Box>

          <Paper sx={{ p: 2.5, mt: 2.5, borderRadius: 3, bgcolor: 'subtle' }}>
            <Price price={product.price} sellingPrice={product.sellingPrice} discountPercent={product.discountPercent} size="lg" />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
              MRP inclusive of all taxes except GST ({product.taxPercentage}% added at checkout) · Shipping calculated at checkout
            </Typography>
            <Box sx={{ mt: 1.5 }}>
              {outOfStock ? (
                <Chip icon={<CheckCircleOutlineIcon />} label="Out of stock" color="error" />
              ) : lowStock ? (
                <Chip label={`Only ${product.availableStock} left in stock — order soon`} color="warning" />
              ) : (
                <Chip icon={<CheckCircleOutlineIcon />} label={`In stock (${product.availableStock} available)`} color="success" variant="outlined" />
              )}
            </Box>
          </Paper>

          {/* Sizes */}
          {product.sizes.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Select size
                </Typography>
                {size && (
                  <Typography variant="caption" color="text.secondary">
                    Selected: <strong>{size}</strong>
                  </Typography>
                )}
              </Box>
              <ToggleButtonGroup
                exclusive
                value={size}
                onChange={(_, value: string | null) => { if (value) setSize(value); }}
                aria-label="Select size"
                sx={{ flexWrap: 'wrap', gap: 1, '& .MuiToggleButtonGroup-grouped': { border: '1px solid', borderColor: 'divider', borderRadius: '10px !important', mx: 0, minWidth: 56, px: 2 } }}
              >
                {product.sizes.map((variant) => (
                  <ToggleButton key={variant.id} value={variant.value} aria-label={`Size ${variant.value}`}>
                    {variant.value}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          )}

          {/* Colors */}
          {product.colors.length > 0 && (
            <Box sx={{ mt: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1.25 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Select colour
                </Typography>
                {color && (
                  <Typography variant="caption" color="text.secondary">
                    Selected: <strong>{color}</strong>
                  </Typography>
                )}
              </Box>
              <ToggleButtonGroup
                exclusive
                value={color}
                onChange={(_, value: string | null) => { if (value) setColor(value); }}
                aria-label="Select colour"
                sx={{
                  flexWrap: 'wrap',
                  gap: 1.5,
                  '& .MuiToggleButtonGroup-grouped': {
                    m: 0,
                    border: 0,
                    borderRadius: '999px !important',
                  },
                }}
              >
                {product.colors.map((variant) => {
                  const fill = swatchHex(variant.hexCode);
                  const textColor = readableTextOn(variant.hexCode);
                  const selected = color === variant.value;
                  return (
                    <ToggleButton
                      key={variant.id}
                      value={variant.value}
                      aria-label={`Colour ${variant.value}`}
                      sx={(theme) => ({
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 0.75,
                        minHeight: 42,
                        px: 2.25,
                        py: 0.85,
                        borderRadius: '999px !important',
                        border: `1px solid ${theme.palette.divider} !important`,
                        bgcolor: fill,
                        color: textColor,
                        fontWeight: 700,
                        fontSize: '0.86rem',
                        lineHeight: 1.2,
                        textTransform: 'none',
                        whiteSpace: 'nowrap',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 6px 14px -10px rgba(0,0,0,0.45)',
                        transition: 'box-shadow 160ms ease, transform 160ms ease',
                        '&:hover': {
                          bgcolor: fill,
                          color: textColor,
                          transform: 'translateY(-1px)',
                        },
                        '&.Mui-selected': {
                          bgcolor: fill,
                          color: textColor,
                          boxShadow: `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${fill}, 0 10px 20px -12px ${fill}`,
                          '&:hover': {
                            bgcolor: fill,
                            color: textColor,
                          },
                        },
                        '&.Mui-focusVisible': {
                          outline: `2px solid ${fill}`,
                          outlineOffset: 3,
                        },
                      })}
                    >
                      {selected && <CheckRoundedIcon sx={{ fontSize: 18, flexShrink: 0 }} />}
                      {variant.value}
                    </ToggleButton>
                  );
                })}
              </ToggleButtonGroup>
              {!color && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.25 }}>
                  Pick a colour to view its photos in the gallery.
                </Typography>
              )}
            </Box>
          )}

          {/* Quantity + actions */}
          <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
                Quantity
              </Typography>
              <QuantitySelector
                value={Math.min(quantity, maxQty)}
                onChange={setQuantity}
                min={1}
                max={maxQty}
                disabled={outOfStock}
                ariaLabel="Product quantity"
              />
            </Box>
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 2.5 }}>
            <Button
              variant="contained"
              size="large"
              fullWidth
              startIcon={<ShoppingBagOutlinedIcon />}
              disabled={outOfStock || busy}
              onClick={() => void handleAddToCart()}
              sx={{ flex: 1 }}
            >
              {outOfStock ? 'Out of stock' : busy ? 'Adding…' : 'Add to cart'}
            </Button>
            <Button
              variant="outlined"
              size="large"
              fullWidth
              startIcon={<FlashOnOutlinedIcon />}
              disabled={outOfStock || busy}
              onClick={() => void handleBuyNow()}
              sx={{ flex: 1 }}
            >
              Buy now
            </Button>
            <Button
              variant="outlined"
              size="large"
              color={inWishlist ? 'error' : 'primary'}
              onClick={() => void handleWishlist()}
              aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              sx={{ minWidth: { sm: 56 }, px: { sm: 2 } }}
              startIcon={inWishlist ? <FavoriteIcon /> : <FavoriteBorderIcon />}
            >
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                {inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              </Box>
            </Button>
          </Stack>

          <Paper variant="outlined" sx={{ mt: 3, p: 2, borderRadius: 3, display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <LocalShippingOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="body2">Free delivery on orders above ₹499</Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <CachedOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="body2">{settings.returnWindowDays}-day easy returns</Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <VerifiedUserOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="body2">100% genuine products</Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <FlashOnOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="body2">Dispatched within 24–48 hours</Typography>
            </Stack>
          </Paper>

          <Alert severity="info" sx={{ mt: 2 }}>
            Use coupon <strong>WELCOME10</strong> for 10% off (up to ₹300) on orders above ₹999.
          </Alert>
        </Box>
      </Box>

      {/* Description + specifications */}
      <Paper sx={{ mt: 5, p: { xs: 2.5, md: 3.5 }, borderRadius: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, mb: 1.5 }}>
          Product details
        </Typography>
        <Typography variant="body1" sx={{ whiteSpace: 'pre-line', color: 'text.secondary', maxWidth: 900 }}>
          {product.description || product.shortDescription || 'No description available for this product.'}
        </Typography>

        {product.attributes.length > 0 && (
          <>
            <Typography variant="h6" sx={{ fontWeight: 700, mt: 3, mb: 1.5 }}>
              Specifications
            </Typography>
            <Box
              component="table"
              sx={{
                width: '100%',
                maxWidth: 760,
                borderCollapse: 'collapse',
                '& td': { py: 1.1, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', typography: 'body2', verticalAlign: 'top' },
                '& td:first-of-type': { color: 'text.secondary', width: '38%', fontWeight: 600 },
              }}
            >
              <tbody>
                {product.attributes.map((attr) => (
                  <tr key={attr.id}>
                    <td>{attr.name}</td>
                    <td>{attr.value}</td>
                  </tr>
                ))}
              </tbody>
            </Box>
          </>
        )}
      </Paper>

      {/* Reviews */}
      <Paper sx={{ mt: 4, p: { xs: 2.5, md: 3.5 }, borderRadius: 4 }}>
        <ReviewSection productId={product.id} productName={product.name} />
      </Paper>

      {/* Related */}
      {(related.isLoading || (related.data && related.data.length > 0)) && (
        <Box sx={{ mt: 5 }}>
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 2.5 }}>
            You may also like
          </Typography>
          {related.isLoading ? <ProductGrid loading skeletonCount={4} /> : <ProductGrid products={related.data} />}
        </Box>
      )}

      {related.isError && (
        <Box sx={{ mt: 4 }}>
          <Typography color="text.secondary" variant="body2">
            Related products are unavailable right now.
          </Typography>
        </Box>
      )}
    </PageContainer>
  );
}
