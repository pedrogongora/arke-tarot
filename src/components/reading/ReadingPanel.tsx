'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import type { DrawnCard, SpreadDefinition } from '@/types';
import { CardDetail } from '@/components/card/CardDetail';
import { cn } from '@/lib/utils/cn';

interface ReadingPanelProps {
  spread?: SpreadDefinition;
  drawnCards: DrawnCard[];
  selectedCardId?: string | null;
  onCardSelect?: (id: string | null) => void;
  className?: string;
}

/** Scrolls a card's row to the top of the panel or sheet that holds it. */
export function scrollToCard(cardId: string) {
  // Not scrollIntoView: it would also try to move the panel while it slides in from off-screen
  const row = document.getElementById(`panel-card-${cardId}`);
  const body = row?.closest('[data-scroll-body]');
  if (!row || !body) return;
  const top = body.scrollTop + row.getBoundingClientRect().top - body.getBoundingClientRect().top;
  body.scrollTo({ top, behavior: 'smooth' });
}

export function ReadingPanel({ spread, drawnCards, selectedCardId, onCardSelect, className }: ReadingPanelProps) {
  const t = useTranslations('reading');
  const tAll = useTranslations();

  useEffect(() => {
    if (selectedCardId) scrollToCard(selectedCardId);
  }, [selectedCardId]);

  return (
    <div className={cn('flex flex-col divide-y divide-border/60', className)}>
      {/* Spread description */}
      {spread && (
        <div className="px-4 py-3 bg-surface/40">
          <p className="text-xs text-muted leading-relaxed">
            {tAll(spread.descriptionKey as Parameters<typeof tAll>[0])}
          </p>
        </div>
      )}

      {drawnCards.length === 0 && (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center text-muted">
          <span className="text-3xl mb-3 text-accent">✦</span>
          <p className="text-sm">{t('drawToBegin')}</p>
        </div>
      )}

      {drawnCards.map((dc) => {
        const isSelected = selectedCardId === dc.card.id;
        return (
          <div
            key={dc.card.id}
            id={`panel-card-${dc.card.id}`}
            role="button"
            tabIndex={0}
            onClick={() => onCardSelect?.(isSelected ? null : dc.card.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onCardSelect?.(isSelected ? null : dc.card.id); }}
            className={cn(
              'text-left w-full transition-colors cursor-pointer',
              isSelected ? 'bg-primary/15 ring-2 ring-inset ring-primary/50 border-l-2 border-primary' : 'hover:bg-surface/50'
            )}
          >
            <CardDetail drawnCard={dc} compact={!isSelected} />
          </div>
        );
      })}
    </div>
  );
}
