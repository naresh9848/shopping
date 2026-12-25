import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

interface AccountPageHeadingProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

/** Shared heading for account sub-pages: soft icon tile + title + optional action. */
export default function AccountPageHeading({ icon, title, subtitle, action }: AccountPageHeadingProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 1.5,
        mb: 2.5,
        flexWrap: 'wrap',
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
        <Box
          sx={(t) => ({
            width: 44,
            height: 44,
            borderRadius: 2.75,
            display: { xs: 'none', sm: 'grid' },
            placeItems: 'center',
            background:
              t.palette.mode === 'dark'
                ? 'linear-gradient(135deg, rgba(168,85,247,0.2), rgba(236,72,153,0.14))'
                : 'linear-gradient(135deg, #f3e8ff, #fce7f3)',
            border: '1px solid',
            borderColor: t.palette.mode === 'dark' ? 'rgba(168,85,247,0.32)' : '#ecd9fb',
            color: t.palette.mode === 'dark' ? '#c084fc' : '#7e22ce',
            flexShrink: 0,
          })}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" component="h2" sx={{ fontWeight: 800, mb: 0.25 }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        </Box>
      </Stack>
      {action}
    </Box>
  );
}
