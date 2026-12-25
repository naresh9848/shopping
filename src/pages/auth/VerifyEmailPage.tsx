import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Link, Stack, Typography } from '@mui/material';
import MarkEmailReadOutlinedIcon from '@mui/icons-material/MarkEmailReadOutlined';
import { authApi, userApi } from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { getErrorMessage } from '@/lib/errors';
import { useToast } from '@/components/common/ToastProvider';
import AuthLayout from '@/components/layout/AuthLayout';

type VerifyState = 'idle' | 'verifying' | 'success' | 'error';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const { notify } = useToast();
  const [state, setState] = useState<VerifyState>(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!token || startedRef.current) return;
    startedRef.current = true;
    setState('verifying');
    authApi
      .verifyEmail(token)
      .then(async (response) => {
        setMessage(response.message || 'Your email address is verified.');
        setState('success');
        // Refresh the signed-in user's profile so the verified flag updates everywhere.
        if (useAuthStore.getState().user) {
          try {
            const fresh = await userApi.me();
            setUser(fresh);
          } catch {
            // Non-critical; the flag updates on the next profile fetch.
          }
        }
      })
      .catch((error) => {
        setMessage(getErrorMessage(error, 'This verification link is invalid or has expired.'));
        setState('error');
      });
  }, [token, setUser]);

  const handleResend = async () => {
    if (!user) return;
    setResending(true);
    try {
      await authApi.resendVerification();
      setResent(true);
      notify('Verification email sent. Please check your inbox.', 'success');
    } catch (error) {
      notify(getErrorMessage(error, 'Could not send the verification email right now.'), 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle={
        state === 'success'
          ? 'Thanks for confirming your email address.'
          : 'Email verification keeps your account secure and helps you recover it.'
      }
      footer={
        <Typography variant="body2" color="text.secondary">
          <Link component={RouterLink} to={user ? '/' : '/login'} fontWeight={700}>
            {user ? 'Continue shopping' : 'Back to sign in'}
          </Link>
        </Typography>
      }
    >
      {state === 'verifying' && (
        <Box sx={{ textAlign: 'center', py: 3 }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            Verifying your email address…
          </Typography>
        </Box>
      )}

      {state === 'success' && (
        <Box sx={{ textAlign: 'center', py: 1 }}>
          <MarkEmailReadOutlinedIcon color="success" sx={{ fontSize: 60, mb: 1 }} />
          <Alert severity="success" sx={{ textAlign: 'left', mb: 2.5 }}>
            {message}
          </Alert>
          <Button component={RouterLink} to={user ? '/' : '/login'} variant="contained" size="large" fullWidth>
            {user ? 'Continue shopping' : 'Sign in'}
          </Button>
        </Box>
      )}

      {state === 'error' && (
        <>
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {message}
          </Alert>
          <Stack spacing={1.5}>
            {user ? (
              <Button
                variant="contained"
                size="large"
                fullWidth
                onClick={() => void handleResend()}
                disabled={resending || resent}
              >
                {resending ? 'Sending…' : resent ? 'Verification email sent' : 'Send a new verification email'}
              </Button>
            ) : (
              <Button component={RouterLink} to="/login" variant="contained" size="large" fullWidth>
                Sign in to resend
              </Button>
            )}
            <Button component={RouterLink} to="/" color="inherit" fullWidth>
              Back to store
            </Button>
          </Stack>
        </>
      )}

      {state === 'idle' && (
        <>
          <Alert severity="info" sx={{ mb: 2.5 }}>
            {user
              ? user.emailVerified
                ? 'Your email address is already verified.'
                : `We have sent a verification link to ${user.email}. Open it on this device to verify your account.`
              : 'Open the verification link from your email to verify your account. If you are already signed in you can request a new link from your profile.'}
          </Alert>
          {user && !user.emailVerified ? (
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={() => void handleResend()}
              disabled={resending || resent}
            >
              {resending ? 'Sending…' : resent ? 'Verification email sent' : 'Resend verification email'}
            </Button>
          ) : (
            <Button component={RouterLink} to="/login" variant="contained" size="large" fullWidth>
              Go to sign in
            </Button>
          )}
        </>
      )}
    </AuthLayout>
  );
}
