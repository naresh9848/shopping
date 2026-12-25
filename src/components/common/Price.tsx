import { Box, Typography } from '@mui/material';
import { formatPrice } from '@/lib/format';

interface PriceProps {
  price: number;
  sellingPrice: number;
  discountPercent?: number;
  size?: 'sm' | 'md' | 'lg';
  showDiscount?: boolean;
}

const SIZES = {
  sm: { selling: '0.95rem', mrp: '0.78rem', badge: '0.68rem' },
  md: { selling: '1.1rem', mrp: '0.85rem', badge: '0.72rem' },
  lg: { selling: '1.6rem', mrp: '1rem', badge: '0.8rem' },
} as const;

export default function Price({ price, sellingPrice, discountPercent, size = 'md', showDiscount = true }: PriceProps) {
  const s = SIZES[size];
  const hasDiscount = price > sellingPrice;
  const pct = discountPercent ?? (hasDiscount ? Math.round(((price - sellingPrice) / price) * 100) : 0);
  return (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
      <Typography component="span" sx={{ fontWeight: 800, fontSize: s.selling, color: 'text.primary' }}>
        {formatPrice(sellingPrice)}
      </Typography>
      {hasDiscount && (
        <Typography
          component="span"
          sx={{ fontSize: s.mrp, color: 'text.secondary', textDecoration: 'line-through' }}
        >
          {formatPrice(price)}
        </Typography>
      )}
      {hasDiscount && showDiscount && pct > 0 && (
        <Typography component="span" sx={{ fontSize: s.badge, fontWeight: 700, color: 'success.main' }}>
          {pct}% off
        </Typography>
      )}
    </Box>
  );
}
