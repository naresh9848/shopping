import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Chip,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { adminApi } from '@/api/endpoints';
import { isAdmin, useAuthStore } from '@/stores/authStore';
import { formatDateTime, humanize } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { ForbiddenPanel } from '@/components/common/Guards';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';

const PAGE_SIZE = 20;

const ACTION_COLORS: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'error'> = {
  LOGIN_BLOCKED: 'error',
  ACCOUNT_LOCKED: 'error',
  PAYMENT_FAILED: 'error',
  PAYMENT_SIGNATURE_INVALID: 'error',
  PAYMENT_AMOUNT_MISMATCH: 'error',
  REFRESH_TOKEN_REUSE: 'error',
  LOGIN_FAILED: 'warning',
  ORDER_CANCELLED: 'warning',
  REFUND_FAILED: 'error',
  PAYMENT_SUCCESS: 'success',
  ORDER_PLACED: 'success',
  ORDER_DELIVERED: 'success',
  REFUND_COMPLETED: 'success',
};

export default function AdminAuditLogsPage() {
  const user = useAuthStore((s) => s.user);
  const [action, setAction] = useState('');
  const [page, setPage] = useState(0);

  const admin = isAdmin(user);

  const logs = useQuery({
    queryKey: ['admin', 'audit-logs', { action, page }],
    queryFn: () => adminApi.auditLogs({ action: action.trim() || undefined, page, size: PAGE_SIZE }),
    enabled: admin,
    placeholderData: keepPreviousData,
  });

  if (!admin) {
    return (
      <>
        <AdminPageHeader title="Audit logs" subtitle="A tamper-evident trail of sensitive actions." />
        <ForbiddenPanel />
      </>
    );
  }

  return (
    <>
      <AdminPageHeader
        title="Audit logs"
        subtitle="Every sensitive action — logins, order changes, refunds, settings — recorded with who, when and what."
      />

      <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Filter by action e.g. LOGIN, ORDER_STATUS_UPDATED…"
          value={action}
          onChange={(e) => { setAction(e.target.value.toUpperCase()); setPage(0); }}
          sx={{ flexGrow: 1, minWidth: 240, maxWidth: 420 }}
          slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Filter audit logs by action' } }}
        />
        {action && <Button size="small" onClick={() => { setAction(''); setPage(0); }}>Reset</Button>}
      </Paper>

      {logs.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} variant="rounded" height={46} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : logs.isError ? (
        <ErrorState message="We couldn't load audit logs." onRetry={() => void logs.refetch()} />
      ) : (logs.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            title={action ? 'No audit events match this action' : 'No audit events yet'}
            description={action ? 'Try a different action prefix or clear the filter.' : 'Administrative and security events will be recorded here.'}
            actionLabel={action ? 'Clear filter' : undefined}
            onAction={action ? () => { setAction(''); setPage(0); } : undefined}
          />
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" sx={{ minWidth: 940 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                  <TableCell>When</TableCell>
                  <TableCell>Actor</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Entity</TableCell>
                  <TableCell>Details</TableCell>
                  <TableCell>IP address</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {logs.data?.content.map((log) => (
                  <TableRow key={log.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(log.createdAt)}</TableCell>
                    <TableCell>
                      {log.userId != null ? (
                        <Button
                          size="small"
                          variant="text"
                          sx={{ p: 0, minWidth: 0, fontWeight: 600 }}
                          onClick={() => setAction('')}
                          title={`User #${log.userId}`}
                        >
                          User #{log.userId}
                        </Button>
                      ) : (
                        <Typography variant="body2" color="text.secondary">System</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={humanize(log.action)}
                        color={ACTION_COLORS[log.action] ?? 'default'}
                        variant="outlined"
                        sx={{ height: 22, fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{log.entityType ?? '—'}</Typography>
                      {log.entityId && <Typography variant="caption" color="text.secondary">#{log.entityId}</Typography>}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 360 }}>
                      <Typography variant="body2" color="text.secondary">{log.details ?? '—'}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>{log.ipAddress ?? '—'}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            page={logs.data?.page ?? 0}
            totalPages={logs.data?.totalPages ?? 0}
            totalElements={logs.data?.totalElements}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
}
