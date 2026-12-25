import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Paper,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import ThumbUpIcon from '@mui/icons-material/ThumbUpAlt';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import { catalogApi } from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDate, initials, statusColor } from '@/lib/format';
import { reviewSchema, type ReviewValues } from '@/lib/validation';
import { resolveImageUrl } from '@/lib/images';
import RatingStars from '@/components/common/RatingStars';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import type { ReviewRequest, ReviewResponse } from '@/types/api';

const PAGE_SIZE = 5;

interface ReviewSectionProps {
  productId: number;
  productName: string;
}

export default function ReviewSection({ productId, productName }: ReviewSectionProps) {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [page, setPage] = useState(0);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ReviewResponse | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReviewResponse | null>(null);

  const reviews = useQuery({
    queryKey: ['reviews', productId, page, ratingFilter],
    queryFn: () =>
      catalogApi.reviews(productId, {
        page,
        size: PAGE_SIZE,
        rating: ratingFilter ?? undefined,
      }),
  });

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, title: '', comment: '' },
  });

  const refreshAfterChange = () => {
    void queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
    void queryClient.invalidateQueries({ queryKey: ['product'] });
  };

  const openCreate = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setEditing(null);
    setFormError(null);
    reset({ rating: 0, title: '', comment: '' });
    setDialogOpen(true);
  };

  const openEdit = (review: ReviewResponse) => {
    setEditing(review);
    setFormError(null);
    reset({ rating: review.rating, title: review.title ?? '', comment: review.comment });
    setDialogOpen(true);
  };

  const saveReview = async (values: ReviewValues) => {
    setFormError(null);
    const payload: ReviewRequest = {
      rating: values.rating,
      title: values.title?.trim() || undefined,
      comment: values.comment.trim(),
      imageUrls: editing?.imageUrls ?? [],
    };
    try {
      if (editing) {
        await catalogApi.updateReview(editing.id, payload);
        notify('Your review was updated', 'success');
      } else {
        await catalogApi.createReview(productId, payload);
        notify('Thanks! Your review has been submitted', 'success');
      }
      setDialogOpen(false);
      setEditing(null);
      refreshAfterChange();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  const deleteReview = async () => {
    if (!deleteTarget) return;
    try {
      await catalogApi.deleteReview(deleteTarget.id);
      notify('Review deleted', 'info');
      setDeleteTarget(null);
      refreshAfterChange();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  const helpful = useMutation({
    mutationFn: (reviewId: number) => catalogApi.toggleHelpful(reviewId),
    onSuccess: () => refreshAfterChange(),
    onError: (error) => notify(getErrorMessage(error), 'error'),
  });

  const handleHelpful = (review: ReviewResponse) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    helpful.mutate(review.id);
  };

  const summary = reviews.data?.summary;
  const total = summary?.totalReviews ?? 0;
  const distribution = summary?.ratingDistribution ?? {};
  const items = reviews.data?.reviews.content ?? [];

  return (
    <Box component="section" aria-labelledby="reviews-heading" data-testid="reviews-section">
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Box>
          <Typography id="reviews-heading" variant="h5" sx={{ fontWeight: 800 }}>
            Customer reviews
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Real feedback from verified shoppers of {productName}
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<RateReviewOutlinedIcon />} onClick={openCreate}>
          Write a review
        </Button>
      </Box>

      {reviews.isLoading ? (
        <LoadingState label="Loading reviews…" minHeight={180} />
      ) : reviews.isError ? (
        <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void reviews.refetch()}>Retry</Button>}>
          Could not load reviews right now.
        </Alert>
      ) : (
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '260px minmax(0, 1fr)' }, alignItems: 'start' }}>
          {/* Summary panel */}
          <Paper sx={{ p: 2.5, bgcolor: 'subtle' }}>
            <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1 }}>
              {Number(summary?.averageRating ?? 0).toFixed(1)}
              <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
                / 5
              </Typography>
            </Typography>
            <RatingStars value={summary?.averageRating ?? 0} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
              Based on {total} review{total === 1 ? '' : 's'}
            </Typography>
            <Stack spacing={0.75}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(distribution[String(star)] ?? 0);
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <Box key={star} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="caption" sx={{ width: 24 }}>
                      {star}★
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{ flex: 1, height: 7, borderRadius: 99, bgcolor: 'divider' }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ width: 28, textAlign: 'right' }}>
                      {count}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          </Paper>

          {/* Reviews list */}
          <Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
              <Chip
                label={`All (${total})`}
                size="small"
                color={ratingFilter === null ? 'primary' : 'default'}
                variant={ratingFilter === null ? 'filled' : 'outlined'}
                onClick={() => { setRatingFilter(null); setPage(0); }}
              />
              {[5, 4, 3, 2, 1].map((star) => (
                <Chip
                  key={star}
                  label={`${star} ★`}
                  size="small"
                  color={ratingFilter === star ? 'primary' : 'default'}
                  variant={ratingFilter === star ? 'filled' : 'outlined'}
                  onClick={() => { setRatingFilter(star); setPage(0); }}
                />
              ))}
            </Stack>

            {items.length === 0 ? (
              <EmptyState
                icon={<RateReviewOutlinedIcon />}
                title="No reviews yet"
                description={
                  ratingFilter
                    ? `No ${ratingFilter}-star reviews for this product yet.`
                    : 'Be the first to share your experience with this product.'
                }
                actionLabel="Write a review"
                onAction={openCreate}
              />
            ) : (
              <Stack spacing={2} divider={<Divider flexItem />}>
                {items.map((review) => (
                  <Box key={review.id} data-testid="review-item">
                    <Box sx={{ display: 'flex', gap: 1.5 }}>
                      <Avatar sx={{ width: 38, height: 38, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: '0.85rem', fontWeight: 700 }}>
                        {initials(review.userName)}
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {review.userName ?? 'VV Boutique customer'}
                          </Typography>
                          {review.verifiedPurchase && (
                            <Chip size="small" label="Verified purchase" color="success" variant="outlined" sx={{ height: 20 }} />
                          )}
                          {review.ownedByMe && review.status !== 'APPROVED' && (
                            <Chip size="small" label={review.status === 'PENDING' ? 'Pending approval' : 'Not published'} color={statusColor(review.status)} sx={{ height: 20 }} />
                          )}
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.25 }}>
                          <RatingStars value={review.rating} />
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(review.createdAt)}
                          </Typography>
                        </Box>
                        {review.title && (
                          <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 700 }}>
                            {review.title}
                          </Typography>
                        )}
                        <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-line' }}>
                          {review.comment}
                        </Typography>
                        {review.imageUrls.length > 0 && (
                          <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                            {review.imageUrls.map((url) => (
                              <Box
                                key={url}
                                component="img"
                                src={resolveImageUrl(url)}
                                alt="Review attachment"
                                sx={{ width: 64, height: 64, borderRadius: 2, objectFit: 'cover', border: '1px solid', borderColor: 'divider' }}
                              />
                            ))}
                          </Stack>
                        )}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.25, flexWrap: 'wrap' }}>
                          <Button
                            size="small"
                            color={review.helpfulByMe ? 'primary' : 'inherit'}
                            startIcon={review.helpfulByMe ? <ThumbUpIcon fontSize="small" /> : <ThumbUpOutlinedIcon fontSize="small" />}
                            onClick={() => handleHelpful(review)}
                            disabled={helpful.isPending}
                          >
                            Helpful ({review.helpfulCount})
                          </Button>
                          {review.ownedByMe && (
                            <>
                              <Button size="small" color="inherit" startIcon={<EditOutlinedIcon fontSize="small" />} onClick={() => openEdit(review)}>
                                Edit
                              </Button>
                              <IconButton size="small" aria-label="Delete review" onClick={() => setDeleteTarget(review)}>
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </>
                          )}
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                ))}
              </Stack>
            )}

            {reviews.data?.reviews && (
              <PaginationBar
                page={reviews.data.reviews.page}
                totalPages={reviews.data.reviews.totalPages}
                onChange={setPage}
              />
            )}
          </Box>
        </Box>
      )}

      {/* Write / edit review dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit(saveReview)} noValidate>
          <DialogTitle>{editing ? 'Edit your review' : 'Write a review'}</DialogTitle>
          <DialogContent>
            {formError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {formError}
              </Alert>
            )}
            <Box sx={{ pt: 1 }}>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                Your rating *
              </Typography>
              <Controller
                name="rating"
                control={control}
                render={({ field }) => (
                  <Rating
                    name="review-rating"
                    value={field.value || 0}
                    onChange={(_, value) => field.onChange(value ?? 0)}
                    size="large"
                    aria-label="Your rating"
                  />
                )}
              />
              {errors.rating && (
                <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5 }}>
                  {errors.rating.message}
                </Typography>
              )}

              <TextField
                label="Title (optional)"
                fullWidth
                margin="normal"
                {...register('title')}
                error={!!errors.title}
                helperText={errors.title?.message}
              />
              <TextField
                label="Your review *"
                fullWidth
                multiline
                minRows={4}
                margin="normal"
                placeholder="What did you like or dislike? How was the quality?"
                {...register('comment')}
                error={!!errors.comment}
                helperText={errors.comment?.message ?? 'Minimum 3 characters'}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              {editing ? 'Save changes' : 'Submit review'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete review?"
        message="This will permanently remove your review and its rating from this product."
        confirmLabel="Delete"
        tone="error"
        onConfirm={() => void deleteReview()}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
