'use client';

import { useLayoutEffect } from 'react';
import { useSettingsStore } from '@/store';
import { applyThemeToDom } from '@/store/settingsSlice';

/** Changing language remounts <html>, which resets its attributes. Restores the theme before paint. */
export function ThemeSync() {
  useLayoutEffect(() => {
    const { themeMode, colorPalette } = useSettingsStore.getState().settings;
    applyThemeToDom(themeMode, colorPalette);
  }, []);
  return null;
}
