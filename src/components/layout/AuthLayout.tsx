import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Paper, Stack, Typography } from '@mui/material';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import CachedOutlinedIcon from '@mui/icons-material/CachedOutlined';
import { useStoreSettings } from '@/hooks/useStore';
import ScrollToTop from '@/components/common/ScrollToTop';
import BrandMark from '@/components/common/BrandMark';
import ThemeModeMenu from '@/components/common/ThemeModeMenu';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number;
}

export default function AuthLayout({ title, subtitle, children, footer, maxWidth = 460 }: AuthLayoutProps) {
  const settings = useStoreSettings();

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <ScrollToTop />
      <Box
        sx={{
          display: 'grid',
          flexGrow: 1,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 0.9fr) minmax(0, 1.1fr)' },
          minHeight: '100vh',
        }}
      >
        {/* Brand panel */}
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            p: 6,
            color: '#fff',
            background: 'linear-gradient(150deg,#1e1b4b 0%,#4338ca 55%,#7c3aed 100%)',
            position: 'relative',
            overflow: 'hidden',
            '&::after': {
              content: '""',
              position: 'absolute',
              width: 420,
              height: 420,
              borderRadius: '50%',
              right: -140,
              bottom: -140,
              bgcolor: 'rgba(255,255,255,0.07)',
            },
          }}
        >
          <Box
            component={RouterLink}
            to="/"
            sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: '#fff', textDecoration: 'none' }}
          >
            <BrandMark size={44} title={null} sx={{ filter: 'drop-shadow(0 10px 18px rgba(0, 0, 0, 0.35))' }} />
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              {settings.storeName}
            </Typography>
          </Box>

          <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 420 }}>
            <Typography variant="overline" sx={{ letterSpacing: '0.18em', opacity: 0.8 }}>
              Curated style. Everyday elegance.
            </Typography>
            <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.15, my: 1.5 }}>
              {settings.storeTagline}
            </Typography>
            <Typography sx={{ opacity: 0.85, mb: 4 }}>
              One account for your orders, wishlist, saved addresses and faster checkout across every category.
            </Typography>
            <Stack spacing={2}>
              {[
                { icon: <LocalShippingOutlinedIcon fontSize="small" />, text: 'Free delivery on orders above ₹499' },
                { icon: <CachedOutlinedIcon fontSize="small" />, text: `${settings.returnWindowDays}-day easy returns & instant refunds` },
                { icon: <VerifiedUserOutlinedIcon fontSize="small" />, text: 'Secure UPI, card and cash-on-delivery payments' },
              ].map((item) => (
                <Stack key={item.text} direction="row" spacing={1.5} alignItems="center">
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      bgcolor: 'rgba(255,255,255,0.14)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </Box>
                  <Typography variant="body2">{item.text}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          <Typography variant="caption" sx={{ opacity: 0.65 }}>
            © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
          </Typography>
        </Box>

        {/* Form panel */}
        <Box
          sx={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: { xs: 2.5, sm: 4, md: 6 },
          }}
        >
          <Box sx={{ position: 'absolute', top: { xs: 12, sm: 16 }, right: { xs: 12, sm: 20 } }}>
            <ThemeModeMenu />
          </Box>
          <Box sx={{ width: '100%', maxWidth }}>
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1.25,
                mb: 3,
                color: 'text.primary',
                textDecoration: 'none',
                fontWeight: 800,
              }}
            >
              <BrandMark size={36} title={null} />
              <Typography component="span" variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
                {settings.storeName}
              </Typography>
            </Box>

            <Paper sx={{ p: { xs: 3, sm: 4 }, borderRadius: 4 }}>
              <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 2.5 }}>
                  {subtitle}
                </Typography>
              )}
              {children}
            </Paper>

            {footer && <Box sx={{ mt: 2.5, textAlign: 'center' }}>{footer}</Box>}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
