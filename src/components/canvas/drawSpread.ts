import type { DrawnCard, SpreadDefinition } from '@/types';
import { calcCardHeight, CARD_ASPECT, spreadPositionToRect } from './cardGeometry';
import type { CanvasColors } from './canvasColors';
import { getCardImage } from './cardImageCache';

const ORBIT_STRENGTH = 0.35;
const TRAVEL_END = 0.7; // share of the deal animation spent travelling; the rest settles

export interface DragState {
  cardId: string;
  x: number; // canvas pixels
  y: number;
}

export interface SpreadScene {
  spread: SpreadDefinition;
  drawnCards: DrawnCard[];
  positionLabels?: Record<string, string>;
  width: number;
  height: number;
  colors: CanvasColors;
  selectedCardId?: string | null;
  drag?: DragState | null;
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
  const cardH = calcCardHeight(scene.width, scene.height);
  if (!scene.spread.isFreeReading) drawPlaceholders(ctx, scene, cardH);
  for (const drawnCard of scene.drawnCards) drawCard(ctx, scene, drawnCard, cardH);
}

function drawPlaceholders(ctx: CanvasRenderingContext2D, scene: SpreadScene, cardH: number) {
  const { spread, drawnCards, positionLabels, width, height, colors } = scene;
  const cardW = cardH * CARD_ASPECT;
  const filledPositionIds = new Set(drawnCards.map((dc) => dc.position.id));

  for (const pos of spread.positions) {
    const r = spreadPositionToRect(pos, width, height, cardH);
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

/** Final centre and rotation of a card, or where it is being dragged. */
function placeCard({ spread, width, height, drag }: SpreadScene, drawnCard: DrawnCard, cardH: number) {
  if (spread.isFreeReading && drawnCard.canvasX != null && drawnCard.canvasY != null) {
    if (drag?.cardId === drawnCard.card.id) return { x: drag.x, y: drag.y, rotation: 0 };
    return { x: drawnCard.canvasX * width, y: drawnCard.canvasY * height, rotation: 0 };
  }
  return spreadPositionToRect(drawnCard.position, width, height, cardH);
}

function drawCard(ctx: CanvasRenderingContext2D, scene: SpreadScene, drawnCard: DrawnCard, cardH: number) {
  const { spread, positionLabels, width, colors, selectedCardId, progressOf } = scene;
  const cardId = drawnCard.card.id;
  const img = getCardImage(cardId);
  if (img === undefined) return;

  const cardW = cardH * CARD_ASPECT;
  const progress = progressOf ? progressOf(cardId) : 1;
  const { x, y, rotation } = placeCard(scene, drawnCard, cardH);

  // Orbit arc: the card travels from the top centre to its place along a curve
  const srcX = width / 2;
  const srcY = 0;
  const cpX = (srcX + x) / 2 - (y - srcY) * ORBIT_STRENGTH;
  const cpY = (srcY + y) / 2 + (x - srcX) * ORBIT_STRENGTH;
  const travelT = easeOutCubic(clamp(progress / TRAVEL_END, 0, 1));
  const settleT = clamp((progress - TRAVEL_END) / (1 - TRAVEL_END), 0, 1);
  const scale = 0.92 + 0.08 * settleT;

  ctx.save();
  ctx.translate(quadBezierAt(travelT, srcX, cpX, x), quadBezierAt(travelT, srcY, cpY, y));
  ctx.rotate((rotation * Math.PI) / 180);
  if (drawnCard.isReversed) ctx.rotate(Math.PI);
  ctx.globalAlpha = clamp(progress / (TRAVEL_END * 0.5), 0, 1);
  ctx.scale(scale, scale);
  if (cardId === selectedCardId) {
    ctx.shadowColor = colors.primary;
    ctx.shadowBlur = 16;
  }
  if (img) {
    ctx.drawImage(img, -cardW / 2, -cardH / 2, cardW, cardH);
  } else {
    ctx.fillStyle = colors.surface;
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
  }
  ctx.restore();

  // Label below the card, always horizontal
  const label = spread.isFreeReading ? drawnCard.userLabel : positionLabels?.[drawnCard.position.id];
  if (label && progress > TRAVEL_END) {
    const isLandscape = Math.abs(rotation % 180) > 45;
    ctx.save();
    ctx.font = `bold ${Math.round(cardH * 0.075)}px system-ui, sans-serif`;
    ctx.fillStyle = colors.primary;
    ctx.globalAlpha = 0.85 * progress;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, x, y + (isLandscape ? cardW : cardH) / 2 + 5, (isLandscape ? cardH : cardW) * 1.2);
    ctx.restore();
  }
}
