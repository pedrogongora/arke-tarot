'use client';

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { SpreadDefinition, DrawnCard } from '@/types';
import { getCanvasColors } from './canvasColors';
import { loadCardImage } from './cardImageCache';
import { drawSpread, type DragState } from './drawSpread';

const DEAL_DURATION_MS = 700;
const DEAL_STAGGER_MS = 150;

export interface Viewport {
  zoom: number;
  panX: number;
  panY: number;
}

interface UseCanvasRendererOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  spread: SpreadDefinition | null;
  drawnCards: DrawnCard[];
  selectedCardId?: string | null;
  dragRef?: RefObject<DragState | null>;
  viewportRef?: RefObject<Viewport>;
  positionLabels?: Record<string, string>;
}

/** Renders the full spread to an offscreen canvas at the given pixel dimensions.
 *  No viewport transform — all positions are visible regardless of current pan/zoom.
 *  No animation — all cards render at full opacity. */
export async function renderSpreadSnapshot(
  spread: SpreadDefinition,
  drawnCards: DrawnCard[],
  positionLabels: Record<string, string> | undefined,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  await Promise.all(drawnCards.map((dc) => loadCardImage(dc.card.id)));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  drawSpread(canvas.getContext('2d')!, { spread, drawnCards, positionLabels, width, height, colors: getCanvasColors() });
  return canvas;
}

export function useCanvasRenderer({ canvasRef, spread, drawnCards, selectedCardId, dragRef, viewportRef, positionLabels }: UseCanvasRendererOptions) {
  // cardId → scheduled start timestamp (may be in the future for staggered cards)
  const animStartTimesRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !spread) return;

    // Register new cards with staggered start times
    const startTimes = animStartTimesRef.current;
    const now = performance.now();
    drawnCards.forEach((dc, i) => {
      if (!startTimes.has(dc.card.id)) startTimes.set(dc.card.id, now + i * DEAL_STAGGER_MS);
    });

    // Remove entries for cards that are no longer present
    const cardIds = new Set(drawnCards.map((dc) => dc.card.id));
    for (const id of startTimes.keys()) {
      if (!cardIds.has(id)) startTimes.delete(id);
    }

    let frame = 0;

    // Always keeps looping, so zoom and pan take effect immediately
    function renderFrame() {
      frame = requestAnimationFrame(renderFrame);
      if (!canvas || !ctx || !spread) return;

      // HiDPI: size the backing store in device pixels, draw in CSS pixels
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();
      const pixelW = Math.floor(width * dpr);
      const pixelH = Math.floor(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      const { zoom, panX, panY } = viewportRef?.current ?? { zoom: 1, panX: 0, panY: 0 };
      const t = performance.now();

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(panX, panY);
      ctx.scale(zoom, zoom);
      drawSpread(ctx, {
        spread,
        drawnCards,
        positionLabels,
        width,
        height,
        colors: getCanvasColors(),
        selectedCardId,
        drag: dragRef?.current,
        progressOf: (id) => Math.min(Math.max((t - (startTimes.get(id) ?? 0)) / DEAL_DURATION_MS, 0), 1),
      });
    }

    frame = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(frame);
  }, [canvasRef, spread, drawnCards, selectedCardId, positionLabels, dragRef, viewportRef]);
}
