import { Link as RouterLink, Outlet } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Toolbar,
  Typography,
} from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import StorefrontIcon from '@mui/icons-material/Storefront';
import LogoutIcon from '@mui/icons-material/Logout';
import BrandMark from '@/components/common/BrandMark';
import ThemeModeMenu from '@/components/common/ThemeModeMenu';
import PageContainer from '@/components/layout/PageContainer';
import { useSession } from '@/hooks/useSession';
import { initials } from '@/lib/format';
import ScrollToTop from '@/components/common/ScrollToTop';

export default function DeliveryLayout() {
  const { user, logout } = useSession();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', display: 'flex', flexDirection: 'column' }}>
      <ScrollToTop />
      <AppBar position="sticky" sx={{ background: 'linear-gradient(90deg,#1e1b4b,#4338ca)', color: '#fff' }}>
        <PageContainer>
          <Toolbar disableGutters sx={{ gap: { xs: 0.75, sm: 1.25, md: 1.5 } }}>
            <BrandMark size={34} title={null} sx={{ filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35))' }} />
            <LocalShippingIcon sx={{ flexShrink: 0, display: { xs: 'none', sm: 'block' } }} />
            <Typography
              variant="h6"
              noWrap
              sx={{ fontWeight: 800, flexGrow: 1, minWidth: 0, fontSize: { xs: '0.98rem', sm: '1.25rem' } }}
            >
              VV Boutique
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                {' '}
                · Delivery
              </Box>
            </Typography>
            <Button
              color="inherit"
              size="small"
              component={RouterLink}
              to="/"
              startIcon={<StorefrontIcon fontSize="small" />}
              sx={{ display: { xs: 'none', sm: 'inline-flex' }, flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              Storefront
            </Button>
            <Avatar sx={{ width: 34, height: 34, flexShrink: 0, bgcolor: 'rgba(255,255,255,0.2)', fontSize: '0.82rem', fontWeight: 700 }}>
              {initials(user?.fullName)}
            </Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {user?.fullName}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Delivery partner
              </Typography>
            </Box>
            <ThemeModeMenu />
            <Button
              color="inherit"
              size="small"
              startIcon={<LogoutIcon fontSize="small" />}
              onClick={() => void logout()}
              sx={{ flexShrink: 0, whiteSpace: 'nowrap', px: { xs: 1, sm: 1.5 }, minWidth: 0 }}
            >
              Sign out
            </Button>
          </Toolbar>
        </PageContainer>
      </AppBar>
      <PageContainer component="main" sx={{ py: { xs: 2.5, md: 4 }, flexGrow: 1 }}>
        <Outlet />
      </PageContainer>
    </Box>
  );
}
