import { Box, Rating, Typography } from '@mui/material';

interface RatingStarsProps {
  value: number;
  count?: number;
  size?: 'small' | 'medium';
  showValue?: boolean;
}

export default function RatingStars({ value, count, size = 'small', showValue = false }: RatingStarsProps) {
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      <Rating
        name="product-rating"
        value={Number(value) || 0}
        precision={0.1}
        readOnly
        size={size}
        aria-label={`Rated ${Number(value || 0).toFixed(1)} out of 5`}
      />
      {showValue && (
        <Typography variant="caption" sx={{ fontWeight: 700 }}>
          {Number(value || 0).toFixed(1)}
        </Typography>
      )}
      {count != null && (
        <Typography variant="caption" color="text.secondary">
          ({count})
        </Typography>
      )}
    </Box>
  );
}
