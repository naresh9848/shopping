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
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import ImageUrlField from '@/components/admin/ImageUrlField';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { CategoryRequest, CategoryResponse } from '@/types/api';

interface CategoryFormState {
  name: string;
  slug: string;
  description: string;
  parentId: string;
  imageUrl: string;
  enabled: boolean;
  sortOrder: string;
}

const EMPTY_FORM: CategoryFormState = {
  name: '',
  slug: '',
  description: '',
  parentId: '',
  imageUrl: '',
  enabled: true,
  sortOrder: '0',
};

/** Collects the ids of a category and all of its descendants so they cannot be chosen as parent. */
function descendantIds(all: CategoryResponse[], rootId: number): Set<number> {
  const result = new Set<number>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const category of all) {
      if (category.parentId != null && result.has(category.parentId) && !result.has(category.id)) {
        result.add(category.id);
        changed = true;
      }
    }
  }
  return result;
}

function CategoryDialog({
  open,
  editing,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: CategoryResponse | null;
  categories: CategoryResponse[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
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
            name: editing.name,
            slug: editing.slug,
            description: editing.description ?? '',
            parentId: editing.parentId != null ? String(editing.parentId) : '',
            imageUrl: editing.imageUrl ?? '',
            enabled: editing.enabled,
            sortOrder: String(editing.sortOrder),
          }
        : EMPTY_FORM,
    );
  }
  if (!open && initialisedFor !== null) {
    setInitialisedFor(null);
  }

  const blockedParents = editing ? descendantIds(categories, editing.id) : new Set<number>();
  const parentOptions = categories
    .filter((c) => !blockedParents.has(c.id))
    .sort((a, b) => a.name.localeCompare(b.name));

  const submit = async () => {
    if (form.name.trim().length < 2) {
      setError('Category name is required (min. 2 characters).');
      return;
    }
    const sortOrder = Number(form.sortOrder);
    if (!Number.isInteger(sortOrder)) {
      setError('Sort order must be a whole number.');
      return;
    }
    const body: CategoryRequest = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      description: form.description.trim() || undefined,
      parentId: form.parentId ? Number(form.parentId) : null,
      imageUrl: form.imageUrl.trim() || undefined,
      enabled: form.enabled,
      sortOrder,
    };
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await adminApi.updateCategory(editing.id, body);
        notify(`${body.name} updated`, 'success');
      } else {
        await adminApi.createCategory(body);
        notify(`${body.name} created`, 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this category.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editing ? 'Edit category' : 'Add category'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <TextField label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} slotProps={{ htmlInput: { maxLength: 100 } }} />
          <TextField
            label="Slug (optional)"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            helperText="Lowercase letters, digits and hyphens. Auto-generated from the name when left blank."
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField label="Description" multiline minRows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
            <FormControl fullWidth>
              <InputLabel id="cat-parent-label">Parent category</InputLabel>
              <Select
                labelId="cat-parent-label"
                label="Parent category"
                value={form.parentId}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
              >
                <MenuItem value="">None (top-level)</MenuItem>
                {parentOptions.map((c) => (
                  <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField label="Sort order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} helperText="Lower numbers appear first" />
          </Box>
          <ImageUrlField label="Image URL" value={form.imageUrl} onChange={(url) => setForm({ ...form, imageUrl: url })} previewAspect="16 / 9" />
          <FormControlLabel
            control={<Switch checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />}
            label={<Typography variant="body2">Enabled (visible in the storefront)</Typography>}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create category'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (category: CategoryResponse) => {
    setEditing(category);
    setDialogOpen(true);
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteCategory(deleteTarget.id);
      notify(`${deleteTarget.name} deleted`, 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not delete this category'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const all = categories.data ?? [];
  const byParent = new Map<number | null, CategoryResponse[]>();
  for (const category of all) {
    const key = category.parentId ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(category);
  }
  for (const list of byParent.values()) list.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const rows: { category: CategoryResponse; depth: number }[] = [];
  const visited = new Set<number>();
  const walk = (parentId: number | null, depth: number) => {
    for (const category of byParent.get(parentId) ?? []) {
      if (visited.has(category.id)) continue;
      visited.add(category.id);
      rows.push({ category, depth });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);
  // Include orphans (e.g. parent filtered out) so nothing is hidden.
  for (const category of all) {
    if (!visited.has(category.id)) rows.push({ category, depth: 0 });
  }

  return (
    <>
      <AdminPageHeader
        title="Categories"
        subtitle="Organise your catalogue so customers can browse by department."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Add category
          </Button>
        }
      />

      {categories.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={58} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : categories.isError ? (
        <ErrorState message="We couldn't load categories." onRetry={() => void categories.refetch()} />
      ) : rows.length === 0 ? (
        <Paper>
          <EmptyState
            icon={<AddIcon />}
            title="No categories yet"
            description="Create categories such as Sarees, Chudidars or Lehengas to organise your boutique catalogue."
            actionLabel="Add category"
            onAction={openCreate}
          />
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em' } }}>
                <TableCell>Category</TableCell>
                <TableCell>Slug</TableCell>
                <TableCell align="right">Products</TableCell>
                <TableCell align="right">Sort</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(({ category, depth }) => (
                <TableRow key={category.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, pl: depth * 2.5 }}>
                      {category.imageUrl ? (
                        <Box component="img" src={resolveImageUrl(category.imageUrl)} alt="" sx={{ width: 36, height: 36, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }} />
                      ) : (
                        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, bgcolor: 'mutedSurface', flexShrink: 0 }} />
                      )}
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{category.name}</Typography>
                        {category.description && (
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 320 }}>
                            {category.description}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell><Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{category.slug}</Typography></TableCell>
                  <TableCell align="right">{category.productCount}</TableCell>
                  <TableCell align="right">{category.sortOrder}</TableCell>
                  <TableCell>
                    <Chip size="small" label={category.enabled ? 'Enabled' : 'Hidden'} color={category.enabled ? 'success' : 'default'} variant="outlined" sx={{ height: 22 }} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <IconButton size="small" onClick={() => openEdit(category)} aria-label={`Edit ${category.name}`}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => setDeleteTarget(category)} aria-label={`Delete ${category.name}`}>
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

      <CategoryDialog
        open={dialogOpen}
        editing={editing}
        categories={all}
        onClose={() => setDialogOpen(false)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this category?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed. Categories that still have products or subcategories cannot be deleted.`
            : ''
        }
        confirmLabel="Delete category"
        tone="error"
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
