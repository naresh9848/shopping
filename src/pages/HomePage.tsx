import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import CachedOutlinedIcon from '@mui/icons-material/CachedOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import { catalogApi } from '@/api/endpoints';
import { useCategories, useStoreSettings } from '@/hooks/useStore';
import { resolveImageUrl } from '@/lib/images';
import { formatPrice } from '@/lib/format';
import ProductGrid from '@/components/product/ProductGrid';
import PageContainer from '@/components/layout/PageContainer';
import type { BannerResponse, ProductSummaryResponse } from '@/types/api';

function SectionHeader({ title, subtitle, to }: { title: string; subtitle?: string; to?: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 1.5, mb: 2.5 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {to && (
        <Button
          component={RouterLink}
          to={to}
          endIcon={<ArrowForwardIcon fontSize="small" />}
          size="small"
          sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
        >
          View all
        </Button>
      )}
    </Box>
  );
}

function HeroCarousel({ banners }: { banners: BannerResponse[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % banners.length), 6500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    if (index >= banners.length) setIndex(0);
  }, [banners.length, index]);

  if (banners.length === 0) {
    return (
      <Paper
        sx={{
          p: { xs: 4, md: 7 },
          borderRadius: 4,
          color: '#fff',
          background: 'linear-gradient(120deg,#312e81 0%,#4f46e5 48%,#9333ea 100%)',
          border: 'none',
        }}
      >
        <Typography variant="overline" sx={{ letterSpacing: '0.18em', opacity: 0.85 }}>
          Wedding season · New drapes
        </Typography>
        <Typography variant="h2" sx={{ fontWeight: 800, fontSize: { xs: '2rem', md: '3.2rem' }, my: 1.5, maxWidth: 640 }}>
          Sarees, lehengas and festive edits, delivered to your doorstep.
        </Typography>
        <Typography sx={{ opacity: 0.9, maxWidth: 520, mb: 3.5 }}>
          Handpicked sarees, chudidars, lehengas and kurtis — crafted to celebrate every you.
        </Typography>
        <Button component={RouterLink} to="/products" size="large" variant="contained" color="secondary" endIcon={<ArrowForwardIcon />}>
          Start shopping
        </Button>
      </Paper>
    );
  }

  const banner = banners[Math.min(index, banners.length - 1)];
  const themes = [
    'linear-gradient(135deg,#1b1747 0%,#3b31c4 52%,#7b3fe4 100%)',
    'linear-gradient(135deg,#063b3a 0%,#0b6e68 52%,#12a594 100%)',
    'linear-gradient(135deg,#071224 0%,#0b3760 52%,#0e6ba8 100%)',
  ];
  const bannerImage = banner.imageUrl ? resolveImageUrl(banner.imageUrl) : null;

  return (
    <Paper
      data-testid="hero-banner"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: { xs: 3.5, md: 5 },
        border: 'none',
        color: '#fff',
        background: themes[index % themes.length],
        boxShadow: '0 26px 60px -32px rgba(30,27,75,0.55)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minHeight: { md: 440 },
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(60% 130% at 8% 0%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 62%)',
          pointerEvents: 'none',
        }}
      />
      {bannerImage && (
        <Box
          component="img"
          src={bannerImage}
          alt=""
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            height: '100%',
            width: { md: '62%' },
            objectFit: 'cover',
            objectPosition: 'right center',
            display: { xs: 'none', md: 'block' },
            maskImage: 'linear-gradient(90deg, transparent 0%, black 26%)',
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 26%)',
            pointerEvents: 'none',
          }}
        />
      )}

      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          p: { xs: 2.75, sm: 3.5, md: 6.5 },
          pl: { md: 7.5 },
          maxWidth: { md: '58%' },
        }}
      >
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            px: 1.25,
            py: 0.5,
            mb: { xs: 1.5, md: 2 },
            borderRadius: 99,
            bgcolor: 'rgba(255,255,255,0.13)',
            border: '1px solid rgba(255,255,255,0.2)',
          }}
        >
          <AutoAwesomeRoundedIcon sx={{ fontSize: 15, color: '#fbbf24' }} />
          <Typography
            variant="overline"
            sx={{ fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.15em', lineHeight: 1 }}
          >
            VV Boutique Spotlight
          </Typography>
        </Box>
        <Typography
          variant="h2"
          sx={{
            fontWeight: 800,
            fontSize: { xs: '1.9rem', sm: '2.35rem', md: '3.2rem' },
            lineHeight: 1.06,
            letterSpacing: '-0.02em',
            textWrap: 'balance',
          }}
        >
          {banner.title}
        </Typography>
        {banner.subtitle && (
          <Typography
            sx={{
              opacity: 0.9,
              fontSize: { xs: '0.95rem', sm: '1.02rem', md: '1.12rem' },
              lineHeight: 1.55,
              mt: { xs: 1.25, md: 1.75 },
              mb: { xs: 2.25, md: 3 },
              maxWidth: 460,
            }}
          >
            {banner.subtitle}
          </Typography>
        )}
        <Button
          component={RouterLink}
          to={banner.linkUrl || '/products'}
          size="large"
          variant="contained"
          color="secondary"
          endIcon={<ArrowForwardIcon />}
          sx={{
            borderRadius: 99,
            px: { xs: 2.75, md: 3.25 },
            py: 1.1,
            fontWeight: 800,
            boxShadow: '0 14px 30px -12px rgba(245,158,11,0.9)',
            transition: 'transform 160ms ease, box-shadow 160ms ease',
            '&:hover': {
              transform: 'translateY(-1px)',
              boxShadow: '0 18px 34px -12px rgba(245,158,11,1)',
            },
          }}
        >
          {banner.ctaLabel || 'Shop now'}
        </Button>
      </Box>

      {bannerImage && (
        <Box
          aria-hidden="true"
          sx={{
            display: { xs: 'block', md: 'none' },
            position: 'relative',
            zIndex: 1,
            height: { xs: 150, sm: 190 },
            flexShrink: 0,
          }}
        >
          <Box
            component="img"
            src={bannerImage}
            alt=""
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: '80% 46%',
              display: 'block',
              maskImage: 'linear-gradient(180deg, transparent 0%, black 26%)',
              WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, black 26%)',
            }}
          />
        </Box>
      )}

      {banners.length > 1 && (
        <>
          <IconButton
            aria-label="Previous banner"
            onClick={() => setIndex((i) => (i - 1 + banners.length) % banners.length)}
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              position: 'absolute',
              zIndex: 3,
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#fff',
              bgcolor: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.18)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' },
            }}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            aria-label="Next banner"
            onClick={() => setIndex((i) => (i + 1) % banners.length)}
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              position: 'absolute',
              zIndex: 3,
              right: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#fff',
              bgcolor: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.18)',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' },
            }}
          >
            <ChevronRightIcon />
          </IconButton>
          <Stack
            direction="row"
            sx={{
              position: 'absolute',
              zIndex: 3,
              bottom: { xs: 10, md: 16 },
              left: '50%',
              transform: 'translateX(-50%)',
              px: 0.75,
              py: 0.25,
              borderRadius: 99,
              bgcolor: { xs: 'rgba(15,23,42,0.35)', md: 'transparent' },
              backdropFilter: { xs: 'blur(6px)', md: 'none' },
            }}
          >
            {banners.map((b, i) => (
              <Box
                key={b.id}
                component="button"
                type="button"
                aria-label={`Show banner ${i + 1}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => setIndex(i)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: i === index ? 32 : 22,
                  height: 22,
                  p: 0,
                  border: 'none',
                  bgcolor: 'transparent',
                  cursor: 'pointer',
                }}
              >
                <Box
                  sx={{
                    width: i === index ? 22 : 8,
                    height: 8,
                    borderRadius: 99,
                    transition: 'width 200ms ease, background-color 200ms ease',
                    bgcolor: i === index ? '#fff' : 'rgba(255,255,255,0.5)',
                  }}
                />
              </Box>
            ))}
          </Stack>
        </>
      )}
    </Paper>
  );
}

function PromoStrip({ banner }: { banner: BannerResponse }) {
  return (
    <Paper
      sx={{
        position: 'relative',
        overflow: 'hidden',
        mt: 5,
        p: { xs: 3, md: 4 },
        borderRadius: { xs: 3.5, md: 4 },
        border: 'none',
        color: '#fff',
        background: 'linear-gradient(115deg,#0f766e 0%,#0e7490 48%,#4338ca 100%)',
        boxShadow: '0 22px 48px -28px rgba(15,118,110,0.65)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: -50,
          top: -70,
          width: 220,
          height: 220,
          borderRadius: '50%',
          bgcolor: 'rgba(255,255,255,0.08)',
          pointerEvents: 'none',
        }}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: 70,
          bottom: -96,
          width: 190,
          height: 190,
          borderRadius: '50%',
          border: '2px solid rgba(255,255,255,0.16)',
          pointerEvents: 'none',
        }}
      />
      <Box sx={{ position: 'relative', minWidth: 0 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.25 }}>
          {banner.title}
        </Typography>
        {banner.subtitle && (
          <Typography sx={{ opacity: 0.9, mt: 0.5, fontSize: { xs: '0.9rem', sm: '0.975rem' } }}>
            {banner.subtitle}
          </Typography>
        )}
      </Box>
      <Button
        component={RouterLink}
        to={banner.linkUrl || '/products'}
        variant="contained"
        color="secondary"
        endIcon={<ArrowForwardIcon />}
        sx={{
          position: 'relative',
          flexShrink: 0,
          borderRadius: 99,
          px: 3,
          fontWeight: 800,
          whiteSpace: 'nowrap',
          boxShadow: '0 12px 26px -12px rgba(0,0,0,0.5)',
        }}
      >
        {banner.ctaLabel || 'Explore now'}
      </Button>
    </Paper>
  );
}

function DealsRow({
  products,
  loading,
  skeletonCount = 4,
}: {
  products?: ProductSummaryResponse[];
  loading: boolean;
  skeletonCount?: number;
}) {
  if (!loading && (!products || products.length === 0)) return null;
  return (
    <Box sx={{ mt: 6 }}>
      <SectionHeader title="Deals of the day" subtitle="Limited-time price drops on fan favourites" to="/products?discountedOnly=true" />
      <ProductGrid products={products} loading={loading} skeletonCount={skeletonCount} />
    </Box>
  );
}

export default function HomePage() {
  const settings = useStoreSettings();
  const theme = useTheme();
  const isXl = useMediaQuery(theme.breakpoints.up('xl'));
  const railLimit = isXl ? 10 : 8;
  const dealLimit = isXl ? 10 : 4;
  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const banners = useQuery({ queryKey: ['banners'], queryFn: () => catalogApi.banners(), staleTime: 120_000 });
  const featured = useQuery({ queryKey: ['products', 'featured', railLimit], queryFn: () => catalogApi.featured(railLimit) });
  const newArrivals = useQuery({ queryKey: ['products', 'new-arrivals', railLimit], queryFn: () => catalogApi.newArrivals(railLimit) });
  const bestSellers = useQuery({ queryKey: ['products', 'best-sellers', railLimit], queryFn: () => catalogApi.bestSellers(railLimit) });
  const discounted = useQuery({ queryKey: ['products', 'discounted', dealLimit], queryFn: () => catalogApi.discounted(dealLimit) });

  const heroBanners = (banners.data ?? []).filter((b) => b.position === 'HERO');
  const stripBanner = (banners.data ?? []).find((b) => b.position === 'STRIP');
  const anyError = featured.isError || newArrivals.isError;

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 4 } }}>
      <HeroCarousel banners={heroBanners} />

      {/* Trust strip */}
      <Box
        sx={{
          display: 'grid',
          gap: { xs: 1, sm: 1.5, md: 2 },
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
          mt: { xs: 2.5, md: 3 },
        }}
      >
        {[
          { icon: <LocalShippingOutlinedIcon />, title: 'Free delivery', text: 'On orders above ₹499' },
          { icon: <CachedOutlinedIcon />, title: `${settings.returnWindowDays}-day returns`, text: 'No-questions-asked pickup' },
          { icon: <LockOutlinedIcon />, title: 'Secure payments', text: 'UPI, cards, net banking & COD' },
          { icon: <SupportAgentOutlinedIcon />, title: 'Here to help', text: settings.supportEmail ?? 'support@vvboutique.local' },
        ].map((item) => (
          <Paper
            key={item.title}
            sx={{
              p: { xs: 1.25, sm: 2 },
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'center' },
              gap: { xs: 0.75, sm: 1.5 },
              minWidth: 0,
              height: '100%',
            }}
          >
            <Box
              sx={{
                width: { xs: 30, sm: 42 },
                height: { xs: 30, sm: 42 },
                borderRadius: 2.5,
                bgcolor: 'softPrimary',
                color: 'primary.main',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                '& svg': { fontSize: { xs: 17, sm: 22 } },
              }}
            >
              {item.icon}
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 700,
                  lineHeight: 1.3,
                  fontSize: { xs: '0.8rem', sm: '0.875rem' },
                  overflowWrap: 'anywhere',
                }}
              >
                {item.title}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  display: 'block',
                  lineHeight: 1.35,
                  fontSize: { xs: '0.69rem', sm: '0.75rem' },
                  overflowWrap: 'anywhere',
                }}
              >
                {item.text.replace('@', '@\u200B')}
              </Typography>
            </Box>
          </Paper>
        ))}
      </Box>

      {/* Categories */}
      <Box sx={{ mt: 6 }}>
        <SectionHeader title="Shop by category" subtitle="Find exactly what you need" to="/products" />
        {categoriesLoading ? (
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(6, minmax(0, 1fr))' } }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} variant="rounded" sx={{ height: 170, borderRadius: 3 }} />
            ))}
          </Box>
        ) : (
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', md: 'repeat(6, minmax(0, 1fr))' } }}>
            {(categories ?? []).filter((c) => c.enabled).map((category) => (
              <Paper
                key={category.id}
                component={RouterLink}
                to={`/category/${category.slug}`}
                sx={{
                  display: 'block',
                  textDecoration: 'none',
                  color: 'text.primary',
                  overflow: 'hidden',
                  transition: 'transform 160ms ease, box-shadow 160ms ease',
                  '&:hover': { transform: 'translateY(-3px)', boxShadow: 5 },
                }}
              >
                <Box
                  component="img"
                  src={resolveImageUrl(category.imageUrl)}
                  alt={category.name}
                  loading="lazy"
                  sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', objectPosition: 'center 25%', display: 'block', bgcolor: 'softPrimary' }}
                />
                <Box sx={{ p: 1.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                    {category.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {category.productCount} product{category.productCount === 1 ? '' : 's'}
                  </Typography>
                </Box>
              </Paper>
            ))}
          </Box>
        )}
      </Box>

      {anyError && (
        <Alert severity="warning" sx={{ mt: 4 }}>
          Some products could not be loaded right now. Please refresh to try again.
        </Alert>
      )}

      <Box sx={{ mt: 6 }}>
        <SectionHeader title="Featured picks" subtitle="Hand-picked favourites from our collection" to="/products" />
        <ProductGrid products={featured.data} loading={featured.isLoading} />
      </Box>

      {stripBanner && <PromoStrip banner={stripBanner} />}

      <Box sx={{ mt: 6 }}>
        <SectionHeader title="Fresh arrivals" subtitle="Just landed in the store" to="/products?sort=newest" />
        <ProductGrid products={newArrivals.data} loading={newArrivals.isLoading} />
      </Box>

      <DealsRow products={discounted.data} loading={discounted.isLoading} skeletonCount={dealLimit} />

      <Box sx={{ mt: 6 }}>
        <SectionHeader title="Best sellers" subtitle="What everyone is buying right now" to="/products?sort=popularity" />
        <ProductGrid products={bestSellers.data} loading={bestSellers.isLoading} />
      </Box>

      <Paper
        sx={(t) => ({
          mt: 7,
          p: { xs: 3, md: 5 },
          borderRadius: 4,
          textAlign: 'center',
          background:
            t.palette.mode === 'dark'
              ? 'linear-gradient(120deg, rgba(79,70,229,0.24), rgba(168,85,247,0.16))'
              : 'linear-gradient(120deg,#eef2ff,#faf5ff)',
          border: '1px solid',
          borderColor: t.palette.mode === 'dark' ? 'rgba(129,140,248,0.3)' : '#e0e7ff',
        })}
      >
        <Typography variant="h5" sx={{ fontWeight: 800 }}>
          {settings.storeTagline}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 2.5 }}>
          Use code <strong>WELCOME10</strong> for 10% off your first order above {formatPrice(999)}.
        </Typography>
        <Button component={RouterLink} to="/products" variant="contained" size="large" endIcon={<ArrowForwardIcon />}>
          Explore the collection
        </Button>
      </Paper>
    </PageContainer>
  );
}
