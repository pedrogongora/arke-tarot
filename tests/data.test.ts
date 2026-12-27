import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARD_IMAGE_MAP } from '@/data/cardImages';
import { CARDS } from '@/data/cards';
import { SPREAD_DEFINITIONS } from '@/data/spreads';
import en from '../messages/en.json';
import es from '../messages/es.json';

function flatten(value: unknown, prefix = ''): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { [prefix]: value };
  return Object.assign(
    {},
    ...Object.entries(value).map(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k))
  );
}

const messages = { en: flatten(en), es: flatten(es) };

describe('messages', () => {
  it('has the same keys in both locales', () => {
    expect(Object.keys(messages.es).sort()).toEqual(Object.keys(messages.en).sort());
  });

  it('has no empty messages', () => {
    for (const locale of [messages.en, messages.es]) {
      expect(Object.entries(locale).filter(([, v]) => !v)).toEqual([]);
    }
  });

  it('defines every key used by cards and spreads', () => {
    const used = [
      ...CARDS.flatMap((c) => [c.nameKey, c.uprightKey, c.reversedKey, c.descriptionKey, `cards.${c.id}.keywords`]),
      ...SPREAD_DEFINITIONS.flatMap((s) => [
        s.nameKey,
        s.descriptionKey,
        ...s.positions.flatMap((p) => [p.labelKey, p.descriptionKey]),
      ]),
    ];
    expect(used.filter((key) => !(key in messages.en))).toEqual([]);
  });
});

describe('cards', () => {
  it('has 78 unique cards, each with an image file', () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(78);
    expect(CARDS.filter((c) => !existsSync(`public${CARD_IMAGE_MAP[c.id]}`))).toEqual([]);
  });
});

describe('spreads', () => {
  it('has unique position IDs, and a card count matching its positions', () => {
    for (const spread of SPREAD_DEFINITIONS.filter((s) => !s.isFreeReading)) {
      expect(new Set(spread.positions.map((p) => p.id)).size, spread.id).toBe(spread.positions.length);
      expect(spread.cardCount, spread.id).toBe(spread.positions.length);
    }
  });
});
