import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Switch,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { authApi, userApi } from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from '@/lib/validation';
import PasswordField from '@/components/common/PasswordField';
import type { NotificationPreferencesRequest, UserResponse } from '@/types/api';

type Tone = 'plain' | 'lavender' | 'warm';
type ColorMode = 'light' | 'dark';

function toneCardSx(tone: Tone, mode: ColorMode) {
  if (tone === 'plain') {
    return { bgcolor: 'background.paper', borderColor: 'divider' };
  }
  if (tone === 'lavender') {
    return {
      background:
        mode === 'dark'
          ? 'linear-gradient(160deg, rgba(126,34,206,0.16) 0%, rgba(21,21,36,0.9) 72%)'
          : 'linear-gradient(160deg, #faf7ff 0%, #ffffff 72%)',
      borderColor: mode === 'dark' ? 'rgba(168,85,247,0.28)' : '#eae1fb',
    };
  }
  return {
    background:
      mode === 'dark'
        ? 'linear-gradient(160deg, rgba(217,119,6,0.14) 0%, rgba(21,21,36,0.9) 72%)'
        : 'linear-gradient(160deg, #fffaf2 0%, #ffffff 72%)',
    borderColor: mode === 'dark' ? 'rgba(251,191,36,0.24)' : '#f5e6cf',
  };
}

function toneIconSx(tone: Tone, mode: ColorMode) {
  if (tone === 'lavender') {
    return {
      bgcolor: mode === 'dark' ? 'rgba(192,132,252,0.16)' : 'rgba(126,34,206,0.12)',
      color: mode === 'dark' ? '#c084fc' : '#7e22ce',
    };
  }
  if (tone === 'warm') {
    return {
      bgcolor: mode === 'dark' ? 'rgba(251,191,36,0.16)' : 'rgba(217,119,6,0.13)',
      color: mode === 'dark' ? '#fbbf24' : '#b45309',
    };
  }
  return {
    bgcolor: mode === 'dark' ? 'rgba(129,140,248,0.16)' : 'rgba(79,70,229,0.1)',
    color: mode === 'dark' ? '#a5b4fc' : '#4f46e5',
  };
}

function SectionCard({
  icon,
  title,
  subtitle,
  tone = 'plain',
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  tone?: Tone;
  children: ReactNode;
}) {
  const theme = useTheme();
  const mode = theme.palette.mode;
  return (
    <Box
      component="section"
      sx={{
        minWidth: 0,
        borderRadius: 4,
        p: { xs: 2.25, sm: 3 },
        border: '1px solid',
        boxShadow:
          mode === 'dark'
            ? '0 20px 44px -36px rgba(0, 0, 0, 0.8)'
            : '0 20px 44px -36px rgba(17, 24, 39, 0.42)',
        ...toneCardSx(tone, mode),
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 2.25 }}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2.5,
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            ...toneIconSx(tone, mode),
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.25 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        </Box>
      </Stack>
      {children}
    </Box>
  );
}

function PreferenceRow({
  icon,
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        py: 1.35,
        borderBottom: '1px solid',
        borderColor: 'divider',
        '&:last-of-type': { borderBottom: 0, pb: 0 },
        '&:first-of-type': { pt: 0.25 },
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          color: 'primary.main',
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.45 }}>
          {description}
        </Typography>
      </Box>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        inputProps={{ 'aria-label': title }}
        sx={{ flexShrink: 0 }}
      />
    </Box>
  );
}

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPreferencesRequest>({
    orderUpdates: user?.notifyOrderUpdates ?? true,
    promotions: user?.notifyPromotions ?? true,
    email: user?.notifyEmail ?? true,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [resending, setResending] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { fullName: user?.fullName ?? '', phone: user?.phone ?? '' },
  });

  const passwordForm = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  if (!user) return null;

  const saveProfile = async (values: ProfileValues) => {
    setProfileError(null);
    setSavingProfile(true);
    try {
      const updated = await userApi.updateProfile({ fullName: values.fullName.trim(), phone: values.phone.trim() });
      setUser(updated);
      notify('Profile updated', 'success');
    } catch (error) {
      setProfileError(getErrorMessage(error, 'We could not update your profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const savePreference = async (next: NotificationPreferencesRequest) => {
    setPrefs(next);
    setSavingPrefs(true);
    try {
      const updated: UserResponse = await userApi.updateNotificationPreferences(next);
      setUser(updated);
      notify('Notification preferences saved', 'success');
    } catch (error) {
      setPrefs({
        orderUpdates: user.notifyOrderUpdates,
        promotions: user.notifyPromotions,
        email: user.notifyEmail,
      });
      notify(getErrorMessage(error, 'Could not save your preferences'), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const resendVerification = async () => {
    setResending(true);
    try {
      await authApi.resendVerification();
      notify('Verification email sent. Please check your inbox.', 'success');
    } catch (error) {
      notify(getErrorMessage(error, 'Could not send the verification email.'), 'error');
    } finally {
      setResending(false);
    }
  };

  const changePassword = async (values: ChangePasswordValues) => {
    setPasswordError(null);
    setChangingPassword(true);
    try {
      await userApi.changePassword(values);
      passwordForm.reset();
      notify('Password changed. Please sign in again with your new password.', 'success');
      // Changing the password revokes all sessions (token version + refresh tokens).
      await useAuthStore.getState().logout(false);
      queryClient.clear();
      navigate('/login', { replace: true });
    } catch (error) {
      setPasswordError(getErrorMessage(error, 'We could not change your password.'));
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <Box>
      {!user.emailVerified && (
        <Alert severity="warning" icon={<VerifiedUserOutlinedIcon />} sx={{ mb: 2.5, borderRadius: 3 }}>
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
            Please verify your email address ({user.email}) to secure your account and receive order updates.
          </Typography>
          <Button
            color="inherit"
            size="small"
            onClick={() => void resendVerification()}
            disabled={resending}
            sx={{ mt: 1, px: 1.25, whiteSpace: 'nowrap' }}
          >
            {resending ? 'Sending…' : 'Resend verification email'}
          </Button>
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gap: 2.5,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.15fr) minmax(0, 0.85fr)' },
          alignItems: 'start',
        }}
      >
        {/* Personal details */}
        <SectionCard
          icon={<PersonOutlineRoundedIcon />}
          title="Personal details"
          subtitle="Keep your contact details up to date for order updates and receipts."
        >
          {profileError && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 2.5 }} onClose={() => setProfileError(null)}>
              {profileError}
            </Alert>
          )}
          <Box component="form" onSubmit={profileForm.handleSubmit(saveProfile)} noValidate>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
              }}
            >
              <TextField
                label="Full name"
                fullWidth
                required
                {...profileForm.register('fullName')}
                error={!!profileForm.formState.errors.fullName}
                helperText={profileForm.formState.errors.fullName?.message}
              />
              <TextField
                label="Mobile number"
                fullWidth
                required
                {...profileForm.register('phone')}
                error={!!profileForm.formState.errors.phone}
                helperText={profileForm.formState.errors.phone?.message}
              />
              <Box sx={{ gridColumn: { sm: '1 / -1' } }}>
                <TextField
                  label="Email address"
                  fullWidth
                  value={user.email}
                  disabled
                  helperText="Email cannot be changed. Contact support if you need help."
                />
              </Box>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} alignItems={{ sm: 'center' }} sx={{ mt: 2.5 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={savingProfile || !profileForm.formState.isDirty}
                startIcon={savingProfile ? <CircularProgress size={16} color="inherit" /> : undefined}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {savingProfile ? 'Saving…' : 'Save changes'}
              </Button>
              <Typography variant="caption" color="text.secondary">
                Changes are reflected across your account immediately.
              </Typography>
            </Stack>
          </Box>
        </SectionCard>

        <Stack spacing={2.5}>
          {/* Notification preferences */}
          <SectionCard
            icon={<MailOutlineRoundedIcon />}
            title="Notification preferences"
            subtitle="Choose what updates you receive — changes save automatically."
            tone="lavender"
          >
            <Stack>
              <PreferenceRow
                icon={<LocalShippingOutlinedIcon fontSize="small" />}
                title="Order updates"
                description="Payment, shipping, delivery and return updates for your orders."
                checked={prefs.orderUpdates}
                disabled={savingPrefs}
                onChange={(checked) => void savePreference({ ...prefs, orderUpdates: checked })}
              />
              <PreferenceRow
                icon={<LocalOfferOutlinedIcon fontSize="small" />}
                title="Offers & promotions"
                description="Exclusive deals, coupons and new arrivals."
                checked={prefs.promotions}
                disabled={savingPrefs}
                onChange={(checked) => void savePreference({ ...prefs, promotions: checked })}
              />
              <PreferenceRow
                icon={<MailOutlineRoundedIcon fontSize="small" />}
                title="Email notifications"
                description="Also send these notifications to your email inbox."
                checked={prefs.email}
                disabled={savingPrefs}
                onChange={(checked) => void savePreference({ ...prefs, email: checked })}
              />
            </Stack>
          </SectionCard>

          {/* Password */}
          <SectionCard
            icon={<LockOutlinedIcon />}
            title="Change password"
            subtitle="Choose a strong password. You will be asked to sign in again for security."
            tone="warm"
          >
            {passwordError && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: 2.5 }} onClose={() => setPasswordError(null)}>
                {passwordError}
              </Alert>
            )}
            <Box component="form" onSubmit={passwordForm.handleSubmit(changePassword)} noValidate>
              <Stack spacing={2}>
                <PasswordField
                  label="Current password"
                  autoComplete="current-password"
                  fullWidth
                  required
                  {...passwordForm.register('currentPassword')}
                  error={!!passwordForm.formState.errors.currentPassword}
                  helperText={passwordForm.formState.errors.currentPassword?.message}
                />
                <PasswordField
                  label="New password"
                  autoComplete="new-password"
                  fullWidth
                  required
                  {...passwordForm.register('newPassword')}
                  error={!!passwordForm.formState.errors.newPassword}
                  helperText={passwordForm.formState.errors.newPassword?.message ?? '8+ characters with upper, lower, number & symbol'}
                />
                <PasswordField
                  label="Confirm new password"
                  autoComplete="new-password"
                  fullWidth
                  required
                  {...passwordForm.register('confirmPassword')}
                  error={!!passwordForm.formState.errors.confirmPassword}
                  helperText={passwordForm.formState.errors.confirmPassword?.message}
                />
                <Box>
                  <Button
                    type="submit"
                    variant="outlined"
                    disabled={changingPassword}
                    startIcon={changingPassword ? <CircularProgress size={16} /> : undefined}
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    {changingPassword ? 'Updating…' : 'Update password'}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </SectionCard>
        </Stack>
      </Box>
    </Box>
  );
}
