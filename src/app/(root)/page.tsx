'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { useSettingsStore } from '@/store';
import type { SupportedLocale } from '@/types';

function detectLocale(): SupportedLocale {
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const lang of langs) {
    const base = lang.split('-')[0].toLowerCase() as SupportedLocale;
    if (routing.locales.includes(base)) return base;
  }
  return routing.defaultLocale;
}

export default function RootPage() {
  const router = useRouter();
  useEffect(() => {
    // The language chosen in the app, if any, comes before the browser's
    const { locale } = useSettingsStore.getState().settings;
    router.replace(`/${locale ?? detectLocale()}`);
  }, [router]);
  return null;
}
