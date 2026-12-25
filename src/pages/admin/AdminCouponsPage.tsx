import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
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
import SearchIcon from '@mui/icons-material/Search';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, formatMoney, formatPrice } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { CouponRequest, CouponResponse, DiscountType } from '@/types/api';

const PAGE_SIZE = 12;

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

function toIso(local: string): string | null {
  if (!local) return null;
  const date = new Date(local);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

interface CouponForm {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: string;
  minOrderAmount: string;
  maxDiscountAmount: string;
  startDate: string;
  endDate: string;
  usageLimit: string;
  perCustomerLimit: string;
  firstOrderOnly: boolean;
  active: boolean;
  productIds: number[];
  categoryIds: number[];
}

function defaultForm(): CouponForm {
  const start = new Date();
  const end = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: '10',
    minOrderAmount: '',
    maxDiscountAmount: '',
    startDate: toLocalInput(start.toISOString()),
    endDate: toLocalInput(end.toISOString()),
    usageLimit: '',
    perCustomerLimit: '1',
    firstOrderOnly: false,
    active: true,
    productIds: [],
    categoryIds: [],
  };
}

function CouponDialog({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: CouponResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const [form, setForm] = useState<CouponForm>(defaultForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [initialisedFor, setInitialisedFor] = useState<number | 'new' | null>(null);

  const productsQuery = useQuery({
    queryKey: ['admin', 'products', 'coupon-picker'],
    queryFn: () => adminApi.products({ size: 100 }),
    enabled: open,
  });
  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: adminApi.categories,
    enabled: open,
  });

  const targetKey = editing ? editing.id : 'new';
  if (open && initialisedFor !== targetKey) {
    setInitialisedFor(targetKey);
    setError(null);
    if (editing) {
      setForm({
        code: editing.code,
        description: editing.description ?? '',
        discountType: editing.discountType,
        discountValue: String(editing.discountValue),
        minOrderAmount: editing.minOrderAmount != null ? String(editing.minOrderAmount) : '',
        maxDiscountAmount: editing.maxDiscountAmount != null ? String(editing.maxDiscountAmount) : '',
        startDate: toLocalInput(editing.startDate),
        endDate: toLocalInput(editing.endDate),
        usageLimit: editing.usageLimit != null ? String(editing.usageLimit) : '',
        perCustomerLimit: String(editing.perCustomerLimit),
        firstOrderOnly: editing.firstOrderOnly,
        active: editing.active,
        productIds: editing.productIds,
        categoryIds: editing.categoryIds,
      });
    } else {
      setForm(defaultForm());
    }
  }
  if (!open && initialisedFor !== null) setInitialisedFor(null);

  if (!open) return null;

  const products = productsQuery.data?.content ?? [];
  const categories = categoriesQuery.data ?? [];

  const submit = async () => {
    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      setError('Coupon code must be 3–30 letters, digits, hyphens or underscores.');
      return;
    }
    const value = Number(form.discountValue);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Discount value must be greater than zero.');
      return;
    }
    if (form.discountType === 'PERCENTAGE' && value > 100) {
      setError('Percentage discount cannot exceed 100%.');
      return;
    }
    const startDate = toIso(form.startDate);
    const endDate = toIso(form.endDate);
    if (!startDate || !endDate) {
      setError('Start and end date/time are required.');
      return;
    }
    if (new Date(endDate).getTime() <= new Date(startDate).getTime()) {
      setError('End date must be after the start date.');
      return;
    }
    const perCustomer = Number(form.perCustomerLimit);
    if (!Number.isInteger(perCustomer) || perCustomer < 1) {
      setError('Per-customer limit must be a whole number of at least 1.');
      return;
    }
    let usageLimit: number | null = null;
    if (form.usageLimit.trim() !== '') {
      usageLimit = Number(form.usageLimit);
      if (!Number.isInteger(usageLimit) || usageLimit < 1) {
        setError('Total usage limit must be a whole number of at least 1 (or leave blank for unlimited).');
        return;
      }
    }
    let minOrderAmount: number | null = null;
    if (form.minOrderAmount.trim() !== '') {
      minOrderAmount = Number(form.minOrderAmount);
      if (!Number.isFinite(minOrderAmount) || minOrderAmount < 0) {
        setError('Minimum order amount must be zero or more.');
        return;
      }
    }
    let maxDiscountAmount: number | null = null;
    if (form.maxDiscountAmount.trim() !== '') {
      maxDiscountAmount = Number(form.maxDiscountAmount);
      if (!Number.isFinite(maxDiscountAmount) || maxDiscountAmount < 0) {
        setError('Maximum discount must be zero or more.');
        return;
      }
    }

    const body: CouponRequest = {
      code,
      description: form.description.trim() || undefined,
      discountType: form.discountType,
      discountValue: value,
      minOrderAmount,
      maxDiscountAmount,
      startDate,
      endDate,
      usageLimit,
      perCustomerLimit: perCustomer,
      firstOrderOnly: form.firstOrderOnly,
      active: form.active,
      productIds: form.productIds,
      categoryIds: form.categoryIds,
    };

    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await adminApi.updateCoupon(editing.id, body);
        notify(`Coupon ${code} updated`, 'success');
      } else {
        await adminApi.createCoupon(body);
        notify(`Coupon ${code} created`, 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this coupon.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="md" fullWidth>
      <DialogTitle>{editing ? `Edit coupon ${editing.code}` : 'Create coupon'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, mt: 0.5 }}>
          <TextField
            label="Coupon code"
            required
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            helperText="3–30 letters, digits, hyphens or underscores"
            slotProps={{ htmlInput: { maxLength: 30 } }}
          />
          <FormControl fullWidth>
            <InputLabel id="coupon-type-label">Discount type</InputLabel>
            <Select
              labelId="coupon-type-label"
              label="Discount type"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value as DiscountType })}
            >
              <MenuItem value="PERCENTAGE">Percentage (%)</MenuItem>
              <MenuItem value="FIXED">Fixed amount (₹)</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label={form.discountType === 'PERCENTAGE' ? 'Discount percent' : 'Discount amount (₹)'}
            required
            type="number"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
            slotProps={{ htmlInput: { min: 0.01, step: '0.01', max: form.discountType === 'PERCENTAGE' ? 100 : undefined } }}
          />
          <TextField
            label="Max discount (₹)"
            type="number"
            value={form.maxDiscountAmount}
            onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
            helperText={form.discountType === 'PERCENTAGE' ? 'Caps the discount for percentage coupons' : 'Typically unused for fixed coupons'}
            slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
          />
          <TextField
            label="Minimum order amount (₹)"
            type="number"
            value={form.minOrderAmount}
            onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
            helperText="Leave blank for no minimum"
            slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
          />
          <TextField
            label="Total usage limit"
            type="number"
            value={form.usageLimit}
            onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
            helperText="Leave blank for unlimited redemptions"
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
          />
          <TextField
            label="Starts at"
            type="datetime-local"
            required
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Ends at"
            type="datetime-local"
            required
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Per-customer limit"
            type="number"
            required
            value={form.perCustomerLimit}
            onChange={(e) => setForm({ ...form, perCustomerLimit: e.target.value })}
            helperText="How many times one customer can use this coupon"
            slotProps={{ htmlInput: { min: 1, max: 100, step: 1 } }}
          />
          <TextField
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          <FormControl fullWidth>
            <InputLabel id="coupon-products-label">Applies to products</InputLabel>
            <Select
              labelId="coupon-products-label"
              label="Applies to products"
              multiple
              value={form.productIds}
              onChange={(e) => {
                const value = e.target.value;
                setForm({ ...form, productIds: typeof value === 'string' ? value.split(',').map(Number) : (value as number[]) });
              }}
              renderValue={(selected) => (selected.length === 0 ? 'All products' : `${selected.length} selected`)}
            >
              {(products.length === 0 ? editing?.productIds ?? [] : products).map((entry: any) => (
                <MenuItem key={entry.id} value={entry.id}>
                  {entry.name}
                </MenuItem>
              ))}
            </Select>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, ml: 1.75 }}>
              Leave empty to allow any product.
            </Typography>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="coupon-categories-label">Applies to categories</InputLabel>
            <Select
              labelId="coupon-categories-label"
              label="Applies to categories"
              multiple
              value={form.categoryIds}
              onChange={(e) => {
                const value = e.target.value;
                setForm({ ...form, categoryIds: typeof value === 'string' ? value.split(',').map(Number) : (value as number[]) });
              }}
              renderValue={(selected) => (selected.length === 0 ? 'All categories' : `${selected.length} selected`)}
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>
              ))}
            </Select>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, ml: 1.75 }}>
              Leave empty to allow any category.
            </Typography>
          </FormControl>
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
            <FormControlLabel
              control={<Switch checked={form.firstOrderOnly} onChange={(e) => setForm({ ...form, firstOrderOnly: e.target.checked })} />}
              label={<Typography variant="body2">First order only</Typography>}
            />
            <FormControlLabel
              control={<Switch checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />}
              label={<Typography variant="body2">Active</Typography>}
            />
          </Stack>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Create coupon'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminCouponsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const q = searchParams.get('q') ?? '';
  const activeFilter = searchParams.get('active') ?? '';
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CouponResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (mutate: (p: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const coupons = useQuery({
    queryKey: ['admin', 'coupons', { q, activeFilter, page }],
    queryFn: () =>
      adminApi.coupons({
        q: q.trim() || undefined,
        active: activeFilter === '' ? undefined : activeFilter === 'true',
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });

  const toggleActive = async (coupon: CouponResponse) => {
    setBusy(true);
    try {
      await adminApi.updateCouponStatus(coupon.id, !coupon.active);
      notify(`${coupon.code} ${coupon.active ? 'deactivated' : 'activated'}`, 'success');
      refresh();
    } catch (err) {
      notify(getErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await adminApi.deleteCoupon(deleteTarget.id);
      notify(`Coupon ${deleteTarget.code} deleted`, 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not delete this coupon'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Coupons"
        subtitle="Create promotional codes, set limits and control when offers go live."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            Create coupon
          </Button>
        }
      />

      <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Search code or description…"
          value={q}
          onChange={(e) => update((p) => { if (e.target.value) p.set('q', e.target.value); else p.delete('q'); })}
          sx={{ flexGrow: 1, minWidth: 220, maxWidth: 380 }}
          slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search coupons' } }}
        />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="coupon-active-filter">Status</InputLabel>
          <Select
            labelId="coupon-active-filter"
            label="Status"
            value={activeFilter}
            onChange={(e) => update((p) => { if (e.target.value) p.set('active', e.target.value); else p.delete('active'); })}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="true">Active</MenuItem>
            <MenuItem value="false">Inactive</MenuItem>
          </Select>
        </FormControl>
        {(q || activeFilter) && (
          <Button size="small" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>Reset</Button>
        )}
      </Paper>

      {coupons.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={58} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : coupons.isError ? (
        <ErrorState message="We couldn't load coupons." onRetry={() => void coupons.refetch()} />
      ) : (coupons.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            icon={<AddIcon />}
            title={q || activeFilter ? 'No coupons match these filters' : 'No coupons yet'}
            description={q || activeFilter ? 'Try changing the search or status filter.' : 'Create your first promo code to run a discount campaign.'}
            actionLabel={q || activeFilter ? 'Clear filters' : 'Create coupon'}
            onAction={q || activeFilter ? () => setSearchParams(new URLSearchParams(), { replace: true }) : undefined}
          />
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" sx={{ minWidth: 940 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                  <TableCell>Code</TableCell>
                  <TableCell>Discount</TableCell>
                  <TableCell>Requirements</TableCell>
                  <TableCell>Validity</TableCell>
                  <TableCell align="right">Used</TableCell>
                  <TableCell>Active</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {coupons.data?.content.map((coupon) => (
                  <TableRow key={coupon.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 800, fontFamily: 'monospace', letterSpacing: '0.03em' }}>{coupon.code}</Typography>
                      {coupon.description && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', maxWidth: 200 }} noWrap>{coupon.description}</Typography>
                      )}
                      <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }} flexWrap="wrap" useFlexGap>
                        {coupon.firstOrderOnly && <Chip label="First order" size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />}
                        {coupon.productIds.length > 0 && <Chip label={`${coupon.productIds.length} product${coupon.productIds.length === 1 ? '' : 's'}`} size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />}
                        {coupon.categoryIds.length > 0 && <Chip label={`${coupon.categoryIds.length} categor${coupon.categoryIds.length === 1 ? 'y' : 'ies'}`} size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />}
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {coupon.discountType === 'PERCENTAGE' ? `${coupon.discountValue}% off` : `${formatPrice(coupon.discountValue)} off`}
                      </Typography>
                      {coupon.maxDiscountAmount != null && (
                        <Typography variant="caption" color="text.secondary">Max {formatMoney(coupon.maxDiscountAmount)}</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {coupon.minOrderAmount != null ? `Min order ${formatMoney(coupon.minOrderAmount)}` : 'No minimum'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {coupon.perCustomerLimit} per customer{coupon.usageLimit != null ? ` · ${coupon.usageLimit} total` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>From {formatDate(coupon.startDate)}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>To {formatDate(coupon.endDate)}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{coupon.usageCount}</Typography>
                      {coupon.usageLimit != null && <Typography variant="caption" color="text.secondary">of {coupon.usageLimit}</Typography>}
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.5} alignItems="flex-start">
                        <Switch size="small" checked={coupon.active} disabled={busy} onChange={() => void toggleActive(coupon)} inputProps={{ 'aria-label': `Toggle ${coupon.code}` }} />
                        <Chip
                          size="small"
                          label={coupon.currentlyValid ? 'Live now' : coupon.active ? 'Scheduled / expired' : 'Inactive'}
                          color={coupon.currentlyValid ? 'success' : 'default'}
                          variant="outlined"
                          sx={{ height: 20, fontSize: '0.65rem' }}
                        />
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        <IconButton
                          size="small"
                          aria-label={`Edit ${coupon.code}`}
                          onClick={() => {
                            setEditing(coupon);
                            setDialogOpen(true);
                          }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" aria-label={`Delete ${coupon.code}`} onClick={() => setDeleteTarget(coupon)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            page={coupons.data?.page ?? 0}
            totalPages={coupons.data?.totalPages ?? 0}
            totalElements={coupons.data?.totalElements}
            onChange={(nextPage) => update((p) => { if (nextPage > 0) p.set('page', String(nextPage)); else p.delete('page'); }, false)}
          />
        </>
      )}

      <CouponDialog
        open={dialogOpen}
        editing={editing}
        onClose={() => setDialogOpen(false)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this coupon?"
        message={deleteTarget ? `Coupon ${deleteTarget.code} will stop working immediately. Customers who already used it keep their discounts.` : ''}
        confirmLabel="Delete coupon"
        tone="error"
        loading={busy}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
