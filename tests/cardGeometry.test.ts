import { describe, expect, it } from 'vitest';
import {
  calcCardHeight,
  CARD_HEIGHT,
  cardContainsPoint,
  cardsAt,
  contentBounds,
  fanLayout,
  spreadPositionToRect,
  WORLD,
} from '@/components/canvas/cardGeometry';
import { CARDS } from '@/data/cards';
import { getSpread } from '@/data/spreads';
import { drawForSpread } from '@/lib/utils/deck';
import type { DrawnCard } from '@/types';

const position = { id: 'p', labelKey: '', descriptionKey: '', x: 0.5, y: 0.25 };

describe('spreadPositionToRect', () => {
  it('scales normalised coordinates to the canvas', () => {
    const rect = spreadPositionToRect(position, 800, 600, 100);
    expect(rect).toMatchObject({ x: 400, y: 150, height: 100, rotation: 0 });
    expect(rect.width).toBeCloseTo(56.5);
  });
});

describe('calcCardHeight', () => {
  it('uses the tighter dimension and never goes below 60', () => {
    expect(calcCardHeight(2000, 500)).toBeCloseTo(110);
    expect(calcCardHeight(1000, 2000)).toBeCloseTo(120);
    expect(calcCardHeight(100, 100)).toBe(60);
  });
});

describe('cardContainsPoint', () => {
  const upright = { x: 0, y: 0, width: 50, height: 100, rotation: 0 };

  it('tests an upright card', () => {
    expect(cardContainsPoint(upright, 0, 45)).toBe(true);
    expect(cardContainsPoint(upright, 45, 0)).toBe(false);
  });

  it('accounts for rotation', () => {
    const rotated = { ...upright, rotation: 90 };
    expect(cardContainsPoint(rotated, 45, 0)).toBe(true);
    expect(cardContainsPoint(rotated, 0, 45)).toBe(false);
  });
});

const celtic = getSpread('celtic-cross')!;
const free = getSpread('free-reading')!;
const freeCard = (i: number, canvasX: number, canvasY: number): DrawnCard => ({
  position: { id: CARDS[i].id, labelKey: '', descriptionKey: '', x: canvasX, y: canvasY },
  card: CARDS[i],
  isReversed: false,
  canvasX,
  canvasY,
});

describe('cardsAt', () => {
  it('returns every card in a pile, topmost first', () => {
    const cards = drawForSpread(celtic.positions, [], false, 0);
    const centre = { x: 0.32 * WORLD.width, y: 0.5 * WORLD.height };
    expect(cardsAt(celtic, cards, centre)).toEqual([cards[1].card.id, cards[0].card.id]);
    // The long end of the crossing card, which is rotated
    expect(cardsAt(celtic, cards, { ...centre, x: centre.x + 60 })).toEqual([cards[1].card.id]);
  });

  it('finds fanned cards where they are shown', () => {
    const cards = [freeCard(0, 0.5, 0.5), freeCard(1, 0.5, 0.5)];
    const ids = cards.map((dc) => dc.card.id);
    const places = fanLayout(ids, { x: 600, y: 450 });
    const first = places.get(ids[0])!;
    expect(cardsAt(free, cards, first, places)).toEqual([ids[0]]);
    expect(cardsAt(free, cards, first)).toEqual([]);
  });
});

describe('fanLayout', () => {
  it('spreads cards left to right around the point', () => {
    const places = [...fanLayout(['a', 'b', 'c'], { x: 100, y: 100 }).values()];
    expect(places[0].x).toBeLessThan(places[1].x);
    expect(places[1]).toEqual({ x: 100, y: 100, rotation: 0 });
    expect(places[0].x + places[2].x).toBeCloseTo(200);
  });
});

describe('contentBounds', () => {
  it('allows for a rotated card', () => {
    const [, crossing] = celtic.positions;
    const bounds = contentBounds({ ...celtic, positions: [crossing] }, []);
    expect(bounds.maxX - bounds.minX).toBeCloseTo(CARD_HEIGHT);
  });

  it('is the whole world for an empty free reading, and includes cards dragged out of it', () => {
    expect(contentBounds(free, [])).toEqual({ minX: 0, minY: 0, maxX: WORLD.width, maxY: WORLD.height });
    expect(contentBounds(free, [freeCard(0, 1.5, 0.5)]).maxX).toBeGreaterThan(1.5 * WORLD.width);
  });
});
