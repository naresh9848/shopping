import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useTheme } from '@mui/material';
import AppThemeProvider from '@/theme/AppThemeProvider';
import ThemeModeMenu from '@/components/common/ThemeModeMenu';
import { useThemeMode } from '@/theme/useThemeMode';
import { THEME_STORAGE_KEY, useThemeStore } from '@/stores/themeStore';

const defaultMatchMedia = window.matchMedia;

function installControllableMatchMedia(initialDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let matches = initialDark;
  const mediaQueryList = {
    get matches() {
      return matches;
    },
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener);
    }),
    dispatchEvent: vi.fn(),
  };
  window.matchMedia = vi.fn().mockReturnValue(mediaQueryList) as unknown as typeof window.matchMedia;
  return {
    setDark(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener({ matches: next, media: mediaQueryList.media } as MediaQueryListEvent));
    },
  };
}

function Probe() {
  const theme = useTheme();
  const { mode, resolvedMode } = useThemeMode();
  return (
    <div>
      <span data-testid="probe-mode">{mode}</span>
      <span data-testid="probe-resolved">{resolvedMode}</span>
      <span data-testid="probe-theme">{theme.palette.mode}</span>
    </div>
  );
}

describe('AppThemeProvider + ThemeModeMenu', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useThemeStore.setState({ mode: 'system' });
  });

  afterEach(() => {
    window.matchMedia = defaultMatchMedia;
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = '';
    document.documentElement.style.backgroundColor = '';
  });

  it('follows the system preference by default and reacts to system changes live', () => {
    const system = installControllableMatchMedia(false);

    render(
      <AppThemeProvider>
        <Probe />
      </AppThemeProvider>,
    );

    expect(screen.getByTestId('probe-mode')).toHaveTextContent('system');
    expect(screen.getByTestId('probe-resolved')).toHaveTextContent('light');
    expect(screen.getByTestId('probe-theme')).toHaveTextContent('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');

    act(() => system.setDark(true));

    expect(screen.getByTestId('probe-resolved')).toHaveTextContent('dark');
    expect(screen.getByTestId('probe-theme')).toHaveTextContent('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    act(() => system.setDark(false));
    expect(screen.getByTestId('probe-resolved')).toHaveTextContent('light');
  });

  it('lets the user pick System, Light or Dark and persists the choice', async () => {
    installControllableMatchMedia(true);

    render(
      <AppThemeProvider>
        <Probe />
        <ThemeModeMenu />
      </AppThemeProvider>,
    );

    // System mode resolves to dark because the (mocked) OS prefers dark.
    expect(screen.getByTestId('probe-resolved')).toHaveTextContent('dark');
    expect(screen.getByTestId('probe-theme')).toHaveTextContent('dark');

    fireEvent.click(screen.getByTestId('theme-mode-button'));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Light/ }));

    expect(screen.getByTestId('probe-mode')).toHaveTextContent('light');
    expect(screen.getByTestId('probe-theme')).toHaveTextContent('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');

    fireEvent.click(screen.getByTestId('theme-mode-button'));
    fireEvent.click(await screen.findByRole('menuitem', { name: /^Dark$/ }));

    expect(screen.getByTestId('probe-mode')).toHaveTextContent('dark');
    expect(screen.getByTestId('probe-theme')).toHaveTextContent('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    fireEvent.click(screen.getByTestId('theme-mode-button'));
    fireEvent.click(await screen.findByRole('menuitem', { name: /System default/ }));

    expect(screen.getByTestId('probe-mode')).toHaveTextContent('system');
    expect(screen.getByTestId('probe-resolved')).toHaveTextContent('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
  });

  it('syncs across browser tabs via the storage event', () => {
    installControllableMatchMedia(false);

    render(
      <AppThemeProvider>
        <Probe />
      </AppThemeProvider>,
    );

    expect(screen.getByTestId('probe-theme')).toHaveTextContent('light');

    act(() => {
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: 'dark' }));
    });

    expect(screen.getByTestId('probe-mode')).toHaveTextContent('dark');
    expect(screen.getByTestId('probe-theme')).toHaveTextContent('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
