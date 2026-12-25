import { useEffect, useMemo, type ReactNode } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { darkTheme, lightTheme } from '@/theme';
import { useThemeMode } from '@/theme/useThemeMode';
import type { ResolvedThemeMode } from '@/stores/themeStore';

const THEME_COLORS: Record<ResolvedThemeMode, string> = {
  light: '#ffffff',
  dark: '#0b0b16',
};

const THEME_BACKGROUNDS: Record<ResolvedThemeMode, string> = {
  light: '#f6f6fb',
  dark: '#0b0b16',
};

/** Provides the active MUI theme, syncs `color-scheme` and the browser toolbar color. */
export default function AppThemeProvider({ children }: { children: ReactNode }) {
  const { resolvedMode } = useThemeMode();
  const appTheme = useMemo(() => (resolvedMode === 'dark' ? darkTheme : lightTheme), [resolvedMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedMode;
    root.style.colorScheme = resolvedMode;
    root.style.backgroundColor = THEME_BACKGROUNDS[resolvedMode];
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[resolvedMode]);
  }, [resolvedMode]);

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}
