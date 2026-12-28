'use client';

import { useSyncExternalStore } from 'react';
import { resolveTheme, SYSTEM_DARK_QUERY, type ResolvedTheme } from '@/lib/theme';
import { useSettings } from '@/store';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(SYSTEM_DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** The theme on screen. In `system` mode it follows the operating system as it changes. */
export function useResolvedTheme(): ResolvedTheme {
  const { themeMode } = useSettings();
  const systemIsDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(SYSTEM_DARK_QUERY).matches,
    () => true
  );
  return resolveTheme(themeMode, systemIsDark);
}
