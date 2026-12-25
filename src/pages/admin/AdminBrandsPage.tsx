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
  FormControlLabel,
  IconButton,
  Paper,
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
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import ImageUrlField from '@/components/admin/ImageUrlField';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { BrandRequest, BrandResponse } from '@/types/api';

function BrandDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: BrandResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [initialisedFor, setInitialisedFor] = useState<number | 'new' | null>(null);

  const targetKey = editing ? editing.id : 'new';
  if (open && initialisedFor !== targetKey) {
    setInitialisedFor(targetKey);
    setError(null);
    setName(editing?.name ?? '');
    setSlug(editing?.slug ?? '');
    setDescription(editing?.description ?? '');
    setLogoUrl(editing?.logoUrl ?? '');
    setEnabled(editing?.enabled ?? true);
  }
  if (!open && initialisedFor !== null) setInitialisedFor(null);

  const submit = async () => {
    if (name.trim().length < 2) {
      setError('Brand name is required (min. 2 characters).');
      return;
    }
    const body: BrandRequest = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || undefined,
      logoUrl: logoUrl.trim() || undefined,
      enabled,
    };
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await adminApi.updateBrand(editing.id, body);
        notify(`${body.name} updated`, 'success');
      } else {
        await adminApi.createBrand(body);
        notify(`${body.name} created`, 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this brand.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editing ? 'Edit brand' : 'Add brand'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <TextField label="Name" required value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField
            label="Slug (optional)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            helperText="Auto-generated from the name when left blank."
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField label="Description" multiline minRows={2} value={description} onChange={(e) => setDescription(e.target.value)} slotProps={{ htmlInput: { maxLength: 1000 } }} />
          <ImageUrlField label="Logo URL" value={logoUrl} onChange={setLogoUrl} previewAspect="1 / 1" />
          <FormControlLabel
            control={<Switch checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />}
            label={<Typography variant="body2">Enabled (visible in the storefront)</Typography>}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create brand'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminBrandsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const brands = useQuery({ queryKey: ['admin', 'brands'], queryFn: adminApi.brands });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<BrandResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] });

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteBrand(deleteTarget.id);
      notify(`${deleteTarget.name} deleted`, 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not delete this brand'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Brands"
        subtitle="Manage the brands customers can filter and shop by."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            Add brand
          </Button>
        }
      />

      {brands.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={58} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : brands.isError ? (
        <ErrorState message="We couldn't load brands." onRetry={() => void brands.refetch()} />
      ) : (brands.data?.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            icon={<AddIcon />}
            title="No brands yet"
            description="Add the brands you stock so customers can discover them."
            actionLabel="Add brand"
            onAction={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          />
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em' } }}>
                <TableCell>Brand</TableCell>
                <TableCell>Slug</TableCell>
                <TableCell align="right">Products</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {brands.data?.map((brand) => (
                <TableRow key={brand.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 1.5,
                          bgcolor: 'mutedSurface',
                          display: 'grid',
                          placeItems: 'center',
                          overflow: 'hidden',
                          flexShrink: 0,
                          border: '1px solid',
                          borderColor: 'divider',
                        }}
                      >
                        {brand.logoUrl ? (
                          <Box component="img" src={resolveImageUrl(brand.logoUrl)} alt="" sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 0.5 }} />
                        ) : (
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary' }}>{brand.name.slice(0, 2).toUpperCase()}</Typography>
                        )}
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{brand.name}</Typography>
                        {brand.description && (
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 360 }}>
                            {brand.description}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell><Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{brand.slug}</Typography></TableCell>
                  <TableCell align="right">{brand.productCount}</TableCell>
                  <TableCell>
                    <Chip size="small" label={brand.enabled ? 'Enabled' : 'Hidden'} color={brand.enabled ? 'success' : 'default'} variant="outlined" sx={{ height: 22 }} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <IconButton
                        size="small"
                        aria-label={`Edit ${brand.name}`}
                        onClick={() => {
                          setEditing(brand);
                          setDialogOpen(true);
                        }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" aria-label={`Delete ${brand.name}`} onClick={() => setDeleteTarget(brand)}>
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

      <BrandDialog open={dialogOpen} editing={editing} onClose={() => setDialogOpen(false)} onSaved={refresh} />
      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this brand?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed. Brands that still have products cannot be deleted.`
            : ''
        }
        confirmLabel="Delete brand"
        tone="error"
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
