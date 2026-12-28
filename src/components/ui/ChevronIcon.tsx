import { cn } from '@/lib/utils/cn';

const ROTATION = { down: '', up: 'rotate-180', left: 'rotate-90', right: '-rotate-90' };

export function ChevronIcon({ direction = 'down', className }: { direction?: keyof typeof ROTATION; className?: string }) {
  return (
    <svg
      className={cn('w-4 h-4 flex-shrink-0 transition-transform', ROTATION[direction], className)}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
