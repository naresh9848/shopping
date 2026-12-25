import { createTheme, type Theme } from '@mui/material/styles';
import type { ResolvedThemeMode } from '@/stores/themeStore';

export const BRAND = {
  primary: '#4f46e5',
  primaryDark: '#3730a3',
  secondary: '#f59e0b',
  success: '#16a34a',
  error: '#dc2626',
  ink: '#111827',
  muted: '#6b7280',
  surface: '#ffffff',
  background: '#f6f6fb',
  border: '#e7e7f0',
};

// Extra semantic tokens so components can use theme-aware surfaces instead of hardcoded light colors.
declare module '@mui/material/styles' {
  interface Palette {
    subtle: string;
    mutedSurface: string;
    fieldSurface: string;
    softPrimary: string;
    selectedSurface: string;
  }
  interface PaletteOptions {
    subtle?: string;
    mutedSurface?: string;
    fieldSurface?: string;
    softPrimary?: string;
    selectedSurface?: string;
  }
}

const LIGHT_SURFACES = {
  subtle: '#fafafe',
  mutedSurface: '#f4f4f8',
  fieldSurface: '#f3f4f8',
  softPrimary: '#eef2ff',
  selectedSurface: 'rgba(79,70,229,0.05)',
  inputSurface: '#ffffff',
  tableHead: '#fafafe',
  cardShadow: '0 1px 2px rgba(17, 24, 39, 0.04), 0 8px 24px -18px rgba(17, 24, 39, 0.25)',
};

const DARK_CONTENT = '#0b0b16';
const DARK_PAPER = '#151524';

const DARK_SURFACES = {
  subtle: '#1b1b31',
  mutedSurface: '#20203a',
  fieldSurface: '#1e1e36',
  softPrimary: '#23234b',
  selectedSurface: 'rgba(129,140,248,0.14)',
  inputSurface: '#1a1a2e',
  tableHead: '#1b1b31',
  cardShadow: '0 1px 2px rgba(0, 0, 0, 0.45), 0 10px 28px -20px rgba(0, 0, 0, 0.9)',
};

export function createAppTheme(mode: ResolvedThemeMode): Theme {
  const isDark = mode === 'dark';
  const surfaces = isDark ? DARK_SURFACES : LIGHT_SURFACES;

  const palette = isDark
    ? {
        mode: 'dark' as const,
        primary: { main: '#818cf8', dark: '#a5b4fc', light: '#c7d2fe', contrastText: '#0b1020' },
        secondary: { main: '#fbbf24', dark: '#f59e0b', light: '#fde68a', contrastText: '#1f2937' },
        success: { main: '#4ade80', dark: '#86efac', light: '#bbf7d0', contrastText: '#052e16' },
        error: { main: '#f87171', dark: '#fca5a5', light: '#fecaca', contrastText: '#450a0a' },
        warning: { main: '#fbbf24', dark: '#fcd34d', light: '#fde68a', contrastText: '#422006' },
        info: { main: '#38bdf8', dark: '#7dd3fc', light: '#bae6fd', contrastText: '#082f49' },
        text: { primary: '#e8eaf6', secondary: '#9da3b8', disabled: 'rgba(232,234,246,0.38)' },
        background: { default: DARK_CONTENT, paper: DARK_PAPER },
        divider: '#2a2a44',
        ...surfaces,
      }
    : {
        mode: 'light' as const,
        primary: { main: BRAND.primary, dark: BRAND.primaryDark, light: '#818cf8', contrastText: '#ffffff' },
        secondary: { main: BRAND.secondary, dark: '#b45309', light: '#fbbf24', contrastText: '#1f2937' },
        success: { main: BRAND.success },
        error: { main: BRAND.error },
        warning: { main: '#d97706' },
        info: { main: '#0284c7' },
        text: { primary: BRAND.ink, secondary: BRAND.muted },
        background: { default: BRAND.background, paper: BRAND.surface },
        divider: BRAND.border,
        ...surfaces,
      };

  return createTheme({
    palette,
    shape: { borderRadius: 12 },
    typography: {
      fontFamily:
        '"Inter", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
      h1: { fontWeight: 800, letterSpacing: '-0.03em' },
      h2: { fontWeight: 800, letterSpacing: '-0.02em' },
      h3: { fontWeight: 800, letterSpacing: '-0.02em' },
      h4: { fontWeight: 800, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 700 },
      subtitle1: { fontWeight: 600 },
      button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 10, paddingInline: 18, minHeight: 40 },
          sizeLarge: { minHeight: 48, fontSize: '0.98rem' },
          containedPrimary: {
            '&:hover': { backgroundColor: palette.primary.dark },
          },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { borderRadius: 10 } },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            border: `1px solid ${palette.divider}`,
            boxShadow: surfaces.cardShadow,
            backgroundImage: 'none',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          rounded: { borderRadius: 14 },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, borderRadius: 8 },
          sizeSmall: { height: 24, fontSize: '0.72rem' },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: { backgroundImage: 'none', boxShadow: 'none' },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 10, backgroundColor: surfaces.inputSurface },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700,
            color: palette.text.secondary,
            whiteSpace: 'nowrap',
            backgroundColor: surfaces.tableHead,
          },
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
      },
      MuiLink: {
        defaultProps: { underline: 'hover' },
      },
    },
  });
}

export const lightTheme = createAppTheme('light');
export const darkTheme = createAppTheme('dark');

/** Default export kept for tests/back-compat. Prefer AppThemeProvider in the app. */
export const theme = lightTheme;
