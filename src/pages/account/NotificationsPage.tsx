import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { notificationApi } from '@/api/endpoints';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { NOTIFICATION_ICONS } from '@/lib/notifications';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import AccountPageHeading from '@/components/account/AccountPageHeading';

const PAGE_SIZE = 10;

export default function NotificationsPage() {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const notifications = useQuery({
    queryKey: ['notifications', userId, page, filter],
    queryFn: () =>
      notificationApi.list({ page, size: PAGE_SIZE, unreadOnly: filter === 'unread' ? true : undefined }),
    enabled: userId != null,
    placeholderData: keepPreviousData,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['notifications', userId] });
    void queryClient.invalidateQueries({ queryKey: ['notifications-unread', userId] });
  };

  const markRead = async (id: number) => {
    try {
      await notificationApi.markRead(id);
      refresh();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  const markAllRead = async () => {
    setBusy(true);
    try {
      await notificationApi.markAllRead();
      notify('All notifications marked as read', 'success');
      refresh();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (deleteTarget == null) return;
    setBusy(true);
    try {
      await notificationApi.remove(deleteTarget);
      notify('Notification deleted', 'info');
      setDeleteTarget(null);
      refresh();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const items = notifications.data?.content ?? [];
  const hasUnread = items.some((item) => !item.readAt);

  return (
    <Box>
      <AccountPageHeading
        icon={<NotificationsNoneOutlinedIcon />}
        title="Notifications"
        subtitle="Order updates, offers and account alerts — all in one place."
        action={
          <Button variant="outlined" size="small" startIcon={<DoneAllIcon />} onClick={() => void markAllRead()} disabled={busy} sx={{ whiteSpace: 'nowrap' }}>
            Mark all as read
          </Button>
        }
      />

      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <Chip
          label="All"
          clickable
          color={filter === 'all' ? 'primary' : 'default'}
          variant={filter === 'all' ? 'filled' : 'outlined'}
          onClick={() => { setFilter('all'); setPage(0); }}
        />
        <Chip
          label="Unread"
          clickable
          color={filter === 'unread' ? 'primary' : 'default'}
          variant={filter === 'unread' ? 'filled' : 'outlined'}
          onClick={() => { setFilter('unread'); setPage(0); }}
        />
      </Stack>

      {notifications.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={88} sx={{ borderRadius: 2.5 }} />
          ))}
        </Stack>
      ) : notifications.isError ? (
        <ErrorState message="We couldn't load your notifications." onRetry={() => void notifications.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<NotificationsNoneOutlinedIcon />}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'You are all caught up! Switch to All to see earlier notifications.'
              : 'Order confirmations, shipping updates and exclusive offers will show up here.'
          }
          actionLabel={filter === 'unread' ? 'View all' : 'Start shopping'}
          onAction={filter === 'unread' ? () => { setFilter('all'); setPage(0); } : undefined}
          actionTo={filter === 'unread' ? undefined : '/products'}
        />
      ) : (
        <>
          <Paper sx={{ overflow: 'hidden' }}>
            {items.map((item, index) => {
              const unread = !item.readAt;
              const icon = NOTIFICATION_ICONS[item.type] ?? <NotificationsNoneOutlinedIcon fontSize="small" />;
              return (
                <Box key={item.id} data-testid="notification-item">
                  <Box
                    sx={{
                      p: { xs: 1.5, sm: 2 },
                      display: 'flex',
                      gap: { xs: 1.25, sm: 1.75 },
                      alignItems: 'flex-start',
                      bgcolor: unread ? 'selectedSurface' : 'transparent',
                    }}
                  >
                    <Box
                      sx={{
                        width: { xs: 34, sm: 40 },
                        height: { xs: 34, sm: 40 },
                        borderRadius: 2,
                        bgcolor: unread ? 'softPrimary' : 'mutedSurface',
                        color: unread ? 'primary.main' : 'text.secondary',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {icon}
                    </Box>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: unread ? 800 : 600 }}>
                          {item.title}
                        </Typography>
                        {unread && <Chip label="New" size="small" color="primary" sx={{ height: 20 }} />}
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        {item.message}
                      </Typography>
                      <Stack direction="row" spacing={1.25} useFlexGap alignItems="center" sx={{ mt: 1, flexWrap: 'wrap' }}>
                        <Typography variant="caption" color="text.secondary">
                          {formatDateTime(item.createdAt)}
                        </Typography>
                        {item.link && (
                          <Button component={RouterLink} to={item.link} size="small" sx={{ py: 0, minWidth: 0 }} onClick={() => unread && void markRead(item.id)}>
                            View
                          </Button>
                        )}
                        {unread && !item.link && (
                          <Button size="small" sx={{ py: 0, minWidth: 0 }} onClick={() => void markRead(item.id)}>
                            Mark as read
                          </Button>
                        )}
                        <IconButton
                          size="small"
                          aria-label="Delete notification"
                          onClick={() => setDeleteTarget(item.id)}
                          sx={{ ml: 'auto' }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Box>
                  </Box>
                  {index < items.length - 1 && <Divider />}
                </Box>
              );
            })}
          </Paper>
          {hasUnread && filter === 'all' && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Tip: click &ldquo;Mark as read&rdquo; on individual notifications to keep your unread count accurate.
            </Typography>
          )}
          <PaginationBar
            page={notifications.data?.page ?? 0}
            totalPages={notifications.data?.totalPages ?? 0}
            totalElements={notifications.data?.totalElements}
            onChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete notification?"
        message="This notification will be permanently removed from your inbox."
        confirmLabel="Delete"
        tone="error"
        loading={busy}
        onConfirm={() => void remove()}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
