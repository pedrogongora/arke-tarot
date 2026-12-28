'use client';

import { useTranslations } from 'next-intl';
import { ChevronIcon } from '@/components/ui/ChevronIcon';
import { cn } from '@/lib/utils/cn';

interface HeaderPillProps {
  title: string;
  /** Shown before the title, even when collapsed */
  before?: React.ReactNode;
  /** Shown after the title, even when collapsed */
  after?: React.ReactNode;
  collapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  className?: string;
}

export function HeaderPill({ title, before, after, collapsed, onToggle, children, className }: HeaderPillProps) {
  const t = useTranslations('spreadView');
  const label = t(collapsed ? 'expandHeader' : 'collapseHeader');

  return (
    <div className={cn('glass rounded-2xl px-3.5 py-2.5 max-w-[min(420px,calc(100%-24px))]', className)}>
      <div className="flex items-center gap-2.5">
        {before}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <h1 className="text-sm font-bold text-foreground">{title}</h1>
          {after}
        </div>
        <button
          onClick={onToggle}
          title={label}
          aria-label={label}
          aria-expanded={!collapsed}
          className="ml-auto flex-none w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-foreground hover:bg-primary/15 transition-colors"
        >
          <ChevronIcon direction={collapsed ? 'down' : 'up'} />
        </button>
      </div>
      {!collapsed && children}
    </div>
  );
}
