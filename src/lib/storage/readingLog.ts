import type { Reading } from '@/types';

// 'constellation' was renamed to 'free-reading'; older saved readings still carry the old id/key.
export function normalizeLegacyReading(reading: Reading): Reading {
  if (reading.spreadId !== 'constellation') return reading;
  return { ...reading, spreadId: 'free-reading', spreadNameKey: 'spreads.freeReading.name' };
}
