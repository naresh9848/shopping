import { useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  FormControl,
  FormControlLabel,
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
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatPrice, statusColor } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { ProductStatus, ProductSummaryResponse } from '@/types/api';

const PAGE_SIZE = 12;

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<ProductSummaryResponse | null>(null);
  const [deleting, setDeleting] = useState(false);

  const q = searchParams.get('q') ?? '';
  const categoryId = searchParams.get('categoryId') ?? '';
  const brandId = searchParams.get('brandId') ?? '';
  const status = searchParams.get('status') ?? '';
  const lowStockOnly = searchParams.get('lowStockOnly') === 'true';
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);

  const update = (mutate: (p: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const categories = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });
  const brands = useQuery({ queryKey: ['admin', 'brands'], queryFn: adminApi.brands });

  const products = useQuery({
    queryKey: ['admin', 'products', { q, categoryId, brandId, status, lowStockOnly, page }],
    queryFn: () =>
      adminApi.products({
        q: q.trim() || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        brandId: brandId ? Number(brandId) : undefined,
        status: (status || undefined) as ProductStatus | undefined,
        lowStockOnly: lowStockOnly || undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const hasFilters = !!(q || categoryId || brandId || status || lowStockOnly);

  const removeProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteProduct(deleteTarget.id);
      notify(`${deleteTarget.name} deleted`, 'success');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    } catch (error) {
      notify(getErrorMessage(error, 'Could not delete this product'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AdminPageHeader
        title="Products"
        subtitle="Create, edit and organise everything in your catalogue."
        actions={
          <Button component={RouterLink} to="/admin/products/new" variant="contained" startIcon={<AddIcon />}>
            Add product
          </Button>
        }
      />

      <Paper sx={{ p: 2, mb: 2.5 }}>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1.1fr) auto' }, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Search name, SKU…"
            value={q}
            onChange={(e) => update((p) => { if (e.target.value) p.set('q', e.target.value); else p.delete('q'); })}
            slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search products' } }}
          />
          <FormControl size="small">
            <InputLabel id="prod-cat-label">Category</InputLabel>
            <Select labelId="prod-cat-label" label="Category" value={categoryId} onChange={(e) => update((p) => { if (e.target.value) p.set('categoryId', e.target.value); else p.delete('categoryId'); })}>
              <MenuItem value="">All categories</MenuItem>
              {(categories.data ?? []).map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel id="prod-brand-label">Brand</InputLabel>
            <Select labelId="prod-brand-label" label="Brand" value={brandId} onChange={(e) => update((p) => { if (e.target.value) p.set('brandId', e.target.value); else p.delete('brandId'); })}>
              <MenuItem value="">All brands</MenuItem>
              {(brands.data ?? []).map((b) => <MenuItem key={b.id} value={String(b.id)}>{b.name}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small">
            <InputLabel id="prod-status-label">Status</InputLabel>
            <Select labelId="prod-status-label" label="Status" value={status} onChange={(e) => update((p) => { if (e.target.value) p.set('status', e.target.value); else p.delete('status'); })}>
              <MenuItem value="">All statuses</MenuItem>
              {(['ACTIVE', 'DRAFT', 'ARCHIVED'] as ProductStatus[]).map((s) => <MenuItem key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</MenuItem>)}
            </Select>
          </FormControl>
          {hasFilters ? (
            <Button variant="outlined" size="small" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>Reset</Button>
          ) : <Box />}
        </Box>
        <FormControlLabel
          control={<Switch size="small" checked={lowStockOnly} onChange={(e) => update((p) => { if (e.target.checked) p.set('lowStockOnly', 'true'); else p.delete('lowStockOnly'); })} />}
          label={<Typography variant="body2">Low stock only</Typography>}
          sx={{ mt: 1, ml: 0 }}
        />
      </Paper>

      {products.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="rounded" height={64} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : products.isError ? (
        <ErrorState message="We couldn't load products." onRetry={() => void products.refetch()} />
      ) : (products.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            title={hasFilters ? 'No products match these filters' : 'No products yet'}
            description={hasFilters ? 'Try clearing filters or searching for something else.' : 'Add your first product to start selling.'}
            actionLabel={hasFilters ? 'Clear filters' : 'Add product'}
            onAction={hasFilters ? () => setSearchParams(new URLSearchParams(), { replace: true }) : undefined}
            actionTo={hasFilters ? undefined : '/admin/products/new'}
          />
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                  <TableCell>Product</TableCell>
                  <TableCell>Category / Brand</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">Stock</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.data?.content.map((product) => {
                  const low = product.availableStock > 0 && product.availableStock <= 5;
                  return (
                    <TableRow key={product.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                          <Box component="img" src={resolveImageUrl(product.primaryImageUrl)} alt="" sx={{ width: 42, height: 42, borderRadius: 1.5, objectFit: 'cover', bgcolor: 'mutedSurface', flexShrink: 0 }} />
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{product.name}</Typography>
                            <Typography variant="caption" color="text.secondary">SKU {product.sku}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{product.categoryName}</Typography>
                        <Typography variant="caption" color="text.secondary">{product.brandName ?? 'No brand'}</Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatPrice(product.sellingPrice)}</Typography>
                        {product.discountPercent > 0 && (
                          <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through' }}>{formatPrice(product.price)}</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontWeight: 700, color: product.availableStock <= 0 ? 'error.main' : low ? 'warning.main' : 'text.primary' }}>
                          {product.availableStock}
                        </Typography>
                        {low && <Typography variant="caption" color="warning.main">Low stock</Typography>}
                      </TableCell>
                      <TableCell>
                        <Stack spacing={0.5} alignItems="flex-start">
                          <Chip size="small" label={product.status} color={statusColor(product.status)} sx={{ height: 22, fontWeight: 600 }} />
                          {product.featured && <Chip size="small" label="Featured" color="secondary" variant="outlined" sx={{ height: 20 }} />}
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Button component={RouterLink} to={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer" size="small" color="inherit" aria-label={`View ${product.name} in store`} sx={{ minWidth: 0, px: 1 }}>
                            <OpenInNewIcon fontSize="small" />
                          </Button>
                          <Button component={RouterLink} to={`/admin/products/${product.id}/edit`} size="small" variant="outlined" startIcon={<EditOutlinedIcon fontSize="small" />}>
                            Edit
                          </Button>
                          <Button size="small" color="error" onClick={() => setDeleteTarget(product)} aria-label={`Delete ${product.name}`} sx={{ minWidth: 0, px: 1 }}>
                            <DeleteOutlineIcon fontSize="small" />
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            page={products.data?.page ?? 0}
            totalPages={products.data?.totalPages ?? 0}
            totalElements={products.data?.totalElements}
            onChange={(nextPage) => update((p) => { if (nextPage > 0) p.set('page', String(nextPage)); else p.delete('page'); }, false)}
          />
        </>
      )}

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this product?"
        message={deleteTarget ? `"${deleteTarget.name}" will be archived and removed from the storefront. Existing orders keep their records.` : ''}
        confirmLabel="Delete product"
        tone="error"
        loading={deleting}
        onConfirm={() => void removeProduct()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
