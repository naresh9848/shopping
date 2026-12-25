import { Box, IconButton, Typography } from '@mui/material';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';

interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  ariaLabel?: string;
}

export default function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 10,
  disabled = false,
  ariaLabel = 'Quantity',
}: QuantitySelectorProps) {
  const safeMax = Math.max(min, max);
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        overflow: 'hidden',
      }}
      role="group"
      aria-label={ariaLabel}
    >
      <IconButton
        size="small"
        aria-label="Decrease quantity"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        sx={{ borderRadius: 0 }}
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <Typography
        component="span"
        data-testid="quantity-value"
        sx={{ minWidth: 34, textAlign: 'center', fontWeight: 700, fontSize: '0.9rem' }}
      >
        {value}
      </Typography>
      <IconButton
        size="small"
        aria-label="Increase quantity"
        disabled={disabled || value >= safeMax}
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        sx={{ borderRadius: 0 }}
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}
