'use client';

import { useTranslations } from 'next-intl';
import { ChevronIcon } from '@/components/ui/ChevronIcon';
import { cn } from '@/lib/utils/cn';

/** Width of the panel plus its margin: what it covers of the canvas */
export const CARD_PANEL_INSET = 372;

interface CardPanelProps {
  title: string;
  count: number;
  collapsed: boolean;
  onToggle: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** The desktop side panel. Collapsed, it leaves a tab on the screen edge. */
export function CardPanel({ title, count, collapsed, onToggle, footer, children }: CardPanelProps) {
  const t = useTranslations('spreadView');

  return (
    <>
      <aside
        inert={collapsed}
        className={cn(
          'glass absolute top-[68px] right-3 bottom-4 w-[360px] rounded-2xl flex flex-col overflow-hidden',
          'transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none',
          collapsed && 'translate-x-[calc(100%+24px)] opacity-0'
        )}
      >
        <div className="flex-none flex items-center justify-between pl-4 pr-2.5 py-2 border-b border-border/60">
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
          <button
            onClick={onToggle}
            title={t('collapsePanel')}
            aria-label={t('collapsePanel')}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted hover:text-foreground hover:bg-primary/15 transition-colors"
          >
            <ChevronIcon direction="right" />
          </button>
        </div>
        <div data-scroll-body className="flex-1 min-h-0 overflow-y-auto">{children}</div>
        {footer && <div className="flex-none border-t border-border/60">{footer}</div>}
      </aside>

      <button
        onClick={onToggle}
        inert={!collapsed}
        title={t('expandPanel')}
        aria-label={t('expandPanel')}
        className={cn(
          'glass absolute top-1/2 right-0 -translate-y-1/2 rounded-l-xl border-r-0 px-2.5 py-3.5',
          'flex flex-col items-center gap-1.5 text-primary',
          'transition-[translate] duration-300 ease-out motion-reduce:transition-none',
          !collapsed && 'translate-x-full'
        )}
      >
        <ChevronIcon direction="left" />
        <span className="min-w-[22px] h-[22px] px-1 flex items-center justify-center rounded-full bg-primary text-background text-[11px] font-bold tabular-nums">
          {count}
        </span>
      </button>
    </>
  );
}
