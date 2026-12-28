'use client';

import { useLayoutEffect } from 'react';
import { useResolvedTheme } from '@/lib/hooks/useResolvedTheme';
import { applyTheme, resolveTheme, SYSTEM_DARK_QUERY } from '@/lib/theme';
import { useSettings, useSettingsStore } from '@/store';

/**
 * Applies the theme to <html> when settings or the operating system change, and on mount, because
 * changing language remounts <html> and resets its attributes.
 */
export function ThemeSync() {
  const theme = useResolvedTheme();
  const { colorPalette } = useSettings();

  useLayoutEffect(() => {
    // Read the store directly: during hydration the hooks still return the defaults, which would flash
    const { settings } = useSettingsStore.getState();
    const systemIsDark = window.matchMedia(SYSTEM_DARK_QUERY).matches;
    applyTheme(resolveTheme(settings.themeMode, systemIsDark), settings.colorPalette);
  }, [theme, colorPalette]);

  return null;
}
