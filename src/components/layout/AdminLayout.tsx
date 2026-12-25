import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import DashboardIcon from '@mui/icons-material/Dashboard';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import CategoryIcon from '@mui/icons-material/Category';
import BrandingWatermarkIcon from '@mui/icons-material/BrandingWatermark';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import ViewCarouselIcon from '@mui/icons-material/ViewCarousel';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';
import ReviewsOutlinedIcon from '@mui/icons-material/ReviewsOutlined';
import BarChartIcon from '@mui/icons-material/BarChart';
import HistoryIcon from '@mui/icons-material/History';
import SettingsIcon from '@mui/icons-material/Settings';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useSession } from '@/hooks/useSession';
import { isAdmin } from '@/stores/authStore';
import { initials } from '@/lib/format';
import ScrollToTop from '@/components/common/ScrollToTop';
import BrandMark from '@/components/common/BrandMark';
import ThemeModeMenu from '@/components/common/ThemeModeMenu';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: <DashboardIcon fontSize="small" /> },
  { label: 'Analytics', to: '/admin/analytics', icon: <InsightsOutlinedIcon fontSize="small" /> },
  { label: 'Orders', to: '/admin/orders', icon: <ReceiptLongIcon fontSize="small" /> },
  { label: 'Products', to: '/admin/products', icon: <Inventory2Icon fontSize="small" /> },
  { label: 'Inventory', to: '/admin/inventory', icon: <WarehouseIcon fontSize="small" /> },
  { label: 'Categories', to: '/admin/categories', icon: <CategoryIcon fontSize="small" /> },
  { label: 'Brands', to: '/admin/brands', icon: <BrandingWatermarkIcon fontSize="small" /> },
  { label: 'Coupons', to: '/admin/coupons', icon: <LocalOfferIcon fontSize="small" /> },
  { label: 'Banners', to: '/admin/banners', icon: <ViewCarouselIcon fontSize="small" /> },
  { label: 'Shipping', to: '/admin/shipping', icon: <LocalShippingIcon fontSize="small" /> },
  { label: 'Customers', to: '/admin/customers', icon: <PeopleOutlineIcon fontSize="small" /> },
  { label: 'Returns & Refunds', to: '/admin/returns', icon: <AssignmentReturnIcon fontSize="small" /> },
  { label: 'Reviews', to: '/admin/reviews', icon: <ReviewsOutlinedIcon fontSize="small" /> },
  { label: 'Reports', to: '/admin/reports', icon: <BarChartIcon fontSize="small" /> },
  { label: 'Audit logs', to: '/admin/audit', icon: <HistoryIcon fontSize="small" />, adminOnly: true },
  { label: 'Settings', to: '/admin/settings', icon: <SettingsIcon fontSize="small" />, adminOnly: true },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null);

  const admin = isAdmin(user);
  const items = NAV.filter((item) => !item.adminOnly || admin);

  const activeItem =
    [...items]
      .sort((a, b) => b.to.length - a.to.length)
      .find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)) ?? items[0];

  const isSelected = (to: string) =>
    to === '/admin'
      ? location.pathname === '/admin'
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  const handleLogout = async () => {
    setAccountAnchor(null);
    await logout();
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ px: 2.5, py: 2.25, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <BrandMark size={36} title={null} sx={{ filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.35))' }} />
        <Box>
          <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 800, lineHeight: 1.1 }}>
            VV Boutique
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            {admin ? 'Admin console' : 'Manager console'}
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
      <List sx={{ flexGrow: 1, py: 1.5, px: 1.25, overflowY: 'auto' }} component="nav" aria-label="Admin sections">
        {items.map((item) => (
          <ListItemButton
            key={item.to}
            component={RouterLink}
            to={item.to}
            selected={isSelected(item.to)}
            onClick={() => setMobileOpen(false)}
            sx={{
              borderRadius: 2,
              mb: 0.4,
              color: 'rgba(255,255,255,0.78)',
              '& .MuiListItemIcon-root': { color: 'rgba(255,255,255,0.62)', minWidth: 36 },
              '&:hover': { bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' },
              '&.Mui-selected': {
                bgcolor: 'rgba(129,140,248,0.24)',
                color: '#fff',
                '& .MuiListItemIcon-root': { color: '#c7d2fe' },
                '&:hover': { bgcolor: 'rgba(129,140,248,0.3)' },
              },
            }}
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} slotProps={{ primary: { style: { fontSize: '0.9rem', fontWeight: 600 } } }} />
          </ListItemButton>
        ))}
      </List>
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
      <Box sx={{ p: 1.5 }}>
        <ListItemButton
          component={RouterLink}
          to="/"
          onClick={() => setMobileOpen(false)}
          sx={{ borderRadius: 2, color: 'rgba(255,255,255,0.78)' }}
        >
          <ListItemIcon sx={{ color: 'rgba(255,255,255,0.62)', minWidth: 36 }}>
            <OpenInNewIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Back to storefront" slotProps={{ primary: { style: { fontSize: '0.9rem', fontWeight: 600 } } }} />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <ScrollToTop />
      <Box component="nav" sx={{ width: { md: 256 }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: 260, bgcolor: '#17143d', borderRight: 'none' } }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: 256, boxSizing: 'border-box', bgcolor: '#17143d', borderRight: 'none' } }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar
          position="sticky"
          color="inherit"
          sx={(theme) => ({
            bgcolor: alpha(theme.palette.background.paper, 0.95),
            backdropFilter: 'blur(8px)',
            borderBottom: '1px solid',
            borderColor: 'divider',
          })}
        >
          <Toolbar sx={{ gap: 1.5 }}>
            <IconButton
              edge="start"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation"
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" component="h1" sx={{ fontWeight: 700, flexGrow: 1 }} noWrap>
              {activeItem?.label ?? 'Admin'}
            </Typography>
            <Chip
              size="small"
              label={admin ? 'ADMIN' : 'MANAGER'}
              color={admin ? 'primary' : 'default'}
              variant="outlined"
              sx={{ flexShrink: 0 }}
            />
            <Button
              component={RouterLink}
              to="/"
              size="small"
              startIcon={<OpenInNewIcon fontSize="small" />}
              sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
            >
              Storefront
            </Button>
            <ThemeModeMenu />
            <IconButton onClick={(e) => setAccountAnchor(e.currentTarget)} aria-label="Admin account menu">
              <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.82rem', fontWeight: 700 }}>
                {initials(user?.fullName)}
              </Avatar>
            </IconButton>
            <Menu
              anchorEl={accountAnchor}
              open={Boolean(accountAnchor)}
              onClose={() => setAccountAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
            >
              <Box sx={{ px: 2, py: 1 }}>
                <Typography variant="subtitle2" noWrap>
                  {user?.fullName}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {user?.email}
                </Typography>
              </Box>
              <Divider />
              <MenuItem onClick={() => { setAccountAnchor(null); navigate('/account/profile'); }}>
                My profile
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                Sign out
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ p: { xs: 2, md: 3, xl: 4 }, flexGrow: 1, minWidth: 0 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
