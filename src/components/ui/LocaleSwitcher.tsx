'use client';

import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils/cn';
import { useSwitchLocale } from '@/lib/hooks/useSwitchLocale';
import type { SupportedLocale } from '@/types';

export function LocaleSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const switchLocale = useSwitchLocale();

  return (
    <div className={cn('flex gap-1', className)}>
      {(['en', 'es'] as SupportedLocale[]).map((loc) => (
        <button
          key={loc}
          onClick={() => switchLocale(loc)}
          className={cn(
            'px-2 py-1 text-xs font-medium rounded transition-colors uppercase',
            locale === loc
              ? 'bg-primary text-background'
              : 'text-muted hover:text-foreground'
          )}
          aria-current={locale === loc ? 'true' : undefined}
        >
          {loc}
        </button>
      ))}
    </div>
  );
}
