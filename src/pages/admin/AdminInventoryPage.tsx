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
  FormControlLabel,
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
import SearchIcon from '@mui/icons-material/Search';
import TuneIcon from '@mui/icons-material/Tune';
import HistoryIcon from '@mui/icons-material/History';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime, humanize, statusColor } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import type { InventoryRowResponse } from '@/types/api';

const PAGE_SIZE = 15;

function AdjustStockDialog({
  row,
  onClose,
  onDone,
}: {
  row: InventoryRowResponse | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const { notify } = useToast();
  const [delta, setDelta] = useState('');
  const [threshold, setThreshold] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset local state whenever a new row is opened.
  const [syncId, setSyncId] = useState<number | null>(null);
  if (row && syncId !== row.productId) {
    setSyncId(row.productId);
    setDelta('');
    setThreshold(String(row.lowStockThreshold));
    setReason('');
    setError(null);
  }

  if (!row) return null;

  const submit = async () => {
    const deltaNum = Number(delta);
    if (delta.trim() === '' || !Number.isInteger(deltaNum) || deltaNum === 0) {
      setError('Enter a non-zero whole number (positive to add stock, negative to remove).');
      return;
    }
    if (reason.trim().length < 2) {
      setError('Please provide a reason for the adjustment.');
      return;
    }
    const thresholdNum = threshold.trim() === '' ? undefined : Number(threshold);
    if (thresholdNum != null && (!Number.isInteger(thresholdNum) || thresholdNum < 0)) {
      setError('Low stock threshold must be a whole number (0 or more).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await adminApi.adjustStock(row.productId, {
        quantityDelta: deltaNum,
        lowStockThreshold: thresholdNum,
        reason: reason.trim(),
      });
      notify(`Stock adjusted for ${row.productName}`, 'success');
      onDone();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const newStock = row.availableStock + (Number.isFinite(Number(delta)) ? Number(delta) : 0);

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Adjust stock</DialogTitle>
      <DialogContent>
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{row.productName}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {row.sku} · Currently {row.availableStock} available ({row.reservedStock} reserved, {row.soldStock} sold)
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2}>
          <TextField
            label="Quantity change"
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            helperText={delta && Number.isFinite(Number(delta)) ? `New available stock: ${newStock}` : 'Use a positive number to add stock, negative to reduce'}
            slotProps={{ htmlInput: { step: 1 } }}
          />
          <TextField label="Low stock threshold" type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} slotProps={{ htmlInput: { min: 0, step: 1 } }} />
          <TextField label="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. New shipment received, Damaged stock write-off" slotProps={{ htmlInput: { maxLength: 255 } }} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
        <Button onClick={() => void submit()} variant="contained" disabled={saving}>
          {saving ? 'Saving…' : 'Apply adjustment'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function TransactionsDialog({ row, onClose }: { row: InventoryRowResponse | null; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const [syncId, setSyncId] = useState<number | null>(null);
  if (row && syncId !== row.productId) {
    setSyncId(row.productId);
    setPage(0);
  }

  const transactions = useQuery({
    queryKey: ['admin', 'inventory-transactions', row?.productId, page],
    queryFn: () => adminApi.inventoryTransactions(row!.productId, { page, size: 8 }),
    enabled: row != null,
  });

  return (
    <Dialog open={row != null} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Stock history — {row?.productName}</DialogTitle>
      <DialogContent>
        {transactions.isLoading ? (
          <Stack spacing={1}>
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" height={44} />)}
          </Stack>
        ) : transactions.isError ? (
          <ErrorState message="Could not load stock history." onRetry={() => void transactions.refetch()} />
        ) : (transactions.data?.content.length ?? 0) === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
            No stock movements recorded yet.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, typography: 'caption', color: 'text.secondary' } }}>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Available</TableCell>
                  <TableCell align="right">Reserved / Sold</TableCell>
                  <TableCell>Reason / Reference</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {transactions.data?.content.map((txn) => (
                  <TableRow key={txn.id}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(txn.createdAt)}</TableCell>
                    <TableCell><Chip size="small" label={humanize(txn.type)} color={statusColor(txn.type)} variant="outlined" sx={{ height: 22 }} /></TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: txn.quantity < 0 ? 'error.main' : 'success.main' }}>
                      {txn.quantity > 0 ? `+${txn.quantity}` : txn.quantity}
                    </TableCell>
                    <TableCell align="right">{txn.availableAfter}</TableCell>
                    <TableCell align="right">{txn.reservedAfter} / {txn.soldAfter}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{txn.reason ?? '—'}</Typography>
                      {(txn.reference || txn.orderId) && (
                        <Typography variant="caption" color="text.secondary">
                          {txn.reference ?? `Order #${txn.orderId}`}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {transactions.data && transactions.data.totalPages > 1 && (
          <PaginationBar page={transactions.data.page} totalPages={transactions.data.totalPages} onChange={setPage} />
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function AdminInventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const q = searchParams.get('q') ?? '';
  const lowStockOnly = searchParams.get('lowStockOnly') === 'true';
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

  const [adjustRow, setAdjustRow] = useState<InventoryRowResponse | null>(null);
  const [historyRow, setHistoryRow] = useState<InventoryRowResponse | null>(null);

  const update = (mutate: (p: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const inventory = useQuery({
    queryKey: ['admin', 'inventory', { q, lowStockOnly, page }],
    queryFn: () => adminApi.inventory({ q: q.trim() || undefined, lowStockOnly: lowStockOnly || undefined, page, size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'inventory-transactions'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  return (
    <>
      <AdminPageHeader title="Inventory" subtitle="Track stock levels and make manual adjustments with a full audit trail." />

      <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Search product or SKU…"
          value={q}
          onChange={(e) => update((p) => { if (e.target.value) p.set('q', e.target.value); else p.delete('q'); })}
          sx={{ flexGrow: 1, minWidth: 220, maxWidth: 420 }}
          slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search inventory' } }}
        />
        <FormControlLabel
          control={<Switch size="small" checked={lowStockOnly} onChange={(e) => update((p) => { if (e.target.checked) p.set('lowStockOnly', 'true'); else p.delete('lowStockOnly'); })} />}
          label={<Typography variant="body2">Low stock only</Typography>}
          sx={{ m: 0 }}
        />
        {(q || lowStockOnly) && (
          <Button size="small" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>Reset</Button>
        )}
      </Paper>

      {inventory.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="rounded" height={56} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : inventory.isError ? (
        <ErrorState message="We couldn't load inventory." onRetry={() => void inventory.refetch()} />
      ) : (inventory.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            title="No inventory records found"
            description={q || lowStockOnly ? 'Try clearing the search or low-stock filter.' : 'Inventory is created automatically when you add products.'}
            actionLabel={q || lowStockOnly ? 'Clear filters' : undefined}
            onAction={q || lowStockOnly ? () => setSearchParams(new URLSearchParams(), { replace: true }) : undefined}
          />
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" sx={{ minWidth: 860 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                  <TableCell sx={{ minWidth: 190 }}>Product</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Available</TableCell>
                  <TableCell align="right">Reserved</TableCell>
                  <TableCell align="right">Sold</TableCell>
                  <TableCell align="right">Threshold</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {inventory.data?.content.map((row) => (
                  <TableRow key={row.productId} hover>
                    <TableCell sx={{ minWidth: 190 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{row.productName}</Typography>
                      <Typography variant="caption" color="text.secondary">SKU {row.sku}</Typography>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.75} sx={{ whiteSpace: 'nowrap' }}>
                        {row.outOfStock ? (
                          <Chip size="small" label="Out of stock" color="error" sx={{ height: 22, fontWeight: 600 }} />
                        ) : row.lowStock ? (
                          <Chip size="small" label="Low stock" color="warning" sx={{ height: 22, fontWeight: 600 }} />
                        ) : (
                          <Chip size="small" label="In stock" color="success" variant="outlined" sx={{ height: 22 }} />
                        )}
                        <Chip size="small" label={humanize(row.status)} color={statusColor(row.status)} variant="outlined" sx={{ height: 22 }} />
                      </Stack>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: row.availableStock <= 0 ? 'error.main' : row.lowStock ? 'warning.main' : 'text.primary' }}>
                      {row.availableStock}
                    </TableCell>
                    <TableCell align="right">{row.reservedStock}</TableCell>
                    <TableCell align="right">{row.soldStock}</TableCell>
                    <TableCell align="right">{row.lowStockThreshold}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button size="small" variant="outlined" startIcon={<TuneIcon fontSize="small" />} onClick={() => setAdjustRow(row)}>
                          Adjust
                        </Button>
                        <Button size="small" color="inherit" startIcon={<HistoryIcon fontSize="small" />} onClick={() => setHistoryRow(row)}>
                          History
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            page={inventory.data?.page ?? 0}
            totalPages={inventory.data?.totalPages ?? 0}
            totalElements={inventory.data?.totalElements}
            onChange={(nextPage) => update((p) => { if (nextPage > 0) p.set('page', String(nextPage)); else p.delete('page'); }, false)}
          />
        </>
      )}

      <AdjustStockDialog row={adjustRow} onClose={() => setAdjustRow(null)} onDone={refresh} />
      <TransactionsDialog row={historyRow} onClose={() => setHistoryRow(null)} />
    </>
  );
}
