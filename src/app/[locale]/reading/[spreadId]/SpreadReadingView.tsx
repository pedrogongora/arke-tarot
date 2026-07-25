'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { notFound } from 'next/navigation';
import { getSpread } from '@/data/spreads';
import { SpreadCanvas } from '@/components/canvas/SpreadCanvas';
import { ReadingPanel } from '@/components/reading/ReadingPanel';
import { ReadingNotes } from '@/components/reading/ReadingNotes';
import { ReadingActions } from '@/components/reading/ReadingActions';
import { InterpretationBlock } from '@/components/reading/InterpretationBlock';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useReadingStore, useSettings } from '@/store';
import { drawForSpread, drawSingleCard } from '@/lib/utils/deck';

interface SpreadReadingViewProps {
  spreadId: string;
}

export function SpreadReadingView({ spreadId }: SpreadReadingViewProps) {
  const spread = getSpread(spreadId);

  if (!spread) notFound();

  const t = useTranslations('reading');
  const tAll = useTranslations();
  const settings = useSettings();
  const initReading = useReadingStore((s) => s.initReading);
  const addDrawnCard = useReadingStore((s) => s.addDrawnCard);
  const updateCardPosition = useReadingStore((s) => s.updateCardPosition);
  const activeReading = useReadingStore((s) => s.activeReading);

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [pendingCards, setPendingCards] = useState<ReturnType<typeof drawForSpread> | null>(null);
  const [drawnCount, setDrawnCount] = useState(0);

  const [showAddCardDialog, setShowAddCardDialog] = useState(false);
  const [pendingLabel, setPendingLabel] = useState('');
  const labelInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showAddCardDialog) labelInputRef.current?.focus();
  }, [showAddCardDialog]);

  useEffect(() => {
    if (!activeReading || activeReading.spreadId !== spreadId) {
      initReading(spread!);
      setPendingCards(null);
      setDrawnCount(0);
    }
  }, [spreadId]);

  const getOrCreatePendingCards = () => {
    if (pendingCards) return pendingCards;
    const cards = drawForSpread(spread!.positions, settings.reversalEnabled, settings.reversalChance);
    setPendingCards(cards);
    return cards;
  };

  const handleDrawNext = () => {
    if (!spread || drawnCount >= spread.positions.length) return;
    const cards = getOrCreatePendingCards();
    addDrawnCard(cards[drawnCount]);
    setDrawnCount((n) => n + 1);
  };

  const handleDrawAll = () => {
    if (!spread || drawnCount >= spread.positions.length) return;
    const cards = getOrCreatePendingCards();
    cards.slice(drawnCount).forEach((dc) => addDrawnCard(dc));
    setDrawnCount(spread.positions.length);
  };

  const addFreeReadingCard = () => {
    if (!spread?.isFreeReading) return;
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
    if (!spread?.isFreeReading || drawnCards.length >= (spread.maxCards ?? 78)) return;
    addFreeReadingCard();
    if (drawnCards.length + 1 >= (spread.maxCards ?? 78)) {
      setShowAddCardDialog(false);
    } else {
      labelInputRef.current?.focus();
    }
  };

  const handleCardDrop = (cardId: string, normalizedX: number, normalizedY: number) => {
    updateCardPosition(cardId, normalizedX, normalizedY);
  };

  const drawnCards = activeReading?.drawnCards ?? [];

  useEffect(() => {
    if (drawnCards.length === 0) return;
    const last = drawnCards[drawnCards.length - 1];
    document.getElementById(`panel-card-${last.card.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [drawnCards.length]);

  const positionLabels = Object.fromEntries(
    spread.positions.map((pos) => [pos.id, tAll(pos.labelKey as Parameters<typeof tAll>[0])])
  );

  const allDrawn = spread.isFreeReading
    ? drawnCards.length >= (spread.maxCards ?? 78)
    : drawnCount >= (spread?.positions.length ?? 0);

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] lg:flex-row">

      <div className="flex-shrink-0 h-[44vh] lg:h-auto lg:flex-1 flex flex-col min-h-0">
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-border">
          <h1 className="text-sm lg:text-base font-semibold text-foreground">
            {tAll(spread.nameKey as Parameters<typeof tAll>[0])}
          </h1>

          {!allDrawn && !spread.isFreeReading && (
            <div className="flex items-center gap-2">
              <Button onClick={handleDrawNext} size="sm" variant="secondary">
                {t('draw')}
              </Button>
              <Button onClick={handleDrawAll} size="sm">
                {t('drawAll')}
              </Button>
            </div>
          )}

          {spread.isFreeReading && (
            <div className="flex items-center gap-2">
              {drawnCards.length > 0 && (
                <span className="text-xs text-muted tabular-nums">
                  {drawnCards.length} / {spread.maxCards ?? 78}
                </span>
              )}
              <Button
                onClick={() => setShowAddCardDialog(true)}
                disabled={allDrawn}
                size="sm"
              >
                {t('freeReading.addCard')}
              </Button>
            </div>
          )}
        </div>

        {spread.isFreeReading && drawnCards.length === 0 && (
          <p className="flex-shrink-0 px-4 py-2 text-xs text-muted text-center border-b border-border">
            {t('freeReading.instructions')}
          </p>
        )}

        {!spread.isFreeReading && (
          <div className="flex-shrink-0 h-1.5 bg-border/30">
            <div
              className="h-full bg-accent transition-all duration-500 ease-out"
              style={{ width: `${(drawnCount / spread.positions.length) * 100}%` }}
            />
          </div>
        )}

        <div className="flex-1 min-h-0 p-3 lg:p-4">
          <SpreadCanvas
            spread={spread}
            drawnCards={drawnCards}
            onCardSelect={setSelectedCardId}
            onCardDrop={handleCardDrop}
            positionLabels={positionLabels}
            className="rounded-xl border border-border bg-surface/30 canvas-bg-texture"
          />
        </div>
      </div>

      <div className="flex-1 min-h-0 lg:flex-none lg:w-80 xl:w-96 flex flex-col border-t lg:border-t-0 lg:border-l border-border">

        <div className="flex-1 min-h-0 overflow-y-auto">
          <ReadingPanel
            spread={spread}
            drawnCards={drawnCards}
            selectedCardId={selectedCardId}
            onCardSelect={setSelectedCardId}
          />
          <InterpretationBlock />
        </div>

        <div className="flex-shrink-0 border-t border-border">
          <ReadingNotes className="px-4 pt-2.5 pb-1.5" />
          <ReadingActions />
        </div>
      </div>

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
    </div>
  );
}
