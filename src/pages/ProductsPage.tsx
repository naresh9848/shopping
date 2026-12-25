import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Skeleton,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import CloseIcon from '@mui/icons-material/Close';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import { catalogApi } from '@/api/endpoints';
import { useCategories } from '@/hooks/useStore';
import ProductGrid from '@/components/product/ProductGrid';
import PageContainer from '@/components/layout/PageContainer';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import type { ProductQuery } from '@/types/api';

const PAGE_SIZE = 15;

const SORT_OPTIONS = [
  { value: '', label: 'Newest first' },
  { value: 'popularity', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Customer rating' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
];

interface FiltersPanelProps {
  categorySlug?: string;
  brandIds: number[];
  minRating: number;
  inStockOnly: boolean;
  discountedOnly: boolean;
  minPrice: string;
  maxPrice: string;
  onToggleBrand: (id: number) => void;
  onRatingChange: (rating: number) => void;
  onStockChange: (value: boolean) => void;
  onDiscountedChange: (value: boolean) => void;
  onApplyPrice: (min: string, max: string) => void;
  onClear: () => void;
}

function FiltersPanel(props: FiltersPanelProps) {
  const { data: categories = [] } = useCategories();
  const facets = useQuery({
    queryKey: ['facets', props.categorySlug ?? 'all'],
    queryFn: () => catalogApi.facets(props.categorySlug),
    staleTime: 120_000,
  });
  const [priceMin, setPriceMin] = useState(props.minPrice);
  const [priceMax, setPriceMax] = useState(props.maxPrice);

  useEffect(() => setPriceMin(props.minPrice), [props.minPrice]);
  useEffect(() => setPriceMax(props.maxPrice), [props.maxPrice]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
          Filters
        </Typography>
        <Button size="small" onClick={props.onClear}>
          Clear all
        </Button>
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Categories
        </Typography>
        <Stack spacing={0.25}>
          <Button
            component={RouterLink}
            to="/products"
            size="small"
            variant={!props.categorySlug ? 'contained' : 'text'}
            sx={{ justifyContent: 'space-between', px: 1.25 }}
          >
            <span>All products</span>
          </Button>
          {categories.map((category) => (
            <Button
              key={category.id}
              component={RouterLink}
              to={`/category/${category.slug}`}
              size="small"
              variant={props.categorySlug === category.slug ? 'contained' : 'text'}
              sx={{ justifyContent: 'space-between', px: 1.25, color: props.categorySlug === category.slug ? undefined : 'text.primary' }}
            >
              <span>{category.name}</span>
              <Box component="span" sx={{ typography: 'caption', opacity: 0.7 }}>
                {category.productCount}
              </Box>
            </Button>
          ))}
        </Stack>
      </Box>

      <Divider />

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Price range
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <TextField
            size="small"
            label="Min"
            type="number"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
            slotProps={{ htmlInput: { min: 0, 'aria-label': 'Minimum price' }, input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> } }}
          />
          <Typography color="text.secondary">–</Typography>
          <TextField
            size="small"
            label="Max"
            type="number"
            value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)}
            slotProps={{ htmlInput: { min: 0, 'aria-label': 'Maximum price' }, input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> } }}
          />
        </Box>
        <Button size="small" variant="outlined" sx={{ mt: 1.25 }} onClick={() => props.onApplyPrice(priceMin, priceMax)} fullWidth>
          Apply price
        </Button>
      </Box>

      <Divider />

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Brands
        </Typography>
        {facets.isLoading ? (
          <Stack spacing={1}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={28} />
            ))}
          </Stack>
        ) : (facets.data?.brands.length ?? 0) === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No brands available for this selection.
          </Typography>
        ) : (
          <Stack sx={{ maxHeight: 220, overflowY: 'auto' }}>
            {(facets.data?.brands ?? []).map((brand) => (
              <FormControlLabel
                key={brand.id}
                control={<Checkbox size="small" checked={props.brandIds.includes(brand.id)} onChange={() => props.onToggleBrand(brand.id)} />}
                label={
                  <Typography variant="body2">
                    {brand.name} <Box component="span" sx={{ color: 'text.secondary' }}>({brand.productCount})</Box>
                  </Typography>
                }
                sx={{ m: 0, py: 0.1 }}
              />
            ))}
          </Stack>
        )}
      </Box>

      <Divider />

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
          Customer rating
        </Typography>
        <RadioGroup
          value={props.minRating ? String(props.minRating) : ''}
          onChange={(e) => props.onRatingChange(e.target.value ? Number(e.target.value) : 0)}
        >
          {[
            { value: '', label: 'Any rating' },
            { value: '4', label: '4★ & above' },
            { value: '3', label: '3★ & above' },
          ].map((option) => (
            <FormControlLabel
              key={option.value || 'any'}
              value={option.value}
              control={<Radio size="small" />}
              label={<Typography variant="body2">{option.label}</Typography>}
              sx={{ m: 0, py: 0.1 }}
            />
          ))}
        </RadioGroup>
      </Box>

      <Divider />

      <Box>
        <FormControlLabel
          control={<Switch size="small" checked={props.inStockOnly} onChange={(e) => props.onStockChange(e.target.checked)} />}
          label={<Typography variant="body2">In stock only</Typography>}
          sx={{ display: 'flex', m: 0 }}
        />
        <FormControlLabel
          control={<Switch size="small" checked={props.discountedOnly} onChange={(e) => props.onDiscountedChange(e.target.checked)} />}
          label={<Typography variant="body2">Discounted only</Typography>}
          sx={{ display: 'flex', m: 0 }}
        />
      </Box>
    </Box>
  );
}

export default function ProductsPage() {
  const { slug: categorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { data: categories = [] } = useCategories();

  const q = searchParams.get('q')?.trim() ?? '';
  const sort = searchParams.get('sort') ?? '';
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);
  const brandIds = useMemo(
    () => searchParams.getAll('brand').map((v) => Number(v)).filter((n) => Number.isFinite(n) && n > 0),
    [searchParams],
  );
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const minRating = Number(searchParams.get('minRating') ?? '0') || 0;
  const inStockOnly = searchParams.get('inStockOnly') === 'true';
  const discountedOnly = searchParams.get('discountedOnly') === 'true';

  const query: ProductQuery = useMemo(
    () => ({
      q: q || undefined,
      category: categorySlug || undefined,
      brandIds: brandIds.length > 0 ? brandIds : undefined,
      minPrice: minPrice !== '' && !Number.isNaN(Number(minPrice)) ? Number(minPrice) : undefined,
      maxPrice: maxPrice !== '' && !Number.isNaN(Number(maxPrice)) ? Number(maxPrice) : undefined,
      minRating: minRating > 0 ? minRating : undefined,
      inStockOnly: inStockOnly || undefined,
      discountedOnly: discountedOnly || undefined,
      sort: sort || undefined,
      page,
      size: PAGE_SIZE,
    }),
    [q, categorySlug, brandIds, minPrice, maxPrice, minRating, inStockOnly, discountedOnly, sort, page],
  );

  const products = useQuery({
    queryKey: ['products', query],
    queryFn: () => catalogApi.products(query),
    placeholderData: keepPreviousData,
  });

  const category = categories.find((c) => c.slug === categorySlug);

  const updateParams = (mutate: (params: URLSearchParams) => void, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    mutate(next);
    if (resetPage) next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const handleToggleBrand = (id: number) =>
    updateParams((params) => {
      const current = params.getAll('brand');
      params.delete('brand');
      const next = current.includes(String(id))
        ? current.filter((v) => v !== String(id))
        : [...current, String(id)];
      next.forEach((value) => params.append('brand', value));
    });

  const handleRatingChange = (rating: number) =>
    updateParams((params) => {
      if (rating > 0) params.set('minRating', String(rating));
      else params.delete('minRating');
    });

  const handleStockChange = (value: boolean) =>
    updateParams((params) => {
      if (value) params.set('inStockOnly', 'true');
      else params.delete('inStockOnly');
    });

  const handleDiscountedChange = (value: boolean) =>
    updateParams((params) => {
      if (value) params.set('discountedOnly', 'true');
      else params.delete('discountedOnly');
    });

  const handleApplyPrice = (min: string, max: string) =>
    updateParams((params) => {
      if (min.trim() !== '') params.set('minPrice', min.trim());
      else params.delete('minPrice');
      if (max.trim() !== '') params.set('maxPrice', max.trim());
      else params.delete('maxPrice');
    });

  const handleClear = () => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    setSearchParams(next, { replace: true });
  };

  const activeFilterCount =
    brandIds.length +
    (minPrice !== '' ? 1 : 0) +
    (maxPrice !== '' ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (discountedOnly ? 1 : 0);

  const filterProps: FiltersPanelProps = {
    categorySlug: categorySlug || undefined,
    brandIds,
    minRating,
    inStockOnly,
    discountedOnly,
    minPrice,
    maxPrice,
    onToggleBrand: handleToggleBrand,
    onRatingChange: handleRatingChange,
    onStockChange: handleStockChange,
    onDiscountedChange: handleDiscountedChange,
    onApplyPrice: handleApplyPrice,
    onClear: handleClear,
  };

  const heading = q
    ? `Search results for “${q}”`
    : category
      ? category.name
      : 'All products';
  const description = q
    ? undefined
    : category?.description ?? 'Browse the full VV Boutique collection across every category.';

  return (
    <PageContainer sx={{ py: { xs: 3, md: 4 } }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          {heading}
        </Typography>
        {description && (
          <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: 720 }}>
            {description}
          </Typography>
        )}
      </Box>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '260px minmax(0, 1fr)' }, alignItems: 'start' }}>
        <Paper sx={{ p: 2.5, display: { xs: 'none', md: 'block' }, position: 'sticky', top: 140 }}>
          <FiltersPanel {...filterProps} />
        </Paper>

        <Box sx={{ minWidth: 0 }}>
          <Paper sx={{ p: 1.5, px: 2, mb: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<FilterListIcon />}
              onClick={() => setMobileFiltersOpen(true)}
              sx={{ display: { md: 'none' } }}
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>
              {products.data
                ? `${products.data.totalElements} product${products.data.totalElements === 1 ? '' : 's'} found`
                : products.isLoading
                  ? 'Loading products…'
                  : ''}
            </Typography>
            <FormControl size="small" sx={{ minWidth: 210 }}>
              <Select
                value={sort}
                displayEmpty
                inputProps={{ 'aria-label': 'Sort products' }}
                onChange={(e) => updateParams((params) => {
                  if (e.target.value) params.set('sort', e.target.value);
                  else params.delete('sort');
                })}
              >
                {SORT_OPTIONS.map((option) => (
                  <MenuItem key={option.value || 'default'} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Paper>

          {activeFilterCount > 0 && (
            <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
              {brandIds.map((id) => {
                const name = products.data?.content.find((p) => p.brandId === id)?.brandName ?? `Brand #${id}`;
                return (
                  <Chip
                    key={`brand-${id}`}
                    label={name}
                    onDelete={() => handleToggleBrand(id)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                );
              })}
              {(minPrice !== '' || maxPrice !== '') && (
                <Chip
                  label={`Price: ₹${minPrice || '0'} – ₹${maxPrice || '∞'}`}
                  onDelete={() => handleApplyPrice('', '')}
                  size="small"
                  color="primary"
                  variant="outlined"
                />
              )}
              {minRating > 0 && (
                <Chip label={`${minRating}★ & above`} onDelete={() => handleRatingChange(0)} size="small" color="primary" variant="outlined" />
              )}
              {inStockOnly && (
                <Chip label="In stock only" onDelete={() => handleStockChange(false)} size="small" color="primary" variant="outlined" />
              )}
              {discountedOnly && (
                <Chip label="Discounted only" onDelete={() => handleDiscountedChange(false)} size="small" color="primary" variant="outlined" />
              )}
              <Chip label="Clear all" onDelete={handleClear} size="small" onClick={handleClear} />
            </Stack>
          )}

          {products.isError ? (
            <ErrorState message="We couldn't load products. Please try again." onRetry={() => void products.refetch()} />
          ) : products.isLoading ? (
            <ProductGrid loading skeletonCount={PAGE_SIZE} />
          ) : products.data && products.data.content.length === 0 ? (
            <Paper sx={{ py: 4 }}>
              <EmptyState
                icon={<SearchOffIcon />}
                title="No products found"
                description={
                  q
                    ? `We couldn't find anything matching “${q}”. Try a different search or clear some filters.`
                    : 'Try changing your filters or explore other categories.'
                }
                actionLabel="Clear filters"
                onAction={handleClear}
              />
            </Paper>
          ) : (
            <>
              <Box sx={{ opacity: products.isFetching ? 0.65 : 1, transition: 'opacity 150ms ease' }}>
                <ProductGrid products={products.data?.content} />
              </Box>
              <PaginationBar
                page={products.data?.page ?? 0}
                totalPages={products.data?.totalPages ?? 0}
                totalElements={products.data?.totalElements}
                onChange={(nextPage) => updateParams((params) => {
                  if (nextPage > 0) params.set('page', String(nextPage));
                  else params.delete('page');
                }, false)}
              />
            </>
          )}
        </Box>
      </Box>

      <Drawer
        anchor="left"
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        sx={{ display: { md: 'none' } }}
      >
        <Box sx={{ width: 310, p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Filters
            </Typography>
            <Button onClick={() => setMobileFiltersOpen(false)} startIcon={<CloseIcon />} size="small">
              Close
            </Button>
          </Box>
          <FiltersPanel {...filterProps} />
        </Box>
      </Drawer>

      {!category && !q && !products.isLoading && (
        <Alert severity="info" sx={{ mt: 3 }} icon={false}>
          Tip: use filters to narrow by brand, price and rating — or search by product name above.
        </Alert>
      )}
    </PageContainer>
  );
}
