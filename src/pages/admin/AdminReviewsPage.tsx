import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import VerifiedIcon from '@mui/icons-material/Verified';
import { adminApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime, humanize, statusColor } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import RatingStars from '@/components/common/RatingStars';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { ReviewResponse } from '@/types/api';

const PAGE_SIZE = 10;
const STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReviewResponse | null>(null);

  const reviews = useQuery({
    queryKey: ['admin', 'reviews', { q, status, page }],
    queryFn: () =>
      adminApi.reviews({
        q: q.trim() || undefined,
        status: status || undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    void queryClient.invalidateQueries({ queryKey: ['reviews'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const moderate = async (review: ReviewResponse, next: 'APPROVED' | 'REJECTED') => {
    setBusyId(review.id);
    try {
      await adminApi.moderateReview(review.id, next);
      notify(`Review ${next === 'APPROVED' ? 'approved' : 'rejected'}`, 'success');
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not update this review'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await adminApi.deleteReview(deleteTarget.id);
      notify('Review deleted', 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not delete this review'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const hasFilters = !!(q || status);

  return (
    <>
      <AdminPageHeader
        title="Reviews"
        subtitle="Moderate customer reviews — approve genuine feedback and remove spam."
      />

      <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Search product, customer, title or comment…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(0); }}
          sx={{ flexGrow: 1, minWidth: 240, maxWidth: 420 }}
          slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search reviews' } }}
        />
        <FormControl size="small" sx={{ minWidth: 170 }}>
          <InputLabel id="review-status-filter">Status</InputLabel>
          <Select labelId="review-status-filter" label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
            <MenuItem value="">All statuses</MenuItem>
            {STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
          </Select>
        </FormControl>
        {hasFilters && (
          <Button size="small" onClick={() => { setQ(''); setStatus(''); setPage(0); }}>Reset</Button>
        )}
      </Paper>

      {reviews.isLoading ? (
        <Stack spacing={2}>
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" height={148} sx={{ borderRadius: 3 }} />)}
        </Stack>
      ) : reviews.isError ? (
        <ErrorState message="We couldn't load reviews." onRetry={() => void reviews.refetch()} />
      ) : (reviews.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            title={hasFilters ? 'No reviews match these filters' : 'No reviews yet'}
            description={hasFilters ? 'Try a different search term or status.' : 'Customer reviews will appear here for moderation.'}
            actionLabel={hasFilters ? 'Clear filters' : undefined}
            onAction={hasFilters ? () => { setQ(''); setStatus(''); setPage(0); } : undefined}
          />
        </Paper>
      ) : (
        <>
          <Stack spacing={2}>
            {reviews.data?.content.map((review) => {
              const busy = busyId === review.id;
              return (
                <Paper key={review.id} data-testid="admin-review-card" sx={{ p: 2.25 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <RatingStars value={review.rating} showValue />
                        <Chip size="small" label={humanize(review.status)} color={statusColor(review.status)} sx={{ height: 22, fontWeight: 600 }} />
                        {review.verifiedPurchase && (
                          <Chip size="small" icon={<VerifiedIcon sx={{ fontSize: 14 }} />} label="Verified purchase" color="success" variant="outlined" sx={{ height: 22 }} />
                        )}
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                        {review.userName ?? 'Customer'} · {formatDateTime(review.createdAt)}
                        {review.productName && (
                          <>
                            {' · '}
                            <Box
                              component={RouterLink}
                              to={`/products/${review.productId}`}
                              sx={{ color: 'primary.main', textDecoration: 'none' }}
                            >
                              {review.productName}
                            </Box>
                          </>
                        )}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      {review.status !== 'APPROVED' && (
                        <Button size="small" variant="contained" color="success" startIcon={<CheckCircleOutlineIcon fontSize="small" />} disabled={busy} onClick={() => void moderate(review, 'APPROVED')}>
                          Approve
                        </Button>
                      )}
                      {review.status !== 'REJECTED' && (
                        <Button size="small" variant="outlined" color="warning" startIcon={<HighlightOffIcon fontSize="small" />} disabled={busy} onClick={() => void moderate(review, 'REJECTED')}>
                          Reject
                        </Button>
                      )}
                      <Button size="small" variant="outlined" color="error" startIcon={<DeleteOutlineIcon fontSize="small" />} disabled={busy} onClick={() => setDeleteTarget(review)}>
                        Delete
                      </Button>
                    </Stack>
                  </Box>
                  {review.title && (
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, mt: 0.5 }}>{review.title}</Typography>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: 'pre-line' }}>
                    {review.comment}
                  </Typography>
                  {review.imageUrls.length > 0 && (
                    <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.25, flexWrap: 'wrap' }}>
                      {review.imageUrls.map((url) => (
                        <Box
                          key={url}
                          component="a"
                          href={resolveImageUrl(url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{ width: 58, height: 58, borderRadius: 1.5, overflow: 'hidden', bgcolor: 'mutedSurface', display: 'block' }}
                        >
                          <Box component="img" src={resolveImageUrl(url)} alt="Review attachment" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </Box>
                      ))}
                    </Stack>
                  )}
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    Helpful votes: {review.helpfulCount}
                  </Typography>
                </Paper>
              );
            })}
          </Stack>
          <PaginationBar
            page={reviews.data?.page ?? 0}
            totalPages={reviews.data?.totalPages ?? 0}
            totalElements={reviews.data?.totalElements}
            onChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this review?"
        message="The review, its images and helpful votes will be permanently removed. This cannot be undone."
        confirmLabel="Delete review"
        tone="error"
        loading={deleteTarget != null && busyId === deleteTarget.id}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
