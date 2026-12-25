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
import { formatMoney } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { ShippingMethodRequest, ShippingMethodResponse } from '@/types/api';

interface MethodForm {
  name: string;
  code: string;
  description: string;
  baseCharge: string;
  freeShippingThreshold: string;
  estimatedDaysMin: string;
  estimatedDaysMax: string;
  active: boolean;
  sortOrder: string;
}

const EMPTY_FORM: MethodForm = {
  name: '',
  code: '',
  description: '',
  baseCharge: '0',
  freeShippingThreshold: '',
  estimatedDaysMin: '2',
  estimatedDaysMax: '5',
  active: true,
  sortOrder: '0',
};

function ShippingMethodDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: ShippingMethodResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState<MethodForm>(EMPTY_FORM);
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
            code: editing.code,
            description: editing.description ?? '',
            baseCharge: String(editing.baseCharge),
            freeShippingThreshold: editing.freeShippingThreshold != null ? String(editing.freeShippingThreshold) : '',
            estimatedDaysMin: String(editing.estimatedDaysMin),
            estimatedDaysMax: String(editing.estimatedDaysMax),
            active: editing.active,
            sortOrder: String(editing.sortOrder),
          }
        : EMPTY_FORM,
    );
  }
  if (!open && initialisedFor !== null) setInitialisedFor(null);

  const submit = async () => {
    if (form.name.trim().length < 2) {
      setError('Method name is required.');
      return;
    }
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9_]{2,40}$/.test(code)) {
      setError('Code must be 2–40 letters, digits or underscores (e.g. STANDARD, EXPRESS).');
      return;
    }
    const baseCharge = Number(form.baseCharge);
    if (!Number.isFinite(baseCharge) || baseCharge < 0) {
      setError('Base charge must be zero or more.');
      return;
    }
    const min = Number(form.estimatedDaysMin);
    const max = Number(form.estimatedDaysMax);
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max < 0) {
      setError('Estimated delivery days must be whole numbers (0 or more).');
      return;
    }
    if (max < min) {
      setError('Maximum delivery days cannot be less than minimum days.');
      return;
    }
    let freeThreshold: number | null = null;
    if (form.freeShippingThreshold.trim() !== '') {
      freeThreshold = Number(form.freeShippingThreshold);
      if (!Number.isFinite(freeThreshold) || freeThreshold < 0) {
        setError('Free shipping threshold must be zero or more.');
        return;
      }
    }
    const sortOrder = Number(form.sortOrder);
    if (!Number.isInteger(sortOrder)) {
      setError('Sort order must be a whole number.');
      return;
    }
    const body: ShippingMethodRequest = {
      name: form.name.trim(),
      code,
      description: form.description.trim() || undefined,
      baseCharge,
      freeShippingThreshold: freeThreshold,
      estimatedDaysMin: min,
      estimatedDaysMax: max,
      active: form.active,
      sortOrder,
    };
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await adminApi.updateShippingMethod(editing.id, body);
        notify(`${body.name} updated`, 'success');
      } else {
        await adminApi.createShippingMethod(body);
        notify(`${body.name} created`, 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this shipping method.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{editing ? 'Edit shipping method' : 'Add shipping method'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 2fr) minmax(0, 1fr)' } }}>
            <TextField label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Standard delivery" slotProps={{ htmlInput: { maxLength: 80 } }} />
            <TextField label="Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="STANDARD" helperText="Unique identifier" slotProps={{ htmlInput: { maxLength: 40 } }} />
          </Box>
          <TextField label="Description" multiline minRows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Delivered in 3–5 business days" slotProps={{ htmlInput: { maxLength: 255 } }} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' } }}>
            <TextField label="Base charge (₹)" required type="number" value={form.baseCharge} onChange={(e) => setForm({ ...form, baseCharge: e.target.value })} slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            <TextField label="Free shipping above (₹)" type="number" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })} helperText="Leave blank to always charge" slotProps={{ htmlInput: { min: 0, step: '0.01' } }} />
            <TextField label="Min delivery days" required type="number" value={form.estimatedDaysMin} onChange={(e) => setForm({ ...form, estimatedDaysMin: e.target.value })} slotProps={{ htmlInput: { min: 0, step: 1 } }} />
            <TextField label="Max delivery days" required type="number" value={form.estimatedDaysMax} onChange={(e) => setForm({ ...form, estimatedDaysMax: e.target.value })} slotProps={{ htmlInput: { min: 0, step: 1 } }} />
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, alignItems: 'center' }}>
            <TextField label="Sort order" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} helperText="Lower numbers appear first at checkout" />
            <FormControlLabel
              control={<Switch checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />}
              label={<Typography variant="body2">Active (offered at checkout)</Typography>}
            />
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create method'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminShippingPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const methods = useQuery({ queryKey: ['admin', 'shipping-methods'], queryFn: adminApi.shippingMethods });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShippingMethodResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShippingMethodResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'shipping-methods'] });

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteShippingMethod(deleteTarget.id);
      notify(`${deleteTarget.name} deleted`, 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not delete this shipping method'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const rows = [...(methods.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

  return (
    <>
      <AdminPageHeader
        title="Shipping methods"
        subtitle="Configure delivery options, charges and estimated delivery windows."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            Add shipping method
          </Button>
        }
      />

      {methods.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} variant="rounded" height={62} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : methods.isError ? (
        <ErrorState message="We couldn't load shipping methods." onRetry={() => void methods.refetch()} />
      ) : rows.length === 0 ? (
        <Paper>
          <EmptyState
            icon={<AddIcon />}
            title="No shipping methods"
            description="Add at least one shipping method so customers can check out."
            actionLabel="Add shipping method"
            onAction={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          />
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                <TableCell sx={{ minWidth: 200 }}>Method</TableCell>
                <TableCell>Code</TableCell>
                <TableCell align="right">Base charge</TableCell>
                <TableCell>Free above</TableCell>
                <TableCell>Delivery estimate</TableCell>
                <TableCell align="right">Sort</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((method) => (
                <TableRow key={method.id} hover>
                  <TableCell sx={{ minWidth: 200 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{method.name}</Typography>
                    {method.description && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', maxWidth: 300 }}>{method.description}</Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}><Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{method.code}</Typography></TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>{method.baseCharge > 0 ? formatMoney(method.baseCharge) : 'Free'}</TableCell>
                  <TableCell>{method.freeShippingThreshold != null ? formatMoney(method.freeShippingThreshold) : '—'}</TableCell>
                  <TableCell>{method.estimatedDaysMin}–{method.estimatedDaysMax} days</TableCell>
                  <TableCell align="right">{method.sortOrder}</TableCell>
                  <TableCell>
                    <Chip size="small" label={method.active ? 'Active' : 'Inactive'} color={method.active ? 'success' : 'default'} variant="outlined" sx={{ height: 22 }} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <IconButton
                        size="small"
                        aria-label={`Edit ${method.name}`}
                        onClick={() => {
                          setEditing(method);
                          setDialogOpen(true);
                        }}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" aria-label={`Delete ${method.name}`} onClick={() => setDeleteTarget(method)}>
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

      <ShippingMethodDialog open={dialogOpen} editing={editing} onClose={() => setDialogOpen(false)} onSaved={refresh} />
      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this shipping method?"
        message={deleteTarget ? `"${deleteTarget.name}" will no longer be offered at checkout.` : ''}
        confirmLabel="Delete method"
        tone="error"
        loading={deleting}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
