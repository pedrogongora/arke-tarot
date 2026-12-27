import { CARDS } from '@/data/cards';
import type { DrawnCard, SpreadPosition } from '@/types';


/** Fisher-Yates shuffle — returns a new shuffled array. */
export function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Determine if a drawn card should be reversed based on chance. */
export function isReversed(chance: number): boolean {
  return Math.random() < chance;
}

/**
 * Draw a single card not already in alreadyDrawn, for free-reading spreads.
 * Returns a DrawnCard with a synthetic SpreadPosition and scattered canvasX/Y.
 */
export function drawSingleCard(
  alreadyDrawn: DrawnCard[],
  reversalEnabled: boolean,
  reversalChance: number,
): DrawnCard {
  const alreadyDrawnIds = new Set(alreadyDrawn.map((dc) => dc.card.id));
  const available = CARDS.filter((c) => !alreadyDrawnIds.has(c.id));
  if (available.length === 0) throw new Error('No cards remaining in deck');

  const card = available[Math.floor(Math.random() * available.length)];
  const canvasX = 0.15 + Math.random() * 0.70;
  const canvasY = 0.15 + Math.random() * 0.65;

  const position: SpreadPosition = {
    id: card.id,
    labelKey: '',
    descriptionKey: '',
    x: canvasX,
    y: canvasY,
  };

  return {
    position,
    card,
    isReversed: reversalEnabled ? isReversed(reversalChance) : false,
    canvasX,
    canvasY,
  };
}

/**
 * Draw a card for every position that does not have one yet, in position order.
 * Never repeats a card in `alreadyDrawn`. Pass an empty array for a new reading.
 */
export function drawForSpread(
  positions: SpreadPosition[],
  alreadyDrawn: DrawnCard[],
  reversalEnabled: boolean,
  reversalChance: number
): DrawnCard[] {
  const filled = new Set(alreadyDrawn.map((dc) => dc.position.id));
  const used = new Set(alreadyDrawn.map((dc) => dc.card.id));
  const deck = shuffle(CARDS.filter((c) => !used.has(c.id)));
  return positions
    .filter((position) => !filled.has(position.id))
    .map((position, i) => ({
      position,
      card: deck[i],
      isReversed: reversalEnabled ? isReversed(reversalChance) : false,
    }));
}
