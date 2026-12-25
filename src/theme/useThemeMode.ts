import { useEffect } from 'react';
import { useMediaQuery } from '@mui/material';
import { resolveThemeMode, THEME_STORAGE_KEY, useThemeStore } from '@/stores/themeStore';

/**
 * Resolves the active theme: an explicit light/dark choice, or the OS preference
 * when the mode is "system" (the default). Keeps system changes and other tabs in sync.
 */
export function useThemeMode() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const syncFromStorage = useThemeStore((s) => s.syncFromStorage);
  const systemPrefersDark = useMediaQuery('(prefers-color-scheme: dark)', { noSsr: true });
  const resolvedMode = resolveThemeMode(mode, systemPrefersDark);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === THEME_STORAGE_KEY) syncFromStorage();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [syncFromStorage]);

  return { mode, setMode, resolvedMode, systemPrefersDark } as const;
}
