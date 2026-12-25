import { Box, CircularProgress, Typography } from '@mui/material';

export default function LoadingState({ label = 'Loading…', minHeight = 240 }: { label?: string; minHeight?: number }) {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1.5, minHeight }}
      role="status"
      aria-live="polite"
    >
      <CircularProgress size={34} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}
