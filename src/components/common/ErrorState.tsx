import { Alert, Box, Button } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  title?: string;
}

export default function ErrorState({ message = 'We could not load this right now.', onRetry, title }: ErrorStateProps) {
  return (
    <Box sx={{ py: 4 }}>
      <Alert
        severity="error"
        action={
          onRetry ? (
            <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={onRetry}>
              Retry
            </Button>
          ) : undefined
        }
      >
        {title ? <strong>{title}: </strong> : null}
        {message}
      </Alert>
    </Box>
  );
}
