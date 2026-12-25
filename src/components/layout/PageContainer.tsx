import { Container, type ContainerProps } from '@mui/material';

/** Max width for page content — wider than MUI's default `lg` (1200px) so large screens aren't mostly empty. */
export const PAGE_MAX_WIDTH = 1600;

/**
 * Shared page wrapper: fluid up to a generous max width with consistent gutters,
 * so storefront pages use the available horizontal space on desktop instead of
 * leaving wide empty margins.
 */
export default function PageContainer({ sx, ...props }: ContainerProps) {
  return (
    <Container
      maxWidth={false}
      disableGutters
      {...props}
      sx={[
        {
          width: '100%',
          maxWidth: PAGE_MAX_WIDTH,
          mx: 'auto',
          px: { xs: 2, sm: 3, md: 4 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  );
}
