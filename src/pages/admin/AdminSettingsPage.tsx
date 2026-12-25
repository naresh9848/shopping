import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { adminApi } from '@/api/endpoints';
import { isAdmin, useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { ForbiddenPanel } from '@/components/common/Guards';
import ErrorState from '@/components/common/ErrorState';

const KNOWN_FIELDS: {
  key: string;
  label: string;
  helper: string;
  multiline?: boolean;
  type?: string;
  placeholder?: string;
}[] = [
  { key: 'store_name', label: 'Store name', helper: 'Displayed in the header, footer and transactional emails.' },
  { key: 'store_tagline', label: 'Store tagline', helper: 'Short tagline shown in the footer and page metadata.' },
  { key: 'announcement', label: 'Announcement bar', helper: 'Optional message shown at the very top of the storefront. Leave blank to hide it.', multiline: true },
  { key: 'support_email', label: 'Support email', helper: 'Shown on the contact page and used for customer replies.', type: 'email' },
  { key: 'support_phone', label: 'Support phone', helper: 'Shown on the contact page and footer.', placeholder: '+91 90000 00000' },
  { key: 'store_address', label: 'Store address', helper: 'Registered business address shown on contact and invoice pages.', multiline: true },
  { key: 'return_window_days', label: 'Return window (days)', helper: 'Number of days after delivery in which customers can request a return (1–365).', type: 'number' },
];

export default function AdminSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const admin = isAdmin(user);
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const settings = useQuery({ queryKey: ['admin', 'settings'], queryFn: adminApi.settings, enabled: admin });
  const [values, setValues] = useState<Record<string, string>>({});
  const [initialValues, setInitialValues] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!hydrated && settings.data) {
      const map: Record<string, string> = {};
      for (const setting of settings.data) map[setting.key] = setting.value ?? '';
      for (const field of KNOWN_FIELDS) if (!(field.key in map)) map[field.key] = '';
      setValues(map);
      setInitialValues(map);
      setHydrated(true);
    }
  }, [settings.data, hydrated]);

  if (!admin) {
    return (
      <>
        <AdminPageHeader title="Store settings" subtitle="Configure storefront content and policies." />
        <ForbiddenPanel />
      </>
    );
  }

  const descriptionByKey = new Map((settings.data ?? []).map((s) => [s.key, s.description]));
  const knownKeys = new Set(KNOWN_FIELDS.map((f) => f.key));
  const extraSettings = (settings.data ?? []).filter((s) => !knownKeys.has(s.key));

  const dirtyKeys = Object.keys(values).filter((key) => (values[key] ?? '') !== (initialValues[key] ?? ''));

  const save = async () => {
    if (values.return_window_days != null && values.return_window_days.trim() !== '') {
      const days = Number(values.return_window_days);
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        setError('Return window must be a whole number between 1 and 365 days.');
        return;
      }
    }
    setError(null);
    setSaving(true);
    try {
      const payload: Record<string, string> = {};
      for (const key of dirtyKeys) payload[key] = values[key] ?? '';
      // Include all known fields so newly added keys are created too.
      for (const field of KNOWN_FIELDS) {
        if (!(field.key in payload) && (values[field.key] ?? '') !== (initialValues[field.key] ?? '')) {
          payload[field.key] = values[field.key] ?? '';
        }
      }
      if (Object.keys(payload).length === 0) {
        notify('No changes to save', 'info');
        return;
      }
      const updated = await adminApi.updateSettings(payload);
      const map: Record<string, string> = {};
      for (const setting of updated) map[setting.key] = setting.value ?? '';
      for (const field of KNOWN_FIELDS) if (!(field.key in map)) map[field.key] = '';
      setValues(map);
      setInitialValues(map);
      void queryClient.invalidateQueries({ queryKey: ['store-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
      notify('Store settings saved', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save settings.'));
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setValues(initialValues);
    setError(null);
  };

  return (
    <>
      <AdminPageHeader
        title="Store settings"
        subtitle="Storefront details, support contacts, announcement and returns policy."
        actions={
          <>
            <Button variant="outlined" startIcon={<RestartAltIcon />} onClick={reset} disabled={saving || dirtyKeys.length === 0}>
              Reset
            </Button>
            <Button variant="contained" startIcon={<SaveOutlinedIcon />} onClick={() => void save()} disabled={saving || dirtyKeys.length === 0}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </>
        }
      />

      {settings.isLoading ? (
        <Stack spacing={2}>
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={64} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : settings.isError ? (
        <ErrorState message="We couldn't load settings." onRetry={() => void settings.refetch()} />
      ) : (
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 320px' }, alignItems: 'start' }}>
          <Paper sx={{ p: { xs: 2.5, md: 3 } }}>
            {error && <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setError(null)}>{error}</Alert>}
            {dirtyKeys.length > 0 && (
              <Alert severity="info" sx={{ mb: 2.5 }}>
                You have {dirtyKeys.length} unsaved change{dirtyKeys.length === 1 ? '' : 's'}.
              </Alert>
            )}
            <Stack spacing={2.5}>
              {KNOWN_FIELDS.map((field) => (
                <TextField
                  key={field.key}
                  label={field.label}
                  type={field.type ?? 'text'}
                  value={values[field.key] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  helperText={descriptionByKey.get(field.key) ?? field.helper}
                  multiline={field.multiline}
                  minRows={field.multiline ? 2 : undefined}
                  placeholder={field.placeholder}
                  fullWidth
                  slotProps={{
                    htmlInput: {
                      maxLength: 5000,
                      min: field.type === 'number' ? 1 : undefined,
                      max: field.type === 'number' ? 365 : undefined,
                    },
                  }}
                />
              ))}
            </Stack>

            {extraSettings.length > 0 && (
              <>
                <Divider sx={{ my: 3 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>Additional settings</Typography>
                <Stack spacing={2}>
                  {extraSettings.map((setting) => (
                    <TextField
                      key={setting.key}
                      label={setting.key}
                      value={values[setting.key] ?? setting.value ?? ''}
                      onChange={(e) => setValues((prev) => ({ ...prev, [setting.key]: e.target.value }))}
                      helperText={setting.description}
                      fullWidth
                    />
                  ))}
                </Stack>
              </>
            )}
          </Paper>

          <Stack spacing={2}>
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Good to know</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25, lineHeight: 1.7 }}>
                Changes take effect immediately across the storefront. The announcement bar is the first thing customers see — keep it short
                and relevant.
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                The return window applies to new return requests. Existing orders keep the window that was active when they were delivered.
              </Typography>
            </Paper>
            <Paper sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Keys managed here</Typography>
              <Stack spacing={0.5}>
                {KNOWN_FIELDS.map((field) => (
                  <Typography key={field.key} variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                    {field.key}
                  </Typography>
                ))}
              </Stack>
            </Paper>
          </Stack>
        </Box>
      )}
    </>
  );
}
