'use client';

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { SpreadDefinition, DrawnCard } from '@/types';
import { getCanvasColors } from './canvasColors';
import { loadCardImage } from './cardImageCache';
import { contentBounds, type FanPlaces } from './cardGeometry';
import { drawSpread, type DragState } from './drawSpread';
import type { Size, Viewport } from './viewport';

const DEAL_DURATION_MS = 700;
const DEAL_STAGGER_MS = 150;
const FAN_DURATION_MS = 220;
const SNAPSHOT_SCALE = 4; // pixels per world unit: close to the full resolution of the card images
const SNAPSHOT_MAX_SIDE = 8000;
const SNAPSHOT_PADDING = 40; // world units

/** A pile spread out for picking a card. View-only: stored positions do not change. */
export interface FanState {
  places: FanPlaces;
  openedAt: number;
  /** Set when closing starts */
  closedAt: number | null;
}

interface UseCanvasRendererOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  spread: SpreadDefinition;
  drawnCards: DrawnCard[];
  selectedCardId?: string | null;
  dragRef: RefObject<DragState | null>;
  fanRef: RefObject<FanState | null>;
  peekRef: RefObject<string | null>;
  viewportRef: RefObject<Viewport>;
  positionLabels?: Record<string, string>;
  /** Called after each frame. Must be cheap. */
  onFrame?: (size: Size) => void;
}

/** Renders the full spread to an offscreen canvas, cropped to its cards whatever the current pan
 *  and zoom. No animation, selection or fan: every card is in its final place. */
export async function renderSpreadSnapshot(
  spread: SpreadDefinition,
  drawnCards: DrawnCard[],
  positionLabels: Record<string, string> | undefined,
): Promise<HTMLCanvasElement> {
  await Promise.all(drawnCards.map((dc) => loadCardImage(dc.card.id)));
  const bounds = contentBounds(spread, drawnCards);
  const width = bounds.maxX - bounds.minX + SNAPSHOT_PADDING * 2;
  const height = bounds.maxY - bounds.minY + SNAPSHOT_PADDING * 2;
  const scale = Math.min(SNAPSHOT_SCALE, SNAPSHOT_MAX_SIDE / Math.max(width, height));
  const colors = getCanvasColors();

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.translate(SNAPSHOT_PADDING - bounds.minX, SNAPSHOT_PADDING - bounds.minY);
  drawSpread(ctx, { spread, drawnCards, positionLabels, colors });
  return canvas;
}

/** How far open a fan is, 0–1. Closing resumes from wherever opening had got to. */
function fanOpenness({ openedAt, closedAt }: FanState, now: number): number {
  const opened = Math.min(((closedAt ?? now) - openedAt) / FAN_DURATION_MS, 1);
  const t = closedAt == null ? opened : opened - (now - closedAt) / FAN_DURATION_MS;
  return 1 - Math.pow(1 - Math.max(t, 0), 3);
}

export function useCanvasRenderer({ canvasRef, spread, drawnCards, selectedCardId, dragRef, fanRef, peekRef, viewportRef, positionLabels, onFrame }: UseCanvasRendererOptions) {
  // cardId → scheduled start timestamp (may be in the future for staggered cards)
  const animStartTimesRef = useRef<Map<string, number>>(new Map());

  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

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
      if (!canvas || !ctx) return;

      // HiDPI: size the backing store in device pixels, draw in CSS pixels
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();
      const pixelW = Math.floor(width * dpr);
      const pixelH = Math.floor(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      const { zoom, panX, panY } = viewportRef.current;
      const t = performance.now();
      const fan = fanRef.current;
      const openness = fan ? fanOpenness(fan, t) : 0;
      if (fan?.closedAt != null && openness === 0) fanRef.current = null;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(panX, panY);
      ctx.scale(zoom, zoom);
      drawSpread(ctx, {
        spread,
        drawnCards,
        positionLabels,
        colors: getCanvasColors(),
        selectedCardId,
        drag: dragRef.current,
        fan: fanRef.current && { places: fanRef.current.places, openness },
        peekCardId: peekRef.current,
        progressOf: (id) => Math.min(Math.max((t - (startTimes.get(id) ?? 0)) / DEAL_DURATION_MS, 0), 1),
      });
      onFrameRef.current?.({ width, height });
    }

    frame = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(frame);
  }, [canvasRef, spread, drawnCards, selectedCardId, positionLabels, dragRef, fanRef, peekRef, viewportRef]);
}
