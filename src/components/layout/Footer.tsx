import { Link as RouterLink } from 'react-router-dom';
import { Box, Chip, Divider, Link, Stack, Typography } from '@mui/material';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import { useCategories, useStoreSettings } from '@/hooks/useStore';
import PageContainer from '@/components/layout/PageContainer';
import BrandMark from '@/components/common/BrandMark';

export default function Footer() {
  const settings = useStoreSettings();
  const { data: categories = [] } = useCategories();
  const year = new Date().getFullYear();

  return (
    <Box component="footer" sx={{ mt: 8, bgcolor: '#12102e', color: '#c7c5e6' }}>
      <PageContainer sx={{ py: 5 }}>
        <Box
          sx={{
            display: 'grid',
            gap: 4,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)', md: 'minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)' },
          }}
        >
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <BrandMark size={36} title={null} sx={{ filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35))' }} />
              <Typography variant="h6" sx={{ color: '#fff', fontWeight: 800 }}>
                {settings.storeName}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ mb: 2, maxWidth: 320 }}>
              {settings.storeTagline}
            </Typography>
            <Stack spacing={1}>
              <Stack direction="row" spacing={1} alignItems="center">
                <LocalShippingOutlinedIcon fontSize="small" sx={{ color: '#a5b4fc' }} />
                <Typography variant="body2">Free delivery on orders above ₹499</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <VerifiedUserOutlinedIcon fontSize="small" sx={{ color: '#a5b4fc' }} />
                <Typography variant="body2">Secure payments · UPI, cards &amp; cash on delivery</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <SupportAgentOutlinedIcon fontSize="small" sx={{ color: '#a5b4fc' }} />
                <Typography variant="body2">
                  {settings.returnWindowDays}-day easy returns · {settings.supportEmail ?? 'support@vvboutique.local'}
                </Typography>
              </Stack>
            </Stack>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ color: '#fff', mb: 1.5, fontWeight: 700 }}>
              Shop by category
            </Typography>
            <Stack spacing={1}>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  component={RouterLink}
                  to={`/category/${category.slug}`}
                  color="inherit"
                  variant="body2"
                  sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}
                >
                  {category.name}
                </Link>
              ))}
            </Stack>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ color: '#fff', mb: 1.5, fontWeight: 700 }}>
              Help &amp; support
            </Typography>
            <Stack spacing={1}>
              <Link component={RouterLink} to="/page/contact" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                Contact us
              </Link>
              <Link component={RouterLink} to="/account/orders" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                Track your order
              </Link>
              <Link component={RouterLink} to="/page/return-policy" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                Returns &amp; refunds
              </Link>
              <Link component={RouterLink} to="/page/return-policy" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                Shipping policy
              </Link>
            </Stack>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ color: '#fff', mb: 1.5, fontWeight: 700 }}>
              Company
            </Typography>
            <Stack spacing={1}>
              <Link component={RouterLink} to="/page/about" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                About {settings.storeName}
              </Link>
              <Link component={RouterLink} to="/page/privacy" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                Privacy policy
              </Link>
              <Link component={RouterLink} to="/page/terms" color="inherit" variant="body2" sx={{ textDecoration: 'none', '&:hover': { color: '#fff' } }}>
                Terms of service
              </Link>
            </Stack>
            {settings.supportPhone && (
              <Typography variant="body2" sx={{ mt: 2 }}>
                Call us: <strong style={{ color: '#fff' }}>{settings.supportPhone}</strong>
              </Typography>
            )}
          </Box>
        </Box>

        <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.12)' }} />

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="caption">
            © {year} {settings.storeName}. All rights reserved.
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip size="small" label="Razorpay" sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#e0e7ff' }} />
            <Chip size="small" label="UPI" sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#e0e7ff' }} />
            <Chip size="small" label="Visa" sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#e0e7ff' }} />
            <Chip size="small" label="Mastercard" sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#e0e7ff' }} />
            <Chip size="small" label="Cash on Delivery" sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#e0e7ff' }} />
          </Stack>
        </Box>
      </PageContainer>
    </Box>
  );
}
