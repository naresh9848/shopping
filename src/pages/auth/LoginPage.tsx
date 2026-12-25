import { useState } from 'react';
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { loginSchema, type LoginValues } from '@/lib/validation';
import { getErrorMessage } from '@/lib/errors';
import { useSession } from '@/hooks/useSession';
import { homeRouteFor, useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import AuthLayout from '@/components/layout/AuthLayout';
import PasswordField from '@/components/common/PasswordField';
import type { AuthResponse } from '@/types/api';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@vvboutique.local', password: 'Customer@12345' },
  { label: 'Admin', email: 'admin@vvboutique.local', password: 'Admin@12345' },
  { label: 'Manager', email: 'manager@vvboutique.local', password: 'Manager@12345' },
  { label: 'Delivery', email: 'delivery@vvboutique.local', password: 'Delivery@12345' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useSession();
  const { notify } = useToast();
  const user = useAuthStore((s) => s.user);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const from = (location.state as { from?: string } | null)?.from;

  if (user && !submitting) {
    return <Navigate to={from || homeRouteFor(user)} replace />;
  }

  const onSubmit = async (values: LoginValues) => {
    setApiError(null);
    setSubmitting(true);
    try {
      const auth: AuthResponse = await login({ email: values.email.trim(), password: values.password });
      notify(`Welcome back, ${auth.user.fullName.split(' ')[0]}!`, 'success');
      navigate(from || homeRouteFor(auth.user), { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error, 'Unable to sign in. Please check your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    setApiError(null);
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your account to continue shopping."
      footer={
        <Typography variant="body2" color="text.secondary">
          New to VV Boutique?{' '}
          <Link component={RouterLink} to="/register" state={location.state} fontWeight={700}>
            Create an account
          </Link>
        </Typography>
      }
    >
      {apiError && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setApiError(null)}>
          {apiError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2.25}>
          <TextField
            label="Email address"
            type="email"
            autoComplete="email"
            fullWidth
            required
            autoFocus
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
          />
          <Box>
            <PasswordField
              label="Password"
              autoComplete="current-password"
              fullWidth
              required
              {...register('password')}
              error={!!errors.password}
              helperText={errors.password?.message}
            />
            <Box sx={{ textAlign: 'right', mt: 0.75 }}>
              <Link component={RouterLink} to="/forgot-password" variant="body2" fontWeight={600}>
                Forgot password?
              </Link>
            </Box>
          </Box>
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
      </Box>

      <Divider sx={{ my: 3 }}>
        <Typography variant="caption" color="text.secondary">
          Demo accounts
        </Typography>
      </Divider>

      <Box sx={{ p: 1.75, borderRadius: 2.5, bgcolor: 'background.default', border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
          Try VV Boutique instantly with a pre-seeded account:
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {DEMO_ACCOUNTS.map((account) => (
            <Chip
              key={account.email}
              label={account.label}
              size="small"
              variant="outlined"
              onClick={() => fillDemo(account.email, account.password)}
              sx={{ fontWeight: 600, bgcolor: 'background.paper' }}
            />
          ))}
        </Stack>
      </Box>
    </AuthLayout>
  );
}
