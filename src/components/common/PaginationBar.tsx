import { Box, Pagination } from '@mui/material';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  totalElements?: number;
}

/** `page` is zero-based (matches the API PageResponse envelope). */
export default function PaginationBar({ page, totalPages, onChange, totalElements }: PaginationBarProps) {
  if (totalPages <= 1) return null;
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, mt: 4 }}>
      <Pagination
        color="primary"
        page={page + 1}
        count={totalPages}
        onChange={(_, value) => onChange(value - 1)}
        showFirstButton
        showLastButton
      />
      {totalElements != null && (
        <Box component="span" sx={{ typography: 'caption', color: 'text.secondary' }}>
          {totalElements} result{totalElements === 1 ? '' : 's'}
        </Box>
      )}
    </Box>
  );
}
