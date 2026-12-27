'use client';

import type { UserSettings, ThemeMode, ColorPalette, SupportedLocale } from '@/types';

export const DEFAULT_SETTINGS: UserSettings = {
  locale: 'en',
  themeMode: 'dark',
  colorPalette: 'midnight',
  reversalEnabled: true,
  reversalChance: 0.33,
};

export interface SettingsSlice {
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => void;
  setTheme: (mode: ThemeMode, palette?: ColorPalette) => void;
  setLocale: (locale: SupportedLocale) => void;
}

export const SETTINGS_VERSION = 1;

/**
 * Version 1 dropped the AI provider settings, which could hold an API key, and the custom palette.
 * Keeps only known fields, so nothing removed stays in localStorage.
 */
export function migrateSettings(persisted: unknown): { settings: UserSettings } {
  const old = (persisted as { settings?: Record<string, unknown> } | null)?.settings ?? {};
  const settings = Object.fromEntries(
    Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [key, old[key] ?? fallback])
  ) as unknown as UserSettings;
  if ((settings.colorPalette as string) === 'custom') settings.colorPalette = DEFAULT_SETTINGS.colorPalette;
  return { settings };
}

export function createSettingsSlice(
  set: (fn: (state: { settings: UserSettings }) => Partial<{ settings: UserSettings }>) => void
): SettingsSlice {
  return {
    settings: DEFAULT_SETTINGS,

    updateSettings: (partial) => {
      set((s) => ({ settings: { ...s.settings, ...partial } }));
    },

    setTheme: (mode, palette) => {
      set((s) => ({
        settings: { ...s.settings, themeMode: mode, colorPalette: palette ?? s.settings.colorPalette },
      }));
    },

    setLocale: (locale) => {
      set((s) => ({ settings: { ...s.settings, locale } }));
    },
  };
}
