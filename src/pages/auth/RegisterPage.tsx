import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { registerSchema, type RegisterValues } from '@/lib/validation';
import { getErrorMessage } from '@/lib/errors';
import { useSession } from '@/hooks/useSession';
import { useToast } from '@/components/common/ToastProvider';
import AuthLayout from '@/components/layout/AuthLayout';
import PasswordField from '@/components/common/PasswordField';

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { register: registerUser } = useSession();
  const { notify } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: RegisterValues) => {
    setApiError(null);
    setSubmitting(true);
    try {
      await registerUser({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      notify('Welcome to VV Boutique! Your account is ready.', 'success');
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || '/', { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error, 'We could not create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join VV Boutique for faster checkout, order tracking and personalised picks."
      footer={
        <Typography variant="body2" color="text.secondary">
          Already have an account?{' '}
          <Link component={RouterLink} to="/login" state={location.state} fontWeight={700}>
            Sign in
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
        <Stack spacing={2}>
          <TextField
            label="Full name"
            autoComplete="name"
            fullWidth
            required
            autoFocus
            {...register('fullName')}
            error={!!errors.fullName}
            helperText={errors.fullName?.message}
          />
          <TextField
            label="Email address"
            type="email"
            autoComplete="email"
            fullWidth
            required
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
          />
          <TextField
            label="Mobile number"
            autoComplete="tel"
            fullWidth
            required
            placeholder="10-digit mobile number"
            {...register('phone')}
            error={!!errors.phone}
            helperText={errors.phone?.message ?? 'We will use this for delivery updates'}
          />
          <PasswordField
            label="Password"
            autoComplete="new-password"
            fullWidth
            required
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message ?? '8+ characters with upper, lower, number & symbol'}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            fullWidth
            required
            {...register('confirmPassword')}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
          />
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>
          <Typography variant="caption" color="text.secondary" textAlign="center">
            By creating an account you agree to our{' '}
            <Link component={RouterLink} to="/page/terms" color="inherit">
              Terms
            </Link>{' '}
            and{' '}
            <Link component={RouterLink} to="/page/privacy" color="inherit">
              Privacy Policy
            </Link>
            .
          </Typography>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
