import { useState, type FormEvent } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import MenuIcon from '@mui/icons-material/Menu';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useCategories, useStoreSettings, useUnreadCount, useWishlist, useCart } from '@/hooks/useStore';
import { useSession } from '@/hooks/useSession';
import { homeRouteFor, isDeliveryPartner, isStaff } from '@/stores/authStore';
import { initials } from '@/lib/format';
import PageContainer from '@/components/layout/PageContainer';
import ThemeModeMenu from '@/components/common/ThemeModeMenu';
import BrandMark from '@/components/common/BrandMark';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const settings = useStoreSettings();
  const { data: categories = [] } = useCategories();
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const { data: unread } = useUnreadCount();
  const { user, logout } = useSession();

  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null);

  const cartCount = cart?.totalItems ?? 0;
  const wishlistCount = wishlist?.totalItems ?? 0;
  const unreadCount = unread?.unread ?? 0;

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = search.trim();
    if (q) {
      navigate(`/products?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/products');
    }
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    setAccountAnchor(null);
    setMobileOpen(false);
    await logout();
  };

  const isActive = (path: string) => location.pathname === path;

  const navLinkSx = (active: boolean) => ({
    px: 1.25,
    py: 0.5,
    borderRadius: 1.5,
    typography: 'body2',
    fontWeight: 600,
    color: active ? 'primary.main' : 'text.primary',
    textDecoration: 'none',
    bgcolor: active ? 'softPrimary' : 'transparent',
    '&:hover': { color: 'primary.main', bgcolor: 'selectedSurface' },
  });

  return (
    <>
      {settings.announcement && (
        <Box
          data-testid="announcement-bar"
          sx={{
            background: 'linear-gradient(90deg,#312e81,#4f46e5 55%,#7c3aed)',
            color: '#fff',
            textAlign: 'center',
            py: 0.75,
            px: 2,
            typography: 'caption',
            fontWeight: 600,
            letterSpacing: '0.01em',
            lineHeight: 1.45,
            textWrap: 'balance',
          }}
        >
          {settings.announcement}
        </Box>
      )}

      <AppBar
        position="sticky"
        color="inherit"
        sx={(theme) => ({
          bgcolor: alpha(theme.palette.background.paper, 0.92),
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid',
          borderColor: 'divider',
        })}
      >
        <PageContainer>
          <Toolbar disableGutters sx={{ gap: { xs: 1, md: 2.5 }, minHeight: { xs: 64, md: 72 } }}>
            <IconButton
              edge="start"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              sx={{ display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>

            <Box
              component={RouterLink}
              to="/"
              aria-label={`${settings.storeName} home`}
              sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none', color: 'text.primary', flexShrink: 0 }}
            >
              <BrandMark size={38} title={null} />
              <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.02em', display: { xs: 'none', sm: 'block' } }}>
                {settings.storeName}
              </Typography>
            </Box>

            <Box
              component="form"
              role="search"
              onSubmit={submitSearch}
              sx={{
                flexGrow: 1,
                maxWidth: 520,
                display: { xs: 'none', md: 'flex' },
                alignItems: 'center',
                bgcolor: 'fieldSurface',
                borderRadius: 2.5,
                px: 1.5,
                height: 42,
                border: '1px solid transparent',
                '&:focus-within': { borderColor: 'primary.main', bgcolor: 'background.paper' },
              }}
            >
              <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
              <InputBase
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for products, brands and more…"
                inputProps={{ 'aria-label': 'Search products' }}
                sx={{ flex: 1, fontSize: '0.92rem' }}
              />
              <Button type="submit" size="small" variant="contained" sx={{ ml: 1, minHeight: 32, px: 2 }}>
                Search
              </Button>
            </Box>

            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: { xs: 0.25, sm: 1 } }}>
              <Tooltip title="Wishlist">
                <IconButton
                  component={RouterLink}
                  to="/account/wishlist"
                  aria-label={`Wishlist${wishlistCount ? ` (${wishlistCount} items)` : ''}`}
                >
                  <Badge badgeContent={wishlistCount} color="error" max={99}>
                    <FavoriteBorderIcon />
                  </Badge>
                </IconButton>
              </Tooltip>

              {user && (
                <Tooltip title="Notifications">
                  <IconButton component={RouterLink} to="/account/notifications" aria-label="Notifications">
                    <Badge badgeContent={unreadCount} color="error" max={99}>
                      <NotificationsNoneIcon />
                    </Badge>
                  </IconButton>
                </Tooltip>
              )}

              <Tooltip title="Cart">
                <IconButton component={RouterLink} to="/cart" aria-label={`Cart (${cartCount} items)`}>
                  <Badge badgeContent={cartCount} color="primary" max={99}>
                    <ShoppingBagOutlinedIcon />
                  </Badge>
                </IconButton>
              </Tooltip>

              <ThemeModeMenu />

              {user ? (
                <>
                  <Tooltip title="Account">
                    <IconButton
                      onClick={(e) => setAccountAnchor(e.currentTarget)}
                      aria-label="Account menu"
                      aria-haspopup="true"
                      sx={{ ml: 0.5 }}
                    >
                      <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.85rem', fontWeight: 700 }}>
                        {initials(user.fullName)}
                      </Avatar>
                    </IconButton>
                  </Tooltip>
                  <Menu
                    anchorEl={accountAnchor}
                    open={Boolean(accountAnchor)}
                    onClose={() => setAccountAnchor(null)}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                    slotProps={{ paper: { sx: { minWidth: 230, mt: 1 } } }}
                  >
                    <Box sx={{ px: 2, py: 1 }}>
                      <Typography variant="subtitle2" noWrap>
                        {user.fullName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {user.email}
                      </Typography>
                    </Box>
                    <Divider />
                    <MenuItem component={RouterLink} to="/account/profile" onClick={() => setAccountAnchor(null)}>
                      <ListItemIcon><PersonOutlineIcon fontSize="small" /></ListItemIcon>
                      My profile
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/account/orders" onClick={() => setAccountAnchor(null)}>
                      <ListItemIcon><ReceiptLongIcon fontSize="small" /></ListItemIcon>
                      My orders
                    </MenuItem>
                    <MenuItem component={RouterLink} to="/account/addresses" onClick={() => setAccountAnchor(null)}>
                      <ListItemIcon><LocationOnOutlinedIcon fontSize="small" /></ListItemIcon>
                      Addresses
                    </MenuItem>
                    {isStaff(user) && (
                      <MenuItem component={RouterLink} to="/admin" onClick={() => setAccountAnchor(null)}>
                        <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
                        Admin dashboard
                      </MenuItem>
                    )}
                    {isDeliveryPartner(user) && (
                      <MenuItem component={RouterLink} to="/delivery" onClick={() => setAccountAnchor(null)}>
                        <ListItemIcon><LocalShippingIcon fontSize="small" /></ListItemIcon>
                        Delivery dashboard
                      </MenuItem>
                    )}
                    <Divider />
                    <MenuItem onClick={handleLogout}>
                      <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                      Sign out
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <Button
                  component={RouterLink}
                  to="/login"
                  state={{ from: location.pathname + location.search }}
                  variant="outlined"
                  size="small"
                  startIcon={<PersonOutlineIcon />}
                  sx={{ ml: 0.5, display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Sign in
                </Button>
              )}
            </Box>
          </Toolbar>

          {/* Category navigation bar (desktop) */}
          <Box
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              gap: 0.5,
              pb: 1.25,
              overflowX: 'auto',
            }}
          >
            <RouterLink to="/products" style={{ textDecoration: 'none' }}>
              <Box component="span" sx={navLinkSx(isActive('/products') && !location.search)}>
                Shop all
              </Box>
            </RouterLink>
            {categories.map((category) => (
              <RouterLink key={category.id} to={`/category/${category.slug}`} style={{ textDecoration: 'none' }}>
                <Box component="span" sx={navLinkSx(location.pathname === `/category/${category.slug}`)}>
                  {category.name}
                </Box>
              </RouterLink>
            ))}
            <Box sx={{ flexGrow: 1 }} />
            <RouterLink to="/products?discountedOnly=true" style={{ textDecoration: 'none' }}>
              <Box component="span" sx={{ ...navLinkSx(false), color: 'success.main', fontWeight: 700 }}>
                Today&apos;s deals
              </Box>
            </RouterLink>
            <RouterLink to="/products?sort=popularity" style={{ textDecoration: 'none' }}>
              <Box component="span" sx={navLinkSx(false)}>
                Best sellers
              </Box>
            </RouterLink>
            <RouterLink to="/page/return-policy" style={{ textDecoration: 'none' }}>
              <Box component="span" sx={navLinkSx(false)}>
                Returns
              </Box>
            </RouterLink>
          </Box>
        </PageContainer>
      </AppBar>

      {/* Mobile drawer */}
      <Drawer anchor="left" open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <Box sx={{ width: 300, p: 2 }} role="navigation" aria-label="Mobile navigation">
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <BrandMark size={36} title={null} />
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {settings.storeName}
            </Typography>
          </Box>

          <Box
            component="form"
            role="search"
            onSubmit={submitSearch}
            sx={{
              display: 'flex',
              alignItems: 'center',
              bgcolor: 'fieldSurface',
              borderRadius: 2,
              px: 1.5,
              mb: 2,
            }}
          >
            <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
            <InputBase
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              inputProps={{ 'aria-label': 'Search products mobile' }}
              sx={{ flex: 1, py: 0.75 }}
            />
          </Box>

          <List dense disablePadding>
            <ListItemButton component={RouterLink} to="/products" onClick={() => setMobileOpen(false)}>
              <ListItemText primary="Shop all products" />
            </ListItemButton>
            {categories.map((category) => (
              <ListItemButton
                key={category.id}
                component={RouterLink}
                to={`/category/${category.slug}`}
                onClick={() => setMobileOpen(false)}
                sx={{ pl: 3 }}
              >
                <ListItemText primary={category.name} secondary={`${category.productCount} products`} />
              </ListItemButton>
            ))}
            <Divider sx={{ my: 1 }} />
            <ListItemButton component={RouterLink} to="/account/orders" onClick={() => setMobileOpen(false)}>
              <ListItemIcon><ReceiptLongIcon fontSize="small" /></ListItemIcon>
              <ListItemText primary="My orders" />
            </ListItemButton>
            <ListItemButton component={RouterLink} to="/account/wishlist" onClick={() => setMobileOpen(false)}>
              <ListItemIcon><FavoriteBorderIcon fontSize="small" /></ListItemIcon>
              <ListItemText primary="Wishlist" />
            </ListItemButton>
            <ListItemButton component={RouterLink} to="/cart" onClick={() => setMobileOpen(false)}>
              <ListItemIcon><ShoppingBagOutlinedIcon fontSize="small" /></ListItemIcon>
              <ListItemText primary={`Cart (${cartCount})`} />
            </ListItemButton>
            {isStaff(user) && (
              <ListItemButton component={RouterLink} to="/admin" onClick={() => setMobileOpen(false)}>
                <ListItemIcon><AdminPanelSettingsIcon fontSize="small" /></ListItemIcon>
                <ListItemText primary="Admin dashboard" />
              </ListItemButton>
            )}
            {isDeliveryPartner(user) && (
              <ListItemButton component={RouterLink} to="/delivery" onClick={() => setMobileOpen(false)}>
                <ListItemIcon><LocalShippingIcon fontSize="small" /></ListItemIcon>
                <ListItemText primary="Delivery dashboard" />
              </ListItemButton>
            )}
            <Divider sx={{ my: 1 }} />
            {user ? (
              <>
                <ListItemButton component={RouterLink} to="/account/profile" onClick={() => setMobileOpen(false)}>
                  <ListItemIcon><PersonOutlineIcon fontSize="small" /></ListItemIcon>
                  <ListItemText primary={`Profile · ${user.fullName}`} />
                </ListItemButton>
                <ListItemButton onClick={handleLogout}>
                  <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                  <ListItemText primary="Sign out" />
                </ListItemButton>
              </>
            ) : (
              <>
                <ListItemButton component={RouterLink} to="/login" onClick={() => setMobileOpen(false)}>
                  <ListItemText primary="Sign in" />
                </ListItemButton>
                <ListItemButton component={RouterLink} to="/register" onClick={() => setMobileOpen(false)}>
                  <ListItemText primary="Create account" />
                </ListItemButton>
              </>
            )}
            {user && (
              <Typography variant="caption" color="text.secondary" sx={{ px: 2, display: 'block', mt: 1 }}>
                Home area: {homeRouteFor(user)}
              </Typography>
            )}
          </List>
        </Box>
      </Drawer>
    </>
  );
}
