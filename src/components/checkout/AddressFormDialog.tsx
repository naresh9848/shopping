import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
} from '@mui/material';
import { addressApi } from '@/api/endpoints';
import { addressSchema, type AddressValues } from '@/lib/validation';
import { getErrorMessage } from '@/lib/errors';
import { useToast } from '@/components/common/ToastProvider';
import { useAuthStore } from '@/stores/authStore';
import type { AddressRequest, AddressResponse } from '@/types/api';

interface AddressFormDialogProps {
  open: boolean;
  initial?: AddressResponse | null;
  onClose: () => void;
  onSaved?: (address: AddressResponse) => void;
}

const EMPTY_VALUES: AddressValues = {
  label: '',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  defaultAddress: false,
};

export default function AddressFormDialog({ open, initial, onClose, onSaved }: AddressFormDialogProps) {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const user = useAuthStore((s) => s.user);
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!open) return;
    setApiError(null);
    if (initial) {
      reset({
        label: initial.label ?? '',
        fullName: initial.fullName,
        phone: initial.phone,
        line1: initial.line1,
        line2: initial.line2 ?? '',
        city: initial.city,
        state: initial.state,
        postalCode: initial.postalCode,
        country: initial.country || 'India',
        defaultAddress: initial.defaultAddress,
      });
    } else {
      reset({
        ...EMPTY_VALUES,
        fullName: user?.fullName ?? '',
        phone: user?.phone ?? '',
      });
    }
  }, [open, initial, reset, user?.fullName, user?.phone]);

  const onSubmit = async (values: AddressValues) => {
    setApiError(null);
    setSaving(true);
    const payload: AddressRequest = {
      label: values.label?.trim() || undefined,
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      line1: values.line1.trim(),
      line2: values.line2?.trim() || undefined,
      city: values.city.trim(),
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
      country: values.country?.trim() || 'India',
      defaultAddress: !!values.defaultAddress,
    };
    try {
      const saved = initial
        ? await addressApi.update(initial.id, payload)
        : await addressApi.create(payload);
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      notify(initial ? 'Address updated' : 'Address added', 'success');
      onSaved?.(saved);
      onClose();
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      sx={{ '& .MuiDialog-paper': { m: { xs: 1.5, sm: 4 } } }}
    >
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        sx={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}
      >
        <DialogTitle>{initial ? 'Edit address' : 'Add a new address'}</DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          {apiError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {apiError}
            </Alert>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, pt: 1 }}>
            <Box>
              <TextField label="Full name" fullWidth required {...register('fullName')} error={!!errors.fullName} helperText={errors.fullName?.message} />
            </Box>
            <Box>
              <TextField label="Mobile number" fullWidth required placeholder="10-digit mobile number" {...register('phone')} error={!!errors.phone} helperText={errors.phone?.message} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'auto', sm: '1 / -1' } }}>
              <TextField label="Address line 1 (house, street)" fullWidth required {...register('line1')} error={!!errors.line1} helperText={errors.line1?.message} />
            </Box>
            <Box sx={{ gridColumn: { xs: 'auto', sm: '1 / -1' } }}>
              <TextField label="Address line 2 (area, landmark) — optional" fullWidth {...register('line2')} error={!!errors.line2} helperText={errors.line2?.message} />
            </Box>
            <Box>
              <TextField label="City" fullWidth required {...register('city')} error={!!errors.city} helperText={errors.city?.message} />
            </Box>
            <Box>
              <TextField label="State" fullWidth required {...register('state')} error={!!errors.state} helperText={errors.state?.message} />
            </Box>
            <Box>
              <TextField label="PIN code" fullWidth required {...register('postalCode')} error={!!errors.postalCode} helperText={errors.postalCode?.message} />
            </Box>
            <Box>
              <TextField label="Country" fullWidth {...register('country')} error={!!errors.country} helperText={errors.country?.message} />
            </Box>
            <Box>
              <TextField label="Label (e.g. Home, Office) — optional" fullWidth {...register('label')} error={!!errors.label} helperText={errors.label?.message} />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Controller
                name="defaultAddress"
                control={control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Checkbox checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} />}
                    label="Set as default address"
                  />
                )}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions
          sx={{
            px: { xs: 2, sm: 3 },
            pb: { xs: 2, sm: 2.5 },
            gap: 1,
            '& .MuiButton-root': { whiteSpace: 'nowrap' },
          }}
        >
          <Button onClick={onClose} color="inherit" disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving…' : initial ? 'Save changes' : 'Save address'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
