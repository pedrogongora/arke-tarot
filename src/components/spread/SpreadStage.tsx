'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { DrawnCard, SpreadDefinition } from '@/types';
import { SpreadCanvas } from '@/components/canvas/SpreadCanvas';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { DESKTOP_QUERY, useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { useWindowHeight } from '@/lib/hooks/useWindowHeight';
import { sheetHeight, type SheetSnap } from '@/lib/utils/sheetSnap';
import { CARD_PANEL_INSET, CardPanel } from './CardPanel';
import { HeaderPill } from './HeaderPill';

const NAVBAR_HEIGHT = 56;

interface SpreadStageProps {
  /** Without it there is no canvas, only the floating UI */
  spread?: SpreadDefinition;
  drawnCards: DrawnCard[];
  selectedCardId: string | null;
  onCardSelect: (cardId: string | null) => void;
  onCardDrop?: (cardId: string, normalizedX: number, normalizedY: number) => void;
  title: string;
  beforeTitle?: React.ReactNode;
  afterTitle?: React.ReactNode;
  /** Body of the header pill */
  header: React.ReactNode;
  headerCollapsedOnMobile?: boolean;
  panelTitle: string;
  /** Pinned below the card panel; at the end of the scrolling content in the mobile sheet */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Full-screen spread with everything else floating above it. Shared by active and saved readings. */
export function SpreadStage({
  spread,
  drawnCards,
  selectedCardId,
  onCardSelect,
  onCardDrop,
  title,
  beforeTitle,
  afterTitle,
  header,
  headerCollapsedOnMobile = false,
  panelTitle,
  footer,
  children,
}: SpreadStageProps) {
  const t = useTranslations();
  const tView = useTranslations('spreadView');
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const windowHeight = useWindowHeight();
  const [headerChoice, setHeaderChoice] = useState<boolean | null>(null); // null until toggled
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [snap, setSnap] = useState<SheetSnap>('peek');

  const headerCollapsed = headerChoice ?? (headerCollapsedOnMobile && !isDesktop);

  // A full sheet hides the canvas, so the controls stay where they are at half
  const right = isDesktop && !panelCollapsed ? CARD_PANEL_INSET : 0;
  const bottom = isDesktop ? 0 : sheetHeight(snap === 'full' ? 'half' : snap, windowHeight);
  const insets = useMemo(() => ({ top: NAVBAR_HEIGHT, right, bottom, left: 0 }), [right, bottom]);

  const positionLabels = useMemo(
    () =>
      Object.fromEntries(
        (spread?.positions ?? []).map((pos) => [pos.id, t(pos.labelKey as Parameters<typeof t>[0])])
      ),
    [spread, t]
  );

  const handleCanvasSelect = (cardId: string | null) => {
    onCardSelect(cardId);
    if (!cardId) return;
    setPanelCollapsed(false);
    setSnap('half');
  };

  const peekCard = drawnCards.find((dc) => dc.card.id === selectedCardId) ?? drawnCards.at(-1);

  return (
    <div className="fixed inset-0 overflow-hidden canvas-bg-texture">
      {spread && (
        <SpreadCanvas
          spread={spread}
          drawnCards={drawnCards}
          selectedCardId={selectedCardId}
          onCardSelect={handleCanvasSelect}
          onCardDrop={onCardDrop}
          positionLabels={positionLabels}
          insets={insets}
        />
      )}

      <HeaderPill
        title={title}
        before={beforeTitle}
        after={afterTitle}
        collapsed={headerCollapsed}
        onToggle={() => setHeaderChoice(!headerCollapsed)}
        className="absolute top-[68px] left-3"
      >
        {header}
      </HeaderPill>

      {/* Only one is mounted, because the card rows have element IDs */}
      {isDesktop ? (
        <CardPanel
          title={panelTitle}
          count={drawnCards.length}
          collapsed={panelCollapsed}
          onToggle={() => setPanelCollapsed((v) => !v)}
          footer={footer}
        >
          {children}
        </CardPanel>
      ) : (
        <BottomSheet
          snap={snap}
          onSnapChange={setSnap}
          title={peekCard ? t(peekCard.card.nameKey as Parameters<typeof t>[0]) : tView('noCards')}
          hint={peekCard && tView('cardCount', { count: drawnCards.length })}
          className="lg:hidden"
        >
          {children}
          {footer && <div className="border-t border-border/60">{footer}</div>}
        </BottomSheet>
      )}
    </div>
  );
}
