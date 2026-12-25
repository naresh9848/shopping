import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import ImageUrlField from '@/components/admin/ImageUrlField';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { BannerPosition, BannerRequest, BannerResponse } from '@/types/api';

function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toIso(local: string): string | null {
  if (!local) return null;
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

interface BannerForm {
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  ctaLabel: string;
  position: BannerPosition;
  sortOrder: string;
  active: boolean;
  startDate: string;
  endDate: string;
}

const EMPTY_FORM: BannerForm = {
  title: '',
  subtitle: '',
  imageUrl: '',
  linkUrl: '',
  ctaLabel: '',
  position: 'HERO',
  sortOrder: '0',
  active: true,
  startDate: '',
  endDate: '',
};

function BannerDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: BannerResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [initialisedFor, setInitialisedFor] = useState<number | 'new' | null>(null);

  const targetKey = editing ? editing.id : 'new';
  if (open && initialisedFor !== targetKey) {
    setInitialisedFor(targetKey);
    setError(null);
    setForm(
      editing
        ? {
            title: editing.title,
            subtitle: editing.subtitle ?? '',
            imageUrl: editing.imageUrl,
            linkUrl: editing.linkUrl ?? '',
            ctaLabel: editing.ctaLabel ?? '',
            position: editing.position,
            sortOrder: String(editing.sortOrder),
            active: editing.active,
            startDate: toLocalInput(editing.startDate),
            endDate: toLocalInput(editing.endDate),
          }
        : EMPTY_FORM,
    );
  }
  if (!open && initialisedFor !== null) setInitialisedFor(null);

  const submit = async () => {
    if (form.title.trim().length < 2) {
      setError('Banner title is required.');
      return;
    }
    if (!form.imageUrl.trim()) {
      setError('A banner image is required. Upload one or paste an image URL.');
      return;
    }
    const sortOrder = Number(form.sortOrder);
    if (!Number.isInteger(sortOrder)) {
      setError('Sort order must be a whole number.');
      return;
    }
    const startDate = toIso(form.startDate);
    const endDate = toIso(form.endDate);
    if (startDate && endDate && new Date(endDate).getTime() <= new Date(startDate).getTime()) {
      setError('End date must be after the start date.');
      return;
    }
    const body: BannerRequest = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || undefined,
      imageUrl: form.imageUrl.trim(),
      linkUrl: form.linkUrl.trim() || undefined,
      ctaLabel: form.ctaLabel.trim() || undefined,
      position: form.position,
      sortOrder,
      active: form.active,
      startDate,
      endDate,
    };
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await adminApi.updateBanner(editing.id, body);
        notify(`Banner "${body.title}" updated`, 'success');
      } else {
        await adminApi.createBanner(body);
        notify(`Banner "${body.title}" created`, 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this banner.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editing ? 'Edit banner' : 'Add banner'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <TextField label="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} slotProps={{ htmlInput: { maxLength: 150 } }} />
          <TextField label="Subtitle" multiline minRows={2} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} slotProps={{ htmlInput: { maxLength: 500 } }} />
          <ImageUrlField label="Banner image" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} required previewAspect="21 / 9" />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
            <TextField label="Link URL" value={form.linkUrl} onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} placeholder="/products?category=sarees" helperText="Where clicking the banner goes" slotProps={{ htmlInput: { maxLength: 500 } }} />
            <TextField label="Button label" value={form.ctaLabel} onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })} placeholder="Shop now" slotProps={{ htmlInput: { maxLength: 60 } }} />
            <FormControl fullWidth>
              <InputLabel id="banner-position-label">Position</InputLabel>
              <Select labelId="banner-position-label" label="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value as BannerPosition })}>
                <MenuItem value="HERO">Hero (home page carousel)</MenuItem>
                <MenuItem value="STRIP">Strip (promotional strip)</MenuItem>
                <MenuItem value="CATEGORY">Category banner</MenuItem>
              </Select>
            </FormControl>
            <TextField label="Sort order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} helperText="Lower numbers appear first" />
            <TextField label="Start date (optional)" type="datetime-local" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField label="End date (optional)" type="datetime-local" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
          </Box>
          <FormControlLabel
            control={<Switch checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />}
            label={<Typography variant="body2">Active (visible in the storefront when within the date window)</Typography>}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create banner'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminBannersPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const banners = useQuery({ queryKey: ['admin', 'banners'], queryFn: adminApi.banners });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<BannerResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BannerResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
    void queryClient.invalidateQueries({ queryKey: ['banners'] });
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteBanner(deleteTarget.id);
      notify(`Banner "${deleteTarget.title}" deleted`, 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not delete this banner'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const rows = [...(banners.data ?? [])].sort(
    (a, b) => a.position.localeCompare(b.position) || a.sortOrder - b.sortOrder || a.id - b.id,
  );

  return (
    <>
      <AdminPageHeader
        title="Banners"
        subtitle="Promotional banners shown on the home page and category pages."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            Add banner
          </Button>
        }
      />

      {banners.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" height={78} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : banners.isError ? (
        <ErrorState message="We couldn't load banners." onRetry={() => void banners.refetch()} />
      ) : rows.length === 0 ? (
        <Paper>
          <EmptyState
            icon={<AddIcon />}
            title="No banners yet"
            description="Create eye-catching promotional banners for your storefront."
            actionLabel="Add banner"
            onAction={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          />
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" sx={{ minWidth: 860 }}>
            <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                <TableCell>Banner</TableCell>
                <TableCell>Position</TableCell>
                <TableCell>Schedule</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((banner) => (
                <TableRow key={banner.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      <Box component="img" src={resolveImageUrl(banner.imageUrl)} alt="" sx={{ width: 104, height: 44, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{banner.title}</Typography>
                        {banner.subtitle && (
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 300 }}>{banner.subtitle}</Typography>
                        )}
                        {banner.ctaLabel && (
                          <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                            Button: {banner.ctaLabel}{banner.linkUrl ? ` → ${banner.linkUrl}` : ''}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.5} alignItems="flex-start">
                      <Chip size="small" label={banner.position} variant="outlined" sx={{ height: 22, fontWeight: 600 }} />
                      <Typography variant="caption" color="text.secondary">Order {banner.sortOrder}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {banner.startDate || banner.endDate ? (
                      <>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          From {banner.startDate ? formatDate(banner.startDate) : 'now'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          To {banner.endDate ? formatDate(banner.endDate) : 'no end'}
                        </Typography>
                      </>
                    ) : (
                      <Typography variant="caption" color="text.secondary">Always on</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={banner.active ? 'Active' : 'Inactive'} color={banner.active ? 'success' : 'default'} variant="outlined" sx={{ height: 22 }} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <IconButton
                        size="small"
                        aria-label={`Edit ${banner.title}`}
                        onClick={() => {
                          setEditing(banner);
                          setDialogOpen(true);
                        }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" aria-label={`Delete ${banner.title}`} onClick={() => setDeleteTarget(banner)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <BannerDialog open={dialogOpen} editing={editing} onClose={() => setDialogOpen(false)} onSaved={refresh} />
      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this banner?"
        message={deleteTarget ? `"${deleteTarget.title}" will be removed from the storefront immediately.` : ''}
        confirmLabel="Delete banner"
        tone="error"
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
