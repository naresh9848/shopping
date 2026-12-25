import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { addressApi } from '@/api/endpoints';
import { useToast } from '@/components/common/ToastProvider';
import { getErrorMessage } from '@/lib/errors';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import AddressFormDialog from '@/components/checkout/AddressFormDialog';
import AccountPageHeading from '@/components/account/AccountPageHeading';
import type { AddressResponse } from '@/types/api';

export default function AddressesPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const addresses = useQuery({ queryKey: ['addresses'], queryFn: addressApi.list });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AddressResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AddressResponse | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['addresses'] });

  const openAdd = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (address: AddressResponse) => {
    setEditing(address);
    setDialogOpen(true);
  };

  const makeDefault = async (address: AddressResponse) => {
    setPendingId(address.id);
    try {
      await addressApi.setDefault(address.id);
      notify('Default address updated', 'success');
      await refresh();
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setPendingId(null);
    }
  };

  const removeAddress = async () => {
    if (!deleteTarget) return;
    setPendingId(deleteTarget.id);
    try {
      await addressApi.remove(deleteTarget.id);
      notify('Address removed', 'info');
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      notify(getErrorMessage(error, 'Could not remove this address'), 'error');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <Box>
      <AccountPageHeading
        icon={<LocationOnOutlinedIcon />}
        title="Saved addresses"
        subtitle="Manage where your orders are delivered. Your default address is preselected at checkout."
        action={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd} sx={{ whiteSpace: 'nowrap' }}>
            Add new address
          </Button>
        }
      />

      {addresses.isLoading ? (
        <Stack spacing={2}>
          {Array.from({ length: 2 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={140} sx={{ borderRadius: 3 }} />
          ))}
        </Stack>
      ) : addresses.isError ? (
        <ErrorState message="We couldn't load your addresses." onRetry={() => void addresses.refetch()} />
      ) : (addresses.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={<LocationOnOutlinedIcon />}
          title="No saved addresses"
          description="Add a delivery address to check out faster next time."
          actionLabel="Add address"
          onAction={openAdd}
        />
      ) : (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
          {addresses.data?.map((address) => (
            <Paper
              key={address.id}
              data-testid="address-card"
              variant="outlined"
              sx={{
                p: 2.5,
                borderRadius: 3.5,
                borderColor: address.defaultAddress ? 'primary.main' : 'divider',
                borderWidth: address.defaultAddress ? 2 : 1,
                bgcolor: address.defaultAddress ? 'selectedSurface' : 'background.paper',
                display: 'flex',
                flexDirection: 'column',
                transition: 'box-shadow 150ms ease, transform 150ms ease',
                '&:hover': { boxShadow: '0 20px 40px -32px rgba(17,24,39,0.38)', transform: 'translateY(-1px)' },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75, flexWrap: 'wrap' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                  {address.fullName}
                </Typography>
                {address.label && <Chip label={address.label} size="small" variant="outlined" sx={{ height: 22 }} />}
                {address.defaultAddress && <Chip label="Default" size="small" color="primary" sx={{ height: 22 }} />}
              </Box>
              <Typography variant="body2" color="text.secondary">
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ''}
                <br />
                {address.city}, {address.state} {address.postalCode}
                <br />
                {address.country}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Phone: {address.phone}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
                <Button size="small" variant="outlined" startIcon={<EditOutlinedIcon fontSize="small" />} onClick={() => openEdit(address)}>
                  Edit
                </Button>
                {!address.defaultAddress && (
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => void makeDefault(address)}
                    disabled={pendingId === address.id}
                  >
                    Set as default
                  </Button>
                )}
                <Button
                  size="small"
                  color="error"
                  startIcon={<DeleteOutlineIcon fontSize="small" />}
                  onClick={() => setDeleteTarget(address)}
                  disabled={pendingId === address.id}
                  sx={{ ml: 'auto' }}
                >
                  Delete
                </Button>
              </Stack>
            </Paper>
          ))}
        </Box>
      )}

      {addresses.isError && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          If you just added an address and it is not listed, refresh the page.
        </Alert>
      )}

      <AddressFormDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSaved={() => void refresh()}
      />

      <ConfirmDialog
        open={deleteTarget != null}
        title="Delete this address?"
        message={
          deleteTarget
            ? `${deleteTarget.fullName} — ${deleteTarget.line1}, ${deleteTarget.city}. Orders already placed keep their delivery address.`
            : ''
        }
        confirmLabel="Delete address"
        tone="error"
        loading={pendingId === deleteTarget?.id}
        onConfirm={() => void removeAddress()}
        onClose={() => setDeleteTarget(null)}
      />
    </Box>
  );
}
