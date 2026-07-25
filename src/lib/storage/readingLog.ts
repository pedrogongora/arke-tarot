// Direct localStorage helpers — use these when outside React (e.g. server components cannot use them).
// Inside React components, prefer the Zustand logSlice via useLogStore.
import type { Reading } from '@/types';

const KEY = 'tarot-log';

function readStore(): { state: { readings: Reading[] } } | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// 'constellation' was renamed to 'free-reading'; older saved readings still carry the old id/key.
export function normalizeLegacyReading(reading: Reading): Reading {
  if (reading.spreadId !== 'constellation') return reading;
  return { ...reading, spreadId: 'free-reading', spreadNameKey: 'spreads.freeReading.name' };
}

export function getAllReadings(): Reading[] {
  return (readStore()?.state?.readings ?? []).map(normalizeLegacyReading);
}

export function getReadingById(id: string): Reading | undefined {
  return getAllReadings().find((r) => r.id === id);
}
