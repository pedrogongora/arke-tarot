'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { notFound } from 'next/navigation';
import { getSpread } from '@/data/spreads';
import { SpreadStage } from '@/components/spread/SpreadStage';
import { ReadingPanel, scrollToCard } from '@/components/reading/ReadingPanel';
import { ReadingNotes } from '@/components/reading/ReadingNotes';
import { ReadingActions } from '@/components/reading/ReadingActions';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useReadingStore, useSettings } from '@/store';
import { cn } from '@/lib/utils/cn';
import { drawForSpread, drawSingleCard } from '@/lib/utils/deck';

interface SpreadReadingViewProps {
  spreadId: string;
}

export function SpreadReadingView({ spreadId }: SpreadReadingViewProps) {
  const spread = getSpread(spreadId);

  if (!spread) notFound();

  const t = useTranslations('reading');
  const tAll = useTranslations();
  const tView = useTranslations('spreadView');
  const settings = useSettings();
  const initReading = useReadingStore((s) => s.initReading);
  const addDrawnCard = useReadingStore((s) => s.addDrawnCard);
  const updateCardPosition = useReadingStore((s) => s.updateCardPosition);
  const activeReading = useReadingStore((s) => s.activeReading);
  const isCurrentReading = activeReading?.spreadId === spreadId;
  const drawnCards = isCurrentReading ? activeReading.drawnCards : [];
  const lastDrawnId = drawnCards.at(-1)?.card.id;

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const [showAddCardDialog, setShowAddCardDialog] = useState(false);
  const [pendingLabel, setPendingLabel] = useState('');
  const labelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showAddCardDialog) labelInputRef.current?.focus();
  }, [showAddCardDialog]);

  useEffect(() => {
    if (!isCurrentReading) initReading(spread);
  }, [isCurrentReading, initReading, spread]);

  // Always derived from the stored reading, which outlives this component
  const drawRemaining = () =>
    drawForSpread(spread.positions, drawnCards, settings.reversalEnabled, settings.reversalChance);

  const handleDrawNext = () => drawRemaining().slice(0, 1).forEach(addDrawnCard);

  const handleDrawAll = () => drawRemaining().forEach(addDrawnCard);

  const addFreeReadingCard = () => {
    if (!spread.isFreeReading) return;
    const label = pendingLabel.trim() || t('freeReading.addCard');
    const newCard = drawSingleCard(drawnCards, settings.reversalEnabled, settings.reversalChance);
    addDrawnCard({ ...newCard, userLabel: label });
    setPendingLabel('');
  };

  const handleAddFreeReadingCard = () => {
    addFreeReadingCard();
    setShowAddCardDialog(false);
  };

  const handleLabelInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    if (!spread.isFreeReading || drawnCards.length >= (spread.maxCards ?? 78)) return;
    addFreeReadingCard();
    if (drawnCards.length + 1 >= (spread.maxCards ?? 78)) {
      setShowAddCardDialog(false);
    } else {
      labelInputRef.current?.focus();
    }
  };

  useEffect(() => {
    if (lastDrawnId) scrollToCard(lastDrawnId);
  }, [lastDrawnId]);

  const total = spread.isFreeReading ? (spread.maxCards ?? 78) : spread.positions.length;
  const allDrawn = drawnCards.length >= total;

  return (
    <>
      <SpreadStage
        spread={spread}
        drawnCards={drawnCards}
        selectedCardId={selectedCardId}
        onCardSelect={setSelectedCardId}
        onCardDrop={updateCardPosition}
        title={tAll(spread.nameKey as Parameters<typeof tAll>[0])}
        afterTitle={
          !spread.isFreeReading && (
            <span className="flex gap-1" aria-hidden="true">
              {spread.positions.map((pos, i) => (
                <span
                  key={pos.id}
                  className={cn(
                    'w-[7px] h-[7px] rounded-full transition-colors duration-300',
                    i < drawnCards.length ? 'bg-accent' : 'bg-muted/40'
                  )}
                />
              ))}
            </span>
          )
        }
        header={
          <>
            <p className="text-xs text-muted mt-0.5 tabular-nums">
              {tView('progress', { drawn: drawnCards.length, total })}
            </p>
            {spread.isFreeReading && drawnCards.length === 0 && (
              <p className="text-xs text-muted mt-1">{t('freeReading.instructions')}</p>
            )}
            {!allDrawn && (
              <div className="flex gap-2 mt-2">
                {spread.isFreeReading ? (
                  <Button onClick={() => setShowAddCardDialog(true)} size="sm">
                    {t('freeReading.addCard')}
                  </Button>
                ) : (
                  <>
                    <Button onClick={handleDrawNext} size="sm" variant="secondary">
                      {t('draw')}
                    </Button>
                    <Button onClick={handleDrawAll} size="sm">
                      {t('drawAll')}
                    </Button>
                  </>
                )}
              </div>
            )}
          </>
        }
        panelTitle={tView('cards')}
        footer={
          <>
            <ReadingNotes className="px-4 pt-2.5 pb-1.5" />
            <ReadingActions />
          </>
        }
      >
        <ReadingPanel
          spread={spread}
          drawnCards={drawnCards}
          selectedCardId={selectedCardId}
          onCardSelect={setSelectedCardId}
        />
      </SpreadStage>

      <Modal
        open={showAddCardDialog}
        onClose={() => { setShowAddCardDialog(false); setPendingLabel(''); }}
        title={t('freeReading.labelDialog.title')}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">{t('freeReading.labelDialog.prompt')}</p>
          <input
            ref={labelInputRef}
            type="text"
            value={pendingLabel}
            onChange={(e) => setPendingLabel(e.target.value)}
            onKeyDown={handleLabelInputKeyDown}
            placeholder={t('freeReading.labelDialog.placeholder')}
            className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface text-foreground placeholder:text-muted focus:outline-none focus:border-primary"
            maxLength={60}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => { setShowAddCardDialog(false); setPendingLabel(''); }}
            >
              {t('freeReading.labelDialog.cancel')}
            </Button>
            <Button size="sm" onClick={handleAddFreeReadingCard}>
              {t('freeReading.labelDialog.confirm')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
