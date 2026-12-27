import { describe, expect, it } from 'vitest';
import { CARDS } from '@/data/cards';
import { SPREAD_DEFINITIONS } from '@/data/spreads';
import { drawForSpread, drawSingleCard, shuffle } from '@/lib/utils/deck';
import type { DrawnCard } from '@/types';

const celticCross = SPREAD_DEFINITIONS.find((s) => s.id === 'celtic-cross')!;

describe('shuffle', () => {
  it('keeps every item and leaves the input untouched', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    expect([...result].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('drawForSpread', () => {
  it('fills every position in order with unique cards', () => {
    const drawn = drawForSpread(celticCross.positions, [], true, 0.5);
    expect(drawn.map((d) => d.position.id)).toEqual(celticCross.positions.map((p) => p.id));
    expect(new Set(drawn.map((d) => d.card.id)).size).toBe(celticCross.positions.length);
  });

  it('respects the reversal settings', () => {
    expect(drawForSpread(celticCross.positions, [], false, 1).some((d) => d.isReversed)).toBe(false);
    expect(drawForSpread(celticCross.positions, [], true, 1).every((d) => d.isReversed)).toBe(true);
    expect(drawForSpread(celticCross.positions, [], true, 0).some((d) => d.isReversed)).toBe(false);
  });
});

describe('drawForSpread on a reading in progress', () => {
  it('fills only the empty positions and never repeats a card', () => {
    for (let run = 0; run < 200; run++) {
      const started = drawForSpread(celticCross.positions, [], true, 0.5).slice(0, 3);
      const all = [...started, ...drawForSpread(celticCross.positions, started, true, 0.5)];
      expect(all.map((d) => d.position.id)).toEqual(celticCross.positions.map((p) => p.id));
      expect(new Set(all.map((d) => d.card.id)).size).toBe(celticCross.positions.length);
    }
  });

  it('draws nothing when every position is filled', () => {
    const full = drawForSpread(celticCross.positions, [], true, 0.5);
    expect(drawForSpread(celticCross.positions, full, true, 0.5)).toEqual([]);
  });
});

describe('drawSingleCard', () => {
  it('draws the whole deck without repeats, then throws', () => {
    const drawn: DrawnCard[] = [];
    for (let i = 0; i < CARDS.length; i++) drawn.push(drawSingleCard(drawn, true, 0.5));
    expect(new Set(drawn.map((d) => d.card.id)).size).toBe(78);
    expect(() => drawSingleCard(drawn, true, 0.5)).toThrow();
  });
});
