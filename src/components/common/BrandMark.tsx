import { useId } from 'react';
import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';

interface BrandMarkProps {
  /** Rendered width and height in pixels. */
  size?: number;
  /** Accessible title. Pass null when the mark sits next to a visible brand name. */
  title?: string | null;
  sx?: SxProps<Theme>;
}

/**
 * VV Boutique monogram mark: a rounded plum-to-berry tile with a white double-V
 * and a small gold sparkle. Shared by the header, footer, auth screens, staff
 * workspaces and the favicon so the brand stays consistent everywhere.
 */
export default function BrandMark({ size = 38, title = 'VV Boutique', sx }: BrandMarkProps) {
  const gradientId = `vv-mark-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const shineId = `${gradientId}-shine`;

  return (
    <Box
      component="svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title ?? undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      sx={[
        {
          width: size,
          height: size,
          flexShrink: 0,
          display: 'block',
          filter: 'drop-shadow(0 8px 14px rgba(76, 29, 149, 0.28))',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <defs>
        <linearGradient id={gradientId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#312e81" />
          <stop offset="0.52" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#a21caf" />
        </linearGradient>
        <radialGradient id={shineId} cx="0.22" cy="0.16" r="0.72">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="19" fill={`url(#${gradientId})`} />
      <rect width="64" height="64" rx="19" fill={`url(#${shineId})`} />
      <rect x="1.25" y="1.25" width="61.5" height="61.5" rx="17.75" fill="none" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="2.5" />
      <path
        d="M9.5 20 L18.4 45.4 L27.3 20"
        fill="none"
        stroke="#ffffff"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M36.7 20 L45.6 45.4 L54.5 20"
        fill="none"
        stroke="#fde68a"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M51.4 6.2 C52.05 8.65 53 9.6 55.45 10.25 C53 10.9 52.05 11.85 51.4 14.3 C50.75 11.85 49.8 10.9 47.35 10.25 C49.8 9.6 50.75 8.65 51.4 6.2 Z"
        fill="#ffffff"
        fillOpacity="0.92"
      />
      <circle cx="44.4" cy="8.1" r="1.35" fill="#fbcfe8" />
    </Box>
  );
}
