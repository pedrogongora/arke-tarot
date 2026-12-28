import type { DrawnCard, SpreadDefinition } from '@/types';
import {
  CARD_ASPECT,
  CARD_HEIGHT as cardH,
  placeCard,
  spreadPositionToRect,
  WORLD,
  type FanPlaces,
} from './cardGeometry';
import type { CanvasColors } from './canvasColors';
import { getCardImage } from './cardImageCache';

const ORBIT_STRENGTH = 0.35;
const TRAVEL_END = 0.7; // share of the deal animation spent travelling; the rest settles
const LIFT_SCALE = 1.06;
const cardW = cardH * CARD_ASPECT;

export interface DragState {
  cardId: string;
  x: number; // card centre, world units
  y: number;
}

/** Everything is in world units: the caller sets the transform. */
export interface SpreadScene {
  spread: SpreadDefinition;
  drawnCards: DrawnCard[];
  positionLabels?: Record<string, string>;
  colors: CanvasColors;
  selectedCardId?: string | null;
  /** View-only state, never saved */
  drag?: DragState | null;
  fan?: { places: FanPlaces; openness: number } | null;
  peekCardId?: string | null;
  /** Deal animation progress for a card, 0–1. Without it, every card is in its final place. */
  progressOf?: (cardId: string) => number;
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function quadBezierAt(t: number, p0: number, p1: number, p2: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

/**
 * Draws a spread: the only place that does, for both the live canvas and "Copy as PNG".
 * Synchronous. Cards whose image is still loading are skipped until a later call.
 */
export function drawSpread(ctx: CanvasRenderingContext2D, scene: SpreadScene) {
  if (!scene.spread.isFreeReading) drawPlaceholders(ctx, scene);
  // The sort is stable, so cards at the same level keep the order they were drawn in
  const levelOf = ({ card }: DrawnCard) => (isLifted(scene, card.id) ? 2 : scene.fan?.places.has(card.id) ? 1 : 0);
  const ordered = [...scene.drawnCards].sort((a, b) => levelOf(a) - levelOf(b));
  for (const drawnCard of ordered) drawCard(ctx, scene, drawnCard);
}

function isLifted({ peekCardId, drag }: SpreadScene, cardId: string) {
  return peekCardId === cardId || drag?.cardId === cardId;
}

function drawPlaceholders(ctx: CanvasRenderingContext2D, scene: SpreadScene) {
  const { spread, drawnCards, positionLabels, colors } = scene;
  const filledPositionIds = new Set(drawnCards.map((dc) => dc.position.id));

  for (const pos of spread.positions) {
    const r = spreadPositionToRect(pos, WORLD.width, WORLD.height, cardH);
    const isEmpty = !filledPositionIds.has(pos.id);

    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate((r.rotation * Math.PI) / 180);
    ctx.strokeStyle = colors.primary;
    ctx.globalAlpha = isEmpty ? 0.4 : 0.15;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 6);
    ctx.stroke();
    ctx.setLineDash([]);

    const label = positionLabels?.[pos.id];
    if (isEmpty && label) {
      ctx.font = `bold ${Math.round(cardH * 0.09)}px system-ui, sans-serif`;
      ctx.fillStyle = colors.primary;
      ctx.globalAlpha = 0.75;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0, cardW * 0.85);
    }
    ctx.restore();
  }
}

/** Centre and rotation of a card, allowing for dragging and an open fan. */
function placeInView({ spread, drag, fan }: SpreadScene, drawnCard: DrawnCard) {
  const cardId = drawnCard.card.id;
  if (drag?.cardId === cardId) return { x: drag.x, y: drag.y, rotation: 0 };
  const { x, y, rotation } = placeCard(spread, drawnCard);
  const fanned = fan?.places.get(cardId);
  if (!fan || !fanned) return { x, y, rotation };
  const mix = (from: number, to: number) => from + (to - from) * fan.openness;
  return { x: mix(x, fanned.x), y: mix(y, fanned.y), rotation: mix(rotation, fanned.rotation) };
}

function drawCard(ctx: CanvasRenderingContext2D, scene: SpreadScene, drawnCard: DrawnCard) {
  const { spread, positionLabels, colors, selectedCardId, progressOf } = scene;
  const cardId = drawnCard.card.id;
  const img = getCardImage(cardId);
  if (img === undefined) return;

  const lifted = isLifted(scene, cardId);
  const fanned = !!scene.fan?.places.has(cardId);
  const progress = progressOf ? progressOf(cardId) : 1;
  const { x, y, rotation } = placeInView(scene, drawnCard);

  // Orbit arc: the card travels from the top centre to its place along a curve
  const srcX = WORLD.width / 2;
  const srcY = 0;
  const cpX = (srcX + x) / 2 - (y - srcY) * ORBIT_STRENGTH;
  const cpY = (srcY + y) / 2 + (x - srcX) * ORBIT_STRENGTH;
  const travelT = easeOutCubic(clamp(progress / TRAVEL_END, 0, 1));
  const settleT = clamp((progress - TRAVEL_END) / (1 - TRAVEL_END), 0, 1);
  const scale = (0.92 + 0.08 * settleT) * (lifted ? LIFT_SCALE : 1);

  ctx.save();
  ctx.translate(quadBezierAt(travelT, srcX, cpX, x), quadBezierAt(travelT, srcY, cpY, y));
  ctx.rotate((rotation * Math.PI) / 180);
  if (drawnCard.isReversed) ctx.rotate(Math.PI);
  ctx.globalAlpha = clamp(progress / (TRAVEL_END * 0.5), 0, 1);
  ctx.scale(scale, scale);
  if (cardId === selectedCardId) {
    ctx.shadowColor = colors.primary;
    ctx.shadowBlur = 24;
  } else if (lifted || fanned) {
    ctx.shadowColor = 'rgb(0 0 0 / 0.5)';
    ctx.shadowBlur = 24;
  }
  if (img) {
    ctx.drawImage(img, -cardW / 2, -cardH / 2, cardW, cardH);
  } else {
    ctx.fillStyle = colors.surface;
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
  }
  ctx.shadowColor = 'transparent';
  if (lifted || cardId === selectedCardId) {
    ctx.strokeStyle = lifted ? colors.accent : colors.primary;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-cardW / 2, -cardH / 2, cardW, cardH);
  }
  ctx.restore();

  // Label below the card, always horizontal
  const label = spread.isFreeReading ? drawnCard.userLabel : positionLabels?.[drawnCard.position.id];
  if (label && progress > TRAVEL_END) {
    const isLandscape = Math.abs(rotation % 180) > 45;
    const fontSize = Math.round(cardH * 0.075);
    const maxWidth = (isLandscape ? cardH : cardW) * 1.2;
    const top = y + ((isLandscape ? cardW : cardH) / 2) * (lifted ? LIFT_SCALE : 1) + 5;
    ctx.save();
    ctx.font = `bold ${fontSize}px system-ui, sans-serif`;
    ctx.globalAlpha = 0.85 * progress;
    if (lifted || fanned) {
      // These lie over other cards, so the text needs a background
      const pillW = Math.min(ctx.measureText(label).width, maxWidth) + 12;
      const pillH = fontSize + 6;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = colors.surface;
      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x - pillW / 2, top - 3, pillW, pillH, pillH / 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = colors.primary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, x, top, maxWidth);
    ctx.restore();
  }
}
