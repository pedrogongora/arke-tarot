'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { SpreadDefinition, DrawnCard } from '@/types';
import { useCanvasRenderer, renderSpreadSnapshot, type FanState } from './useCanvasRenderer';
import { useCanvasInteraction } from './useCanvasInteraction';
import { useViewport } from './useViewport';
import { cn } from '@/lib/utils/cn';
import type { DragState } from './drawSpread';
import { boundsOf, contentBounds, placeCard } from './cardGeometry';
import { fitBounds, isOffScreen, type Insets, type Size } from './viewport';

const NARROW_WIDTH = 1024; // the `lg` breakpoint
const CONTROL_GAP = 16;

interface SpreadCanvasProps {
  spread: SpreadDefinition;
  drawnCards: DrawnCard[];
  selectedCardId?: string | null;
  onCardSelect?: (cardId: string | null) => void;
  onCardDrop?: (cardId: string, normalizedX: number, normalizedY: number) => void;
  positionLabels?: Record<string, string>;
  /** Pixels covered by the navbar, card panel and bottom sheet */
  insets: Insets;
  className?: string;
}

/** Insets for fitting: also leaves room for the header pill and the zoom controls. */
function fitInsets(insets: Insets, { width }: Size): Insets {
  return {
    top: insets.top + (width < NARROW_WIDTH ? 112 : 74),
    right: insets.right + 12,
    bottom: insets.bottom + 68,
    left: insets.left + 12,
  };
}

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

export function SpreadCanvas({
  spread,
  drawnCards,
  selectedCardId,
  onCardSelect,
  onCardDrop,
  positionLabels,
  insets,
  className,
}: SpreadCanvasProps) {
  const t = useTranslations('canvas');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const fanRef = useRef<FanState | null>(null);
  const peekRef = useRef<string | null>(null);
  const viewport = useViewport();
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [offScreen, setOffScreen] = useState(false);

  const canvasSize = (): Size => {
    const { width, height } = canvasRef.current!.getBoundingClientRect();
    return { width, height };
  };

  function fit(animate = true) {
    if (!canvasRef.current) return;
    const size = canvasSize();
    if (size.width === 0 || size.height === 0) return;
    const target = fitBounds(contentBounds(spread, drawnCards), size, fitInsets(insets, size));
    viewport.fitZoomRef.current = target.zoom;
    if (animate) {
      viewport.animateTo(target);
    } else {
      viewport.stop();
      viewport.viewportRef.current = target;
    }
  }

  // Lets effects use the current props without running again when they change
  const fitRef = useRef(fit);
  fitRef.current = fit;

  // Fit at the start, when the spread changes and when the screen is resized
  useEffect(() => {
    const observer = new ResizeObserver(() => fitRef.current(false));
    observer.observe(canvasRef.current!);
    return () => observer.disconnect();
  }, [spread.id]);

  // Fit again when the side panel opens or closes. Not for the sheet, which moves too often.
  const fittedRight = useRef(insets.right);
  useEffect(() => {
    if (fittedRight.current === insets.right) return;
    fittedRight.current = insets.right;
    fitRef.current();
  }, [insets.right]);

  // A free reading places new cards at random, possibly outside a zoomed-in view
  const cardCount = useRef(drawnCards.length);
  useEffect(() => {
    const added = drawnCards.length > cardCount.current;
    cardCount.current = drawnCards.length;
    if (!added || !spread.isFreeReading) return;
    const bounds = boundsOf([placeCard(spread, drawnCards[drawnCards.length - 1])])!;
    if (isOffScreen(bounds, viewport.viewportRef.current, canvasSize(), insets)) fitRef.current();
  }, [drawnCards, spread, viewport, insets]);

  useCanvasRenderer({
    canvasRef,
    spread,
    drawnCards,
    selectedCardId,
    dragRef,
    fanRef,
    peekRef,
    viewportRef: viewport.viewportRef,
    positionLabels,
    // React ignores the update unless the value changes
    onFrame: (size) =>
      setOffScreen(isOffScreen(contentBounds(spread, drawnCards), viewport.viewportRef.current, size, insets)),
  });
  useCanvasInteraction({
    canvasRef,
    viewport,
    spread,
    drawnCards,
    onCardSelect,
    onCardDrop,
    onFit: fit,
    dragRef,
    fanRef,
    peekRef,
  });

  function zoomFromCentre(factor: number) {
    const { width, height } = canvasSize();
    viewport.zoomBy(factor, {
      x: (width + insets.left - insets.right) / 2,
      y: (height + insets.top - insets.bottom) / 2,
    });
  }

  async function copyAsPng() {
    try {
      const snapshot = await renderSpreadSnapshot(spread, drawnCards, positionLabels);
      const blob = await new Promise<Blob | null>((res) => snapshot.toBlob(res, 'image/png'));
      if (!blob) throw new Error('toBlob failed');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    setTimeout(() => setCopyState('idle'), 2000);
  }

  const copyLabel = t(copyState === 'copied' ? 'copied' : copyState === 'error' ? 'copyFailed' : 'copyPng');

  return (
    <div className={cn('relative w-full h-full overflow-hidden', className)}>
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-grab touch-none select-none"
        role="img"
        aria-label={t('label')}
      />

      {/* Centred in the uncovered part of the canvas */}
      <div
        className="absolute left-0 flex justify-center pointer-events-none"
        style={{ right: insets.right, bottom: insets.bottom + 76 }}
      >
        <button
          onClick={() => fit()}
          inert={!offScreen}
          className={cn(
            'glass rounded-full px-4 py-2 text-sm font-semibold text-primary transition-all duration-200',
            offScreen ? 'pointer-events-auto' : 'opacity-0 translate-y-4'
          )}
        >
          {t('recenter')}
        </button>
      </div>

      {/* Zoom + copy controls */}
      <div
        className="glass absolute flex items-center gap-0.5 rounded-full p-1 transition-[right,bottom] duration-300"
        style={{ right: insets.right + 12, bottom: insets.bottom + CONTROL_GAP }}
      >
        {[
          { label: '+', title: t('zoomIn'), onClick: () => zoomFromCentre(1.25) },
          { label: '−', title: t('zoomOut'), onClick: () => zoomFromCentre(0.8) },
          { label: '↺', title: t('fit'), onClick: () => fit() },
        ].map(({ label, title, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            title={title}
            aria-label={title}
            className="w-10 h-10 flex items-center justify-center rounded-full text-lg font-medium text-muted hover:text-foreground hover:bg-primary/15 transition-colors"
          >
            {label}
          </button>
        ))}
        <span className="w-px h-4 bg-border/60 mx-0.5" />
        <button
          onClick={copyAsPng}
          title={copyLabel}
          aria-label={copyLabel}
          className={cn(
            'w-10 h-10 flex items-center justify-center rounded-full text-sm transition-colors',
            copyState === 'copied' && 'text-green-400',
            copyState === 'error' && 'text-red-400',
            copyState === 'idle' && 'text-muted hover:text-foreground hover:bg-primary/15',
          )}
        >
          {copyState === 'copied' ? '✓' : <CopyIcon />}
        </button>
      </div>
    </div>
  );
}
