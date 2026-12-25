import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, CircularProgress, Link, Stack, TextField, Typography } from '@mui/material';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import { authApi } from '@/api/endpoints';
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/lib/validation';
import { getErrorMessage } from '@/lib/errors';
import AuthLayout from '@/components/layout/AuthLayout';

export default function ForgotPasswordPage() {
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    setApiError(null);
    setSubmitting(true);
    try {
      const response = await authApi.forgotPassword(values.email.trim());
      setSentMessage(response.message || 'If an account exists for that email, a password reset link is on its way.');
    } catch (error) {
      setApiError(getErrorMessage(error, 'We could not process your request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your account email and we will send you a secure link to reset it."
      footer={
        <Typography variant="body2" color="text.secondary">
          Remembered it?{' '}
          <Link component={RouterLink} to="/login" fontWeight={700}>
            Back to sign in
          </Link>
        </Typography>
      }
    >
      {sentMessage ? (
        <Box sx={{ textAlign: 'center', py: 1 }}>
          <MarkEmailReadOutlinedIcon color="primary" sx={{ fontSize: 56, mb: 1 }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
            Check your inbox
          </Typography>
          <Alert severity="success" sx={{ textAlign: 'left', mb: 2.5 }}>
            {sentMessage}
          </Alert>
          <Button component={RouterLink} to="/login" variant="contained" fullWidth size="large">
            Back to sign in
          </Button>
        </Box>
      ) : (
        <>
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
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={submitting}
                startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
              >
                {submitting ? 'Sending link…' : 'Send reset link'}
              </Button>
            </Stack>
          </Box>
        </>
      )}
    </AuthLayout>
  );
}
