import { beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY, resolveThemeMode, useThemeStore } from '@/stores/themeStore';

describe('resolveThemeMode', () => {
  it('follows the system preference when mode is "system"', () => {
    expect(resolveThemeMode('system', false)).toBe('light');
    expect(resolveThemeMode('system', true)).toBe('dark');
  });

  it('honours an explicit light or dark choice regardless of the system preference', () => {
    expect(resolveThemeMode('light', true)).toBe('light');
    expect(resolveThemeMode('dark', false)).toBe('dark');
  });
});

describe('themeStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useThemeStore.setState({ mode: 'system' });
  });

  it('defaults to system mode', () => {
    expect(useThemeStore.getState().mode).toBe('system');
  });

  it('persists explicit mode changes to localStorage', () => {
    useThemeStore.getState().setMode('dark');
    expect(useThemeStore.getState().mode).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    useThemeStore.getState().setMode('light');
    expect(useThemeStore.getState().mode).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('syncs the mode from localStorage (cross-tab updates)', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    useThemeStore.getState().syncFromStorage();
    expect(useThemeStore.getState().mode).toBe('dark');

    window.localStorage.removeItem(THEME_STORAGE_KEY);
    useThemeStore.getState().syncFromStorage();
    expect(useThemeStore.getState().mode).toBe('system');
  });

  it('hydrates a saved mode on load and falls back to system for invalid values', async () => {
    vi.resetModules();
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    const saved = await import('@/stores/themeStore');
    expect(saved.useThemeStore.getState().mode).toBe('dark');

    vi.resetModules();
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    const invalid = await import('@/stores/themeStore');
    expect(invalid.useThemeStore.getState().mode).toBe('system');
  });
});
