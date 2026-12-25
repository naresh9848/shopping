import { useRef, useState } from 'react';
import { Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined';
import { uploadApi } from '@/api/endpoints';
import { getErrorMessage } from '@/lib/errors';
import { resolveImageUrl } from '@/lib/images';
import { useToast } from '@/components/common/ToastProvider';

interface ImageUrlFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  /** Aspect ratio of the preview thumbnail. */
  previewAspect?: string;
}

/**
 * Image URL input with inline preview and an "Upload" button that stores the file
 * through the backend upload endpoint (Cloudinary in production, local storage in dev).
 */
export default function ImageUrlField({
  label,
  value,
  onChange,
  helperText,
  required = false,
  disabled = false,
  previewAspect = '16 / 9',
}: ImageUrlFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { notify } = useToast();
  const [uploading, setUploading] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadApi.image(file);
      onChange(uploaded.url);
      setPreviewFailed(false);
      notify(`Image uploaded (${uploaded.provider})`, 'success');
    } catch (error) {
      notify(getErrorMessage(error, 'Image upload failed. Check the file type and size.'), 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-start' }}>
        <TextField
          label={label}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setPreviewFailed(false);
          }}
          fullWidth
          required={required}
          disabled={disabled || uploading}
          helperText={helperText ?? 'Paste an image URL or upload a file (JPG, PNG, WebP, GIF, SVG; max 5 MB)'}
          slotProps={{ htmlInput: { 'aria-label': label } }}
        />
        <Box sx={{ pt: { xs: 0, sm: 0.5 }, flexShrink: 0 }}>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
            hidden
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
          <Button
            variant="outlined"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || uploading}
            startIcon={uploading ? <CircularProgress size={16} /> : <CloudUploadOutlinedIcon />}
            sx={{ whiteSpace: 'nowrap' }}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </Box>
      </Stack>
      {value && (
        <Box
          sx={{
            mt: 1.25,
            width: 180,
            aspectRatio: previewAspect,
            borderRadius: 2,
            overflow: 'hidden',
            bgcolor: 'mutedSurface',
            border: '1px solid',
            borderColor: 'divider',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {previewFailed ? (
            <Typography variant="caption" color="text.secondary" sx={{ px: 1, textAlign: 'center' }}>
              Preview unavailable
            </Typography>
          ) : (
            <Box
              component="img"
              src={resolveImageUrl(value)}
              alt="Preview"
              onError={() => setPreviewFailed(true)}
              sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
        </Box>
      )}
    </Box>
  );
}
