import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'vvboutique-theme-mode';

export function resolveThemeMode(mode: ThemeMode, systemPrefersDark: boolean): ResolvedThemeMode {
  if (mode === 'system') return systemPrefersDark ? 'dark' : 'light';
  return mode;
}

function readStoredMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Storage can be unavailable (private mode / blocked cookies) — fall back to system.
  }
  return 'system';
}

function writeStoredMode(mode: ThemeMode) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore write failures; the in-memory choice still applies for this session.
  }
}

interface ThemeState {
  /** User preference. Defaults to following the operating system. */
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Re-read localStorage (used to sync the preference across browser tabs). */
  syncFromStorage: () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  mode: readStoredMode(),
  setMode: (mode) => {
    writeStoredMode(mode);
    set({ mode });
  },
  syncFromStorage: () => set({ mode: readStoredMode() }),
}));
