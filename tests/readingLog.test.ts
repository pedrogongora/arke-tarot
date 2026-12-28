import { describe, expect, it } from 'vitest';
import { normalizeLegacyReading } from '@/lib/storage/readingLog';
import type { Reading } from '@/types';

const reading: Reading = {
  id: '1',
  spreadId: 'constellation',
  spreadNameKey: 'spreads.constellation.name',
  drawnCards: [],
  notes: 'kept',
  createdAt: '2025-01-01T00:00:00.000Z',
};

describe('normalizeLegacyReading', () => {
  it('renames the old constellation spread and keeps everything else', () => {
    expect(normalizeLegacyReading(reading)).toEqual({
      ...reading,
      spreadId: 'free-reading',
      spreadNameKey: 'spreads.freeReading.name',
    });
  });

  it('leaves current readings alone', () => {
    const current = { ...reading, spreadId: 'one-card' };
    expect(normalizeLegacyReading(current)).toBe(current);
  });
});
