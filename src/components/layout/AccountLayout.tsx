import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Avatar,
  Box,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import VerifiedUserRoundedIcon from '@mui/icons-material/VerifiedUserRounded';
import MarkEmailUnreadRoundedIcon from '@mui/icons-material/MarkEmailUnreadRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { orderApi } from '@/api/endpoints';
import { useUnreadCount, useWishlist } from '@/hooks/useStore';
import { useAuthStore } from '@/stores/authStore';
import { formatDate, humanize, initials } from '@/lib/format';
import ScrollToTop from '@/components/common/ScrollToTop';
import PageContainer from '@/components/layout/PageContainer';

const NAV_ITEMS = [
  { label: 'Profile', shortLabel: 'Profile', to: '/account/profile', icon: <PersonOutlineIcon fontSize="small" /> },
  { label: 'Orders', shortLabel: 'Orders', to: '/account/orders', icon: <ReceiptLongOutlinedIcon fontSize="small" /> },
  { label: 'Addresses', shortLabel: 'Address', to: '/account/addresses', icon: <LocationOnOutlinedIcon fontSize="small" /> },
  { label: 'Wishlist', shortLabel: 'Wishlist', to: '/account/wishlist', icon: <FavoriteBorderIcon fontSize="small" /> },
  { label: 'Notifications', shortLabel: 'Alerts', to: '/account/notifications', icon: <NotificationsNoneOutlinedIcon fontSize="small" /> },
];

export default function AccountLayout() {
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const wishlist = useWishlist();
  const unread = useUnreadCount();
  const orders = useQuery({
    queryKey: ['orders', 'account-hero', user?.id],
    queryFn: () => orderApi.list({ page: 0, size: 1 }),
    enabled: !!user,
    staleTime: 30_000,
  });

  const active =
    NAV_ITEMS.find(
      (item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`),
    )?.to ?? '/account/profile';

  const firstName = user?.fullName?.trim().split(/\s+/)[0] ?? 'there';
  const stats = [
    { label: 'Orders', value: orders.data?.totalElements, to: '/account/orders' },
    { label: 'Wishlist', value: wishlist.data?.totalItems, to: '/account/wishlist' },
    { label: 'Unread', value: unread.data?.unread, to: '/account/notifications' },
  ];

  return (
    <PageContainer sx={{ py: { xs: 2.5, md: 4.5 } }}>
      <ScrollToTop />

      {/* Account hero */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: { xs: 4, md: 5 },
          p: { xs: 2.5, sm: 3.5, md: 4 },
          color: '#fff',
          background: 'linear-gradient(120deg, #24124d 0%, #4c1d95 48%, #9d174d 100%)',
          boxShadow: '0 30px 60px -36px rgba(76, 29, 149, 0.85)',
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 88% 8%, rgba(251,191,36,0.34), transparent 34%), radial-gradient(circle at 8% 100%, rgba(236,72,153,0.32), transparent 40%)',
            pointerEvents: 'none',
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1.2px, transparent 1.2px)',
            backgroundSize: '18px 18px',
            maskImage: 'linear-gradient(100deg, transparent 30%, #000 100%)',
            WebkitMaskImage: 'linear-gradient(100deg, transparent 30%, #000 100%)',
            opacity: 0.5,
            pointerEvents: 'none',
          },
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 2.25, sm: 2.5 }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          sx={{ position: 'relative', zIndex: 1 }}
        >
          <Avatar
            sx={{
              width: { xs: 64, sm: 82 },
              height: { xs: 64, sm: 82 },
              flexShrink: 0,
              bgcolor: 'rgba(255,255,255,0.18)',
              border: '3px solid rgba(255,255,255,0.6)',
              color: '#fff',
              fontSize: { xs: '1.35rem', sm: '1.75rem' },
              fontWeight: 800,
              boxShadow: '0 18px 36px -20px rgba(0,0,0,0.65)',
              backdropFilter: 'blur(8px)',
            }}
          >
            {initials(user?.fullName ?? '')}
          </Avatar>

          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant="overline"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                lineHeight: 1,
                letterSpacing: '0.16em',
                fontWeight: 700,
                opacity: 0.82,
              }}
            >
              <AutoAwesomeRoundedIcon sx={{ fontSize: 15, color: '#fcd34d' }} />
              My account
            </Typography>
            <Typography
              variant="h4"
              component="h1"
              sx={{
                mt: 0.5,
                color: '#fff',
                fontWeight: 800,
                lineHeight: 1.15,
                fontSize: { xs: '1.65rem', sm: '2rem', md: '2.25rem' },
                overflowWrap: 'anywhere',
              }}
            >
              Hello, {firstName}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mt: 0.5, color: 'rgba(255,255,255,0.78)', overflowWrap: 'anywhere' }}
            >
              {user?.fullName}
              {user?.email ? ` · ${user.email}` : ''}
            </Typography>

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.5 }}>
              {user?.createdAt && (
                <Chip
                  size="small"
                  icon={<CalendarMonthRoundedIcon />}
                  label={`Member since ${formatDate(user.createdAt)}`}
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.12)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.18)',
                    '& .MuiChip-icon': { color: '#fcd34d' },
                  }}
                />
              )}
              <Chip
                size="small"
                icon={user?.emailVerified ? <VerifiedUserRoundedIcon /> : <MarkEmailUnreadRoundedIcon />}
                label={user?.emailVerified ? 'Email verified' : 'Email not verified'}
                sx={{
                  bgcolor: user?.emailVerified ? 'rgba(255,255,255,0.12)' : 'rgba(251,191,36,0.2)',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.18)',
                  '& .MuiChip-icon': { color: user?.emailVerified ? '#86efac' : '#fcd34d' },
                }}
              />
              {user?.roles
                .filter((role) => role !== 'CUSTOMER')
                .map((role) => (
                  <Chip
                    key={role}
                    size="small"
                    label={humanize(role)}
                    sx={{
                      bgcolor: 'rgba(255,255,255,0.12)',
                      color: '#fff',
                      border: '1px solid rgba(255,255,255,0.18)',
                    }}
                  />
                ))}
            </Stack>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: { xs: 1, sm: 1.25 },
              width: { xs: '100%', sm: 'auto' },
              flexShrink: 0,
            }}
          >
            {stats.map((stat) => (
              <Box
                key={stat.label}
                component={RouterLink}
                to={stat.to}
                sx={{
                  minWidth: { sm: 82 },
                  px: { xs: 0.75, sm: 1.5 },
                  py: { xs: 1, sm: 1.25 },
                  borderRadius: 3,
                  bgcolor: 'rgba(255,255,255,0.11)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  backdropFilter: 'blur(8px)',
                  textAlign: 'center',
                  textDecoration: 'none',
                  color: '#fff',
                  transition: 'background 160ms ease, transform 160ms ease',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.18)', transform: 'translateY(-1px)' },
                  '&:focus-visible': { outline: '2px solid #fcd34d', outlineOffset: 2 },
                }}
              >
                <Typography variant="h6" sx={{ color: '#fff', fontWeight: 800, lineHeight: 1.1 }}>
                  {stat.value ?? '–'}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ display: 'block', mt: 0.35, color: 'rgba(255,255,255,0.76)', fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  {stat.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </Stack>
      </Box>

      {/* Section navigation */}
      <Box
        component="nav"
        aria-label="Account sections"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          gap: { xs: 0.5, sm: 0.75 },
          p: { xs: 0.75, sm: 0.85 },
          mt: 2.5,
          mb: 3,
          borderRadius: 4,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: '0 20px 44px -38px rgba(17, 24, 39, 0.55)',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const selected = active === item.to;
          return (
            <Box
              key={item.to}
              component={RouterLink}
              to={item.to}
              aria-current={selected ? 'page' : undefined}
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                alignItems: 'center',
                justifyContent: 'center',
                gap: { xs: 0.35, md: 1 },
                minHeight: { xs: 52, md: 46 },
                px: { xs: 0.5, md: 1.5 },
                py: { xs: 0.9, md: 1 },
                borderRadius: 3,
                textDecoration: 'none',
                fontWeight: 700,
                lineHeight: 1.15,
                fontSize: { xs: '0.66rem', sm: '0.75rem', md: '0.86rem' },
                whiteSpace: 'nowrap',
                color: selected ? '#fff' : 'text.primary',
                background: selected
                  ? 'linear-gradient(135deg, #4c1d95, #7e22ce 58%, #a21caf)'
                  : 'transparent',
                boxShadow: selected ? '0 12px 24px -12px rgba(109, 40, 217, 0.7)' : 'none',
                transition: 'background 160ms ease, color 160ms ease, transform 160ms ease, box-shadow 160ms ease',
                '&:hover': {
                  bgcolor: selected ? undefined : 'selectedSurface',
                  color: selected ? '#fff' : 'primary.main',
                },
                '&:focus-visible': { outline: '2px solid #7c3aed', outlineOffset: 2 },
              }}
            >
              <Box component="span" sx={{ display: 'inline-flex' }}>
                {item.icon}
              </Box>
              <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>{item.shortLabel}</Box>
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{item.label}</Box>
            </Box>
          );
        })}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Outlet />
      </Box>
    </PageContainer>
  );
}
