'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useSettingsActions } from '@/store';
import type { SupportedLocale } from '@/types';

/** Returns a function that opens the current page in another language. */
export function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname(); // excludes the base path, so segment 1 is the locale
  const { setLocale } = useSettingsActions();

  return (next: SupportedLocale) => {
    setLocale(next);
    const segments = pathname.split('/');
    segments[1] = next;
    // Keep the query string: /log?id=… would otherwise open the list
    router.push(segments.join('/') + window.location.search);
  };
}
