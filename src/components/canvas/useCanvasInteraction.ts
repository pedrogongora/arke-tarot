'use client';

import { useEffect, useRef, type RefObject } from 'react';
import type { DrawnCard, SpreadDefinition } from '@/types';
import { cardsAt, fanLayout, placeCard, WORLD, type Point } from './cardGeometry';
import type { DragState } from './drawSpread';
import type { FanState } from './useCanvasRenderer';
import type { ViewportControls } from './useViewport';
import { clampZoom, rubberBand, toWorld, zoomAt, type Viewport } from './viewport';

const SLOP_PX = 8;
const HOLD_MS = 300;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 40;
const FLING_START_SPEED = 0.2; // px per ms
const FLING_STALE_MS = 60; // a finger that rested before lifting does not fling
const ZOOMED_IN = 1.15; // times the fit zoom; past this a double-tap returns to the fit

interface UseCanvasInteractionOptions {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  viewport: ViewportControls;
  spread: SpreadDefinition;
  drawnCards: DrawnCard[];
  onCardSelect?: (cardId: string | null) => void;
  onCardDrop?: (cardId: string, normalizedX: number, normalizedY: number) => void;
  onFit: () => void;
  dragRef: RefObject<DragState | null>;
  fanRef: RefObject<FanState | null>;
  peekRef: RefObject<string | null>;
}

interface OneFinger {
  pointerId: number;
  start: Point;
  isMouse: boolean;
}

type Gesture =
  | { kind: 'idle' }
  /** Pointer down, not yet known to be a tap, a pan or a card drag */
  | (OneFinger & { kind: 'press'; hits: string[]; origin: Viewport; held: boolean })
  | (OneFinger & { kind: 'pan'; origin: Viewport; last: Point; lastT: number; vx: number; vy: number })
  | (OneFinger & { kind: 'card-drag'; cardId: string; grab: Point })
  | { kind: 'pinch'; dist: number; mid: Point; origin: Viewport };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Mouse and touch gestures on the canvas. The full gesture table is in docs/design/README.md. */
export function useCanvasInteraction(options: UseCanvasInteractionOptions) {
  // Read through a ref so the listeners stay attached, and gestures survive, when props change
  const latest = useRef(options);
  latest.current = options;

  const { canvasRef, viewport, dragRef, fanRef, peekRef } = options;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { viewportRef } = viewport;

    const pointers = new Map<number, Point>();
    let gesture: Gesture = { kind: 'idle' };
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let lastTap = { t: -Infinity, at: { x: 0, y: 0 } };

    function pointOf(e: MouseEvent): Point {
      const rect = canvas!.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    const openFan = () => (fanRef.current?.closedAt == null ? fanRef.current : null);

    function hitsAt(screen: Point) {
      const { spread, drawnCards } = latest.current;
      return cardsAt(spread, drawnCards, toWorld(screen, viewportRef.current), openFan()?.places);
    }

    function closeFan() {
      const fan = openFan();
      if (fan) fan.closedAt = performance.now();
    }

    /** Drops the current gesture without selecting, dropping or flinging anything. */
    function cancelGesture() {
      clearTimeout(holdTimer);
      dragRef.current = null;
      peekRef.current = null;
      gesture = { kind: 'idle' };
      canvas!.style.cursor = '';
    }

    function startPinch() {
      cancelGesture();
      const [a, b] = [...pointers.values()];
      gesture = {
        kind: 'pinch',
        dist: Math.max(distance(a, b), 1),
        mid: midpoint(a, b),
        origin: viewportRef.current,
      };
    }

    function handlePointerDown(e: PointerEvent) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const at = pointOf(e);
      canvas!.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, at);
      viewport.stop();

      if (pointers.size === 2) return startPinch();
      if (pointers.size > 2) return;

      const hits = hitsAt(at);
      const isMouse = e.pointerType === 'mouse';
      const press: Gesture = {
        kind: 'press',
        pointerId: e.pointerId,
        start: at,
        isMouse,
        hits,
        origin: viewportRef.current,
        held: false,
      };
      gesture = press;
      if (hits.length > 0 && !isMouse) {
        holdTimer = setTimeout(() => {
          press.held = true;
          peekRef.current = hits[0];
        }, HOLD_MS);
      }
    }

    /** A press has moved past the slop: drag the card under it, or pan. */
    function resolvePress(press: Extract<Gesture, { kind: 'press' }>) {
      clearTimeout(holdTimer);
      peekRef.current = null;
      const { spread, drawnCards } = latest.current;
      const card = drawnCards.find((dc) => dc.card.id === press.hits[0]);
      const { pointerId, start, isMouse, origin } = press;
      canvas!.style.cursor = 'grabbing';

      if (card && spread.isFreeReading && !openFan() && (isMouse || press.held)) {
        const place = placeCard(spread, card);
        const from = toWorld(start, viewportRef.current);
        const grab = { x: place.x - from.x, y: place.y - from.y };
        gesture = { kind: 'card-drag', pointerId, start, isMouse, cardId: card.card.id, grab };
      } else {
        const lastT = performance.now();
        gesture = { kind: 'pan', pointerId, start, isMouse, origin, last: start, lastT, vx: 0, vy: 0 };
      }
    }

    function handlePointerMove(e: PointerEvent) {
      const at = pointOf(e);
      if (!pointers.has(e.pointerId)) {
        // Hovering: lift the top card of a pile
        if (e.pointerType !== 'mouse' || gesture.kind !== 'idle') return;
        const hits = openFan() ? [] : hitsAt(at);
        peekRef.current = hits.length >= 2 ? hits[0] : null;
        return;
      }
      pointers.set(e.pointerId, at);

      if (gesture.kind === 'pinch') {
        const [a, b] = [...pointers.values()];
        const zoom = rubberBand(gesture.origin.zoom * (distance(a, b) / gesture.dist), viewport.limits());
        viewportRef.current = zoomAt(gesture.origin, zoom, gesture.mid, midpoint(a, b));
        return;
      }
      if (gesture.kind === 'idle' || gesture.pointerId !== e.pointerId) return;

      if (gesture.kind === 'press' && distance(at, gesture.start) > SLOP_PX) resolvePress(gesture);

      if (gesture.kind === 'pan') {
        const { origin, start, last, lastT } = gesture;
        viewportRef.current = {
          zoom: origin.zoom,
          panX: origin.panX + at.x - start.x,
          panY: origin.panY + at.y - start.y,
        };
        const now = performance.now();
        const dt = now - lastT;
        if (dt > 0) {
          // Averaged with the previous speed, because single samples are noisy
          gesture.vx = (gesture.vx + (at.x - last.x) / dt) / 2;
          gesture.vy = (gesture.vy + (at.y - last.y) / dt) / 2;
          gesture.last = at;
          gesture.lastT = now;
        }
      } else if (gesture.kind === 'card-drag') {
        const world = toWorld(at, viewportRef.current);
        dragRef.current = {
          cardId: gesture.cardId,
          x: world.x + gesture.grab.x,
          y: world.y + gesture.grab.y,
        };
      }
    }

    function handleTap(at: Point, hits: string[]) {
      const { onCardSelect, onFit } = latest.current;
      const now = performance.now();
      const isDouble = now - lastTap.t < DOUBLE_TAP_MS && distance(at, lastTap.at) < DOUBLE_TAP_PX;
      lastTap = { t: isDouble ? -Infinity : now, at };

      if (isDouble) {
        closeFan();
        const vp = viewportRef.current;
        if (vp.zoom > viewport.fitZoomRef.current * ZOOMED_IN) onFit();
        else viewport.animateTo(zoomAt(vp, clampZoom(vp.zoom * 2, viewport.limits()), at), 260);
        return;
      }

      const fan = openFan();
      if (fan) {
        closeFan();
        if (hits.length === 0) onCardSelect?.(null);
        else if (fan.places.has(hits[0])) onCardSelect?.(hits[0]);
      } else if (hits.length >= 2) {
        // Hits are topmost first; the fan runs from the bottom card to the top one
        const places = fanLayout([...hits].reverse(), toWorld(at, viewportRef.current));
        fanRef.current = { places, openedAt: now, closedAt: null };
        peekRef.current = null;
      } else {
        onCardSelect?.(hits[0] ?? null);
      }
    }

    function handlePointerUp(e: PointerEvent) {
      if (!pointers.delete(e.pointerId)) return;
      const ended = gesture;

      if (ended.kind === 'pinch') {
        cancelGesture();
        const vp = viewportRef.current;
        const zoom = clampZoom(vp.zoom, viewport.limits());
        if (zoom !== vp.zoom) viewport.animateTo(zoomAt(vp, zoom, ended.mid), 200);
        return;
      }
      if (ended.kind === 'idle' || ended.pointerId !== e.pointerId) return;

      const drag = dragRef.current;
      cancelGesture();
      if (ended.kind === 'press') {
        handleTap(pointOf(e), ended.hits);
      } else if (ended.kind === 'card-drag') {
        if (drag) latest.current.onCardDrop?.(drag.cardId, drag.x / WORLD.width, drag.y / WORLD.height);
      } else if (performance.now() - ended.lastT < FLING_STALE_MS) {
        if (Math.hypot(ended.vx, ended.vy) > FLING_START_SPEED) viewport.fling(ended.vx, ended.vy);
      }
    }

    function handlePointerCancel(e: PointerEvent) {
      if (pointers.delete(e.pointerId)) cancelGesture();
    }

    function handlePointerLeave() {
      if (gesture.kind === 'idle') peekRef.current = null;
    }

    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      viewport.zoomBy(Math.exp(-e.deltaY * 0.0012), pointOf(e));
    }

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerCancel);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      cancelGesture();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerCancel);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [canvasRef, viewport, dragRef, fanRef, peekRef]);
}
