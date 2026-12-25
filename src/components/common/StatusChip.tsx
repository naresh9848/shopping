import { Chip } from '@mui/material';
import { humanize, statusColor } from '@/lib/format';

interface StatusChipProps {
  status: string | null | undefined;
  label?: string;
  size?: 'small' | 'medium';
  variant?: 'filled' | 'outlined';
}

export default function StatusChip({ status, label, size = 'small', variant = 'filled' }: StatusChipProps) {
  return (
    <Chip
      size={size}
      label={label ?? humanize(status)}
      color={statusColor(status)}
      variant={variant}
      sx={{ fontWeight: 700 }}
    />
  );
}
