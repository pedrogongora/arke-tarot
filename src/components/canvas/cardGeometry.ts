import type { DrawnCard, SpreadDefinition, SpreadPosition } from '@/types';

// Rider-Waite aspect ratio (portrait)
export const CARD_ASPECT = 0.565;

/**
 * Spreads are laid out in this fixed 4:3 box, whatever the shape of the screen. The viewport maps it
 * to the canvas. Positions, including the saved canvasX/canvasY, are fractions of it.
 */
export const WORLD = { width: 1200, height: 900 };

/** Room below a card for its label, in world units */
const LABEL_SPACE = 22;

export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface CardRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
}

/**
 * Maps a normalized SpreadPosition (0–1 in a 4:3 box) to canvas pixel coordinates.
 */
export function spreadPositionToRect(
  pos: SpreadPosition,
  canvasWidth: number,
  canvasHeight: number,
  cardHeight: number
): CardRect {
  const cardWidth = cardHeight * CARD_ASPECT;
  return {
    x: pos.x * canvasWidth,
    y: pos.y * canvasHeight,
    width: cardWidth,
    height: cardHeight,
    rotation: pos.rotation ?? 0,
  };
}

/**
 * Calculate a reasonable card height given canvas dimensions.
 * Cards occupy roughly 1/5 of the canvas height in a standard spread.
 */
export function calcCardHeight(canvasWidth: number, canvasHeight: number): number {
  const baseHeight = Math.min(canvasHeight * 0.22, canvasWidth * 0.12);
  return Math.max(baseHeight, 60);
}

/**
 * Hit-test: check if (px, py) falls within a (possibly rotated) card rect.
 * Applies inverse rotation to transform the point into the card's local space.
 */
export function cardContainsPoint(rect: CardRect, px: number, py: number): boolean {
  const dx = px - rect.x;
  const dy = py - rect.y;
  const rad = -(rect.rotation * Math.PI) / 180;
  const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
  const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  return Math.abs(localX) <= halfW && Math.abs(localY) <= halfH;
}

/** Height of every card, in world units */
export const CARD_HEIGHT = calcCardHeight(WORLD.width, WORLD.height);
const CARD_WIDTH = CARD_HEIGHT * CARD_ASPECT;

/** Where a card lies in the world. Drawing and hit-testing both use this. */
export function placeCard(spread: SpreadDefinition, drawnCard: DrawnCard): CardRect {
  const { canvasX, canvasY, position } = drawnCard;
  const isPlacedFreely = spread.isFreeReading && canvasX != null && canvasY != null;
  return spreadPositionToRect(
    isPlacedFreely ? { ...position, x: canvasX, y: canvasY, rotation: 0 } : position,
    WORLD.width,
    WORLD.height,
    CARD_HEIGHT
  );
}

/** A view-only arrangement of a pile of cards, by card ID */
export type FanPlaces = Map<string, Point & { rotation: number }>;

/** Spreads a pile in an arc centred on a point, in the order given. */
export function fanLayout(cardIds: string[], centre: Point): FanPlaces {
  const arcWidth = Math.min(cardIds.length, 6) * CARD_WIDTH * 0.95;
  return new Map(
    cardIds.map((id, i) => {
      const t = cardIds.length === 1 ? 0 : i / (cardIds.length - 1) - 0.5; // -0.5 to 0.5
      return [
        id,
        { x: centre.x + t * arcWidth, y: centre.y + t * t * CARD_HEIGHT * 0.4, rotation: t * 16 },
      ];
    })
  );
}

/** Every card under a world point, topmost first. Fanned cards lie above the rest. */
export function cardsAt(
  spread: SpreadDefinition,
  drawnCards: DrawnCard[],
  point: Point,
  fan?: FanPlaces | null
): string[] {
  const hits: string[] = [];
  const fannedHits: string[] = [];
  for (const drawnCard of drawnCards) {
    const id = drawnCard.card.id;
    const fanned = fan?.get(id);
    const rect = { ...placeCard(spread, drawnCard), ...fanned };
    if (cardContainsPoint(rect, point.x, point.y)) (fanned ? fannedHits : hits).unshift(id);
  }
  return [...fannedHits, ...hits];
}

/** The box around some cards and their labels, allowing for rotation. Null if there are none. */
export function boundsOf(rects: CardRect[]): Bounds | null {
  if (rects.length === 0) return null;
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const { x, y, width, height, rotation } of rects) {
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const halfW = (width * cos + height * sin) / 2;
    const halfH = (width * sin + height * cos) / 2;
    bounds.minX = Math.min(bounds.minX, x - halfW);
    bounds.maxX = Math.max(bounds.maxX, x + halfW);
    bounds.minY = Math.min(bounds.minY, y - halfH);
    bounds.maxY = Math.max(bounds.maxY, y + halfH + LABEL_SPACE);
  }
  return bounds;
}

/** The box around a whole spread, empty positions included. An empty free reading is the whole world. */
export function contentBounds(spread: SpreadDefinition, drawnCards: DrawnCard[]): Bounds {
  const positions = spread.isFreeReading
    ? []
    : spread.positions.map((pos) => spreadPositionToRect(pos, WORLD.width, WORLD.height, CARD_HEIGHT));
  const cards = drawnCards.map((dc) => placeCard(spread, dc));
  return boundsOf([...positions, ...cards]) ?? { minX: 0, minY: 0, maxX: WORLD.width, maxY: WORLD.height };
}
