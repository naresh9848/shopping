import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, CircularProgress, Link, Stack, Typography } from '@mui/material';
import { authApi } from '@/api/endpoints';
import { resetPasswordSchema, type ResetPasswordValues } from '@/lib/validation';
import { getErrorMessage } from '@/lib/errors';
import { useToast } from '@/components/common/ToastProvider';
import AuthLayout from '@/components/layout/AuthLayout';
import PasswordField from '@/components/common/PasswordField';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const navigate = useNavigate();
  const { notify } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetPasswordValues) => {
    if (!token) return;
    setApiError(null);
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, values.newPassword, values.confirmPassword);
      notify('Password updated. Please sign in with your new password.', 'success');
      navigate('/login', { replace: true });
    } catch (error) {
      setApiError(getErrorMessage(error, 'This reset link may be invalid or expired. Please request a new one.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="Reset link missing" subtitle="This page needs a valid password reset link.">
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          The reset link is missing its token. Please open the link from your email again or request a new one.
        </Alert>
        <Stack spacing={1.5}>
          <Button component={RouterLink} to="/forgot-password" variant="contained" fullWidth size="large">
            Request a new link
          </Button>
          <Button component={RouterLink} to="/login" color="inherit" fullWidth>
            Back to sign in
          </Button>
        </Stack>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick a strong password you haven't used before."
      footer={
        <Typography variant="body2" color="text.secondary">
          <Link component={RouterLink} to="/login" fontWeight={700}>
            Back to sign in
          </Link>
        </Typography>
      }
    >
      {apiError && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
          onClose={() => setApiError(null)}
          action={
            <Button color="inherit" size="small" component={RouterLink} to="/forgot-password">
              New link
            </Button>
          }
        >
          {apiError}
        </Alert>
      )}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2.25}>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            fullWidth
            required
            autoFocus
            {...register('newPassword')}
            error={!!errors.newPassword}
            helperText={errors.newPassword?.message ?? '8+ characters with upper, lower, number & symbol'}
          />
          <PasswordField
            label="Confirm new password"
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
            {submitting ? 'Updating password…' : 'Reset password'}
          </Button>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
