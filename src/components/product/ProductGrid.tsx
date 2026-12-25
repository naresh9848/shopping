import { Box } from '@mui/material';
import ProductCard, { ProductCardSkeleton } from '@/components/product/ProductCard';
import type { ProductSummaryResponse } from '@/types/api';

interface ProductGridProps {
  products?: ProductSummaryResponse[];
  loading?: boolean;
  skeletonCount?: number;
  columns?: 3 | 4;
}

const GRID_SX = {
  display: 'grid',
  gap: 2.5,
  gridTemplateColumns: {
    xs: 'repeat(2, minmax(0, 1fr))',
    sm: 'repeat(3, minmax(0, 1fr))',
    md: 'repeat(3, minmax(0, 1fr))',
    lg: 'repeat(4, minmax(0, 1fr))',
    xl: 'repeat(5, minmax(0, 1fr))',
  },
} as const;

export default function ProductGrid({ products, loading = false, skeletonCount = 8, columns = 4 }: ProductGridProps) {
  const sx =
    columns === 3
      ? { ...GRID_SX, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))' } }
      : GRID_SX;
  if (loading) {
    return (
      <Box sx={sx} aria-busy="true" aria-label="Loading products">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </Box>
    );
  }
  return (
    <Box sx={sx}>
      {(products ?? []).map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </Box>
  );
}
