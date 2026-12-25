import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  FormGroup,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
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
import CloseIcon from '@mui/icons-material/Close';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { adminApi } from '@/api/endpoints';
import { isAdmin, useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import { formatAddressLines, formatDate, formatDateTime, formatMoney, formatPrice, humanize, statusColor } from '@/lib/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import PaginationBar from '@/components/common/PaginationBar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import type { AdminCustomerResponse, Role, UserStatus } from '@/types/api';

const PAGE_SIZE = 15;
const ROLES: Role[] = ['CUSTOMER', 'ADMIN', 'MANAGER', 'DELIVERY_PARTNER'];
const STATUSES: UserStatus[] = ['ACTIVE', 'INACTIVE', 'BLOCKED'];

function CustomerDrawer({
  customerId,
  onClose,
}: {
  customerId: number | null;
  onClose: () => void;
}) {
  const currentUser = useAuthStore((s) => s.user);
  const admin = isAdmin(currentUser);
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [busy, setBusy] = useState(false);
  const [roleDraft, setRoleDraft] = useState<Role[] | null>(null);
  const [syncedFor, setSyncedFor] = useState<number | null>(null);

  const detail = useQuery({
    queryKey: ['admin', 'customer', customerId],
    queryFn: () => adminApi.customerDetail(customerId as number),
    enabled: customerId != null,
  });
  const customer = detail.data?.customer;

  if (customer && syncedFor !== customer.id) {
    setSyncedFor(customer.id);
    setRoleDraft(customer.roles);
  }
  if (customerId == null && syncedFor !== null) setSyncedFor(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'customer', customerId] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
  };

  const changeStatus = async (status: UserStatus) => {
    if (!customer) return;
    setBusy(true);
    try {
      await adminApi.updateCustomerStatus(customer.id, status);
      notify(`${customer.fullName} is now ${humanize(status).toLowerCase()}`, 'success');
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not update customer status'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const saveRoles = async () => {
    if (!customer || !roleDraft) return;
    if (roleDraft.length === 0) {
      notify('Select at least one role', 'error');
      return;
    }
    setBusy(true);
    try {
      await adminApi.updateCustomerRoles(customer.id, roleDraft);
      notify('Roles updated', 'success');
      refresh();
    } catch (err) {
      notify(getErrorMessage(err, 'Could not update roles'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const rolesChanged =
    customer != null &&
    roleDraft != null &&
    (roleDraft.length !== customer.roles.length || roleDraft.some((role) => !customer.roles.includes(role)));

  return (
    <Drawer
      anchor="right"
      open={customerId != null}
      onClose={busy ? undefined : onClose}
      slotProps={{ paper: { sx: { width: { xs: '100%', sm: 480 }, p: 0 } } }}
    >
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Customer details</Typography>
        <IconButton onClick={onClose} disabled={busy} aria-label="Close customer details">
          <CloseIcon />
        </IconButton>
      </Box>

      {detail.isLoading ? (
        <LoadingState label="Loading customer…" />
      ) : detail.isError || !customer ? (
        <Box sx={{ p: 2.5 }}>
          <ErrorState message="We couldn't load this customer." onRetry={() => void detail.refetch()} />
        </Box>
      ) : (
        <Box sx={{ p: 2.5, overflowY: 'auto' }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>{customer.fullName}</Typography>
          <Typography variant="body2" color="text.secondary">{customer.email}</Typography>
          <Typography variant="body2" color="text.secondary">{customer.phone}</Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1, flexWrap: 'wrap' }}>
            <Chip size="small" label={humanize(customer.status)} color={statusColor(customer.status)} />
            <Chip size="small" label={customer.emailVerified ? 'Email verified' : 'Email unverified'} color={customer.emailVerified ? 'success' : 'warning'} variant="outlined" />
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.5, mt: 2.5 }}>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, textAlign: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>{customer.orderCount}</Typography>
              <Typography variant="caption" color="text.secondary">Orders</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, textAlign: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatPrice(customer.totalSpent)}</Typography>
              <Typography variant="caption" color="text.secondary">Total spent</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, textAlign: 'center' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mt: 0.5 }}>{formatDate(customer.createdAt)}</Typography>
              <Typography variant="caption" color="text.secondary">Joined</Typography>
            </Paper>
          </Box>
          {customer.lastLoginAt && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Last sign-in: {formatDateTime(customer.lastLoginAt)}
            </Typography>
          )}

          <Divider sx={{ my: 2.5 }} />

          {admin ? (
            <>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Account status</Typography>
              <Stack direction="row" spacing={1}>
                {STATUSES.map((status) => (
                  <Button
                    key={status}
                    size="small"
                    variant={customer.status === status ? 'contained' : 'outlined'}
                    color={status === 'ACTIVE' ? 'success' : status === 'BLOCKED' ? 'error' : 'inherit'}
                    disabled={busy || customer.status === status}
                    onClick={() => void changeStatus(status)}
                  >
                    {humanize(status)}
                  </Button>
                ))}
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Blocking a customer signs them out everywhere and prevents future sign-ins.
              </Typography>

              <Divider sx={{ my: 2.5 }} />

              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>Roles &amp; access</Typography>
              {roleDraft && (
                <FormGroup row>
                  {ROLES.map((role) => (
                    <FormControlLabel
                      key={role}
                      control={
                        <Checkbox
                          size="small"
                          checked={roleDraft.includes(role)}
                          onChange={(e) => {
                            if (e.target.checked) setRoleDraft([...roleDraft, role]);
                            else setRoleDraft(roleDraft.filter((r) => r !== role));
                          }}
                          disabled={busy || customer.id === currentUser?.id}
                        />
                      }
                      label={<Typography variant="body2">{humanize(role)}</Typography>}
                    />
                  ))}
                </FormGroup>
              )}
              {customer.id === currentUser?.id && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  You cannot change your own roles.
                </Typography>
              )}
              {customer.id !== currentUser?.id && (
                <Button variant="contained" size="small" sx={{ mt: 1.5 }} disabled={busy || !rolesChanged} onClick={() => void saveRoles()}>
                  {busy ? 'Saving…' : 'Save roles'}
                </Button>
              )}
            </>
          ) : (
            <Alert severity="info">Only administrators can change account status or roles.</Alert>
          )}

          <Divider sx={{ my: 2.5 }} />

          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Addresses</Typography>
          {detail.data?.addresses.length === 0 ? (
            <Typography variant="body2" color="text.secondary">No saved addresses.</Typography>
          ) : (
            <Stack spacing={1.25}>
              {detail.data?.addresses.map((address) => (
                <Paper key={address.id} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 0.5, flexWrap: 'wrap' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{address.fullName}</Typography>
                    {address.label && <Chip size="small" label={address.label} variant="outlined" sx={{ height: 20 }} />}
                    {address.defaultAddress && <Chip size="small" label="Default" color="primary" sx={{ height: 20 }} />}
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {formatAddressLines(address).join(', ')} · {address.phone}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          )}

          <Divider sx={{ my: 2.5 }} />

          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>Recent orders</Typography>
          {detail.data?.recentOrders.length === 0 ? (
            <Typography variant="body2" color="text.secondary">This customer hasn&apos;t placed any orders yet.</Typography>
          ) : (
            <Stack spacing={1.25}>
              {detail.data?.recentOrders.map((order) => (
                <Paper
                  key={order.id}
                  component={RouterLink}
                  to={`/admin/orders/${order.id}`}
                  variant="outlined"
                  sx={{ p: 1.5, borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, textDecoration: 'none', color: 'inherit', '&:hover': { borderColor: 'primary.main' } }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{order.orderNumber}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(order.placedAt)} · {order.totalItems} item{order.totalItems === 1 ? '' : 's'}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={humanize(order.status)} color={statusColor(order.status)} sx={{ height: 22, fontWeight: 600 }} />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatMoney(order.grandTotal)}</Typography>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>
      )}
    </Drawer>
  );
}

export default function AdminCustomersPage() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const customers = useQuery({
    queryKey: ['admin', 'customers', { q, role, status, page }],
    queryFn: () =>
      adminApi.customers({
        q: q.trim() || undefined,
        role: (role || undefined) as Role | undefined,
        status: (status || undefined) as UserStatus | undefined,
        page,
        size: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const hasFilters = !!(q || role || status);

  return (
    <>
      <AdminPageHeader title="Customers" subtitle="View customer profiles, order history and manage access." />

      <Paper sx={{ p: 2, mb: 2.5, display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Search name, email or phone…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(0); }}
          sx={{ flexGrow: 1, minWidth: 220, maxWidth: 380 }}
          slotProps={{ input: { startAdornment: <SearchIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />, 'aria-label': 'Search customers' } }}
        />
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="cust-role-filter">Role</InputLabel>
          <Select labelId="cust-role-filter" label="Role" value={role} onChange={(e) => { setRole(e.target.value); setPage(0); }}>
            <MenuItem value="">All roles</MenuItem>
            {ROLES.map((r) => <MenuItem key={r} value={r}>{humanize(r)}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel id="cust-status-filter">Status</InputLabel>
          <Select labelId="cust-status-filter" label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
            <MenuItem value="">All statuses</MenuItem>
            {STATUSES.map((s) => <MenuItem key={s} value={s}>{humanize(s)}</MenuItem>)}
          </Select>
        </FormControl>
        {hasFilters && (
          <Button size="small" onClick={() => { setQ(''); setRole(''); setStatus(''); setPage(0); }}>Reset</Button>
        )}
      </Paper>

      {customers.isLoading ? (
        <Stack spacing={1.5}>
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} variant="rounded" height={58} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : customers.isError ? (
        <ErrorState message="We couldn't load customers." onRetry={() => void customers.refetch()} />
      ) : (customers.data?.content.length ?? 0) === 0 ? (
        <Paper>
          <EmptyState
            title={hasFilters ? 'No customers match these filters' : 'No customers yet'}
            description={hasFilters ? 'Try a different search term or clear the filters.' : 'Customer accounts will appear here after registration.'}
            actionLabel={hasFilters ? 'Clear filters' : undefined}
            onAction={hasFilters ? () => { setQ(''); setRole(''); setStatus(''); setPage(0); } : undefined}
          />
        </Paper>
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table size="small" sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary', typography: 'caption', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' } }}>
                  <TableCell>Customer</TableCell>
                  <TableCell>Roles</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Orders</TableCell>
                  <TableCell align="right">Total spent</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {customers.data?.content.map((customer: AdminCustomerResponse) => (
                  <TableRow key={customer.id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{customer.fullName}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{customer.email}</Typography>
                      <Typography variant="caption" color="text.secondary">{customer.phone}</Typography>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                        {customer.roles.map((r) => (
                          <Chip key={r} size="small" label={humanize(r)} variant="outlined" sx={{ height: 21, fontSize: '0.65rem' }} />
                        ))}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Stack spacing={0.5} alignItems="flex-start">
                        <Chip size="small" label={humanize(customer.status)} color={statusColor(customer.status)} sx={{ height: 22, fontWeight: 600 }} />
                        {!customer.emailVerified && (
                          <Typography variant="caption" color="warning.main">Email unverified</Typography>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">{customer.orderCount}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatMoney(customer.totalSpent)}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(customer.createdAt)}</TableCell>
                    <TableCell align="right">
                      <Button size="small" variant="outlined" startIcon={<VisibilityOutlinedIcon fontSize="small" />} onClick={() => setSelectedId(customer.id)}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <PaginationBar
            page={customers.data?.page ?? 0}
            totalPages={customers.data?.totalPages ?? 0}
            totalElements={customers.data?.totalElements}
            onChange={setPage}
          />
        </>
      )}

      <CustomerDrawer customerId={selectedId} onClose={() => setSelectedId(null)} />
    </>
  );
}
