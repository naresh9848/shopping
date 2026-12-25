import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Container, Stack, Typography } from '@mui/material';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { useAuthStore } from '@/stores/authStore';

export default function NotFoundPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <Container maxWidth="md" sx={{ py: { xs: 8, md: 12 }, textAlign: 'center' }}>
      <SearchOffIcon sx={{ fontSize: 84, color: 'primary.main', opacity: 0.85, mb: 1 }} />
      <Typography variant="h2" sx={{ fontWeight: 800, fontSize: { xs: '2.4rem', md: '3.4rem' } }}>
        404
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 700, mt: 1 }}>
        We couldn&apos;t find that page
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4, maxWidth: 460, mx: 'auto' }}>
        The page may have been moved, removed or never existed. Let&apos;s get you back to shopping.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
        <Button component={RouterLink} to="/" variant="contained" size="large">
          Back to home
        </Button>
        <Button component={RouterLink} to="/products" variant="outlined" size="large">
          Browse products
        </Button>
        {user && (
          <Button component={RouterLink} to="/account/orders" color="inherit" size="large">
            My orders
          </Button>
        )}
      </Stack>
      <Box sx={{ mt: 6 }}>
        <Typography variant="caption" color="text.secondary">
          404 · Page not found
        </Typography>
      </Box>
    </Container>
  );
}
