export type SheetSnap = 'peek' | 'half' | 'full';

const ORDER: SheetSnap[] = ['peek', 'half', 'full'];
const PEEK_PX = 72;
const FLING_SPEED = 0.4; // px per ms

export function sheetHeight(snap: SheetSnap, windowHeight: number): number {
  if (snap === 'peek') return PEEK_PX;
  return Math.max(Math.round(windowHeight * (snap === 'half' ? 0.5 : 0.92)), PEEK_PX);
}

/** Where a released sheet settles. A fling moves one step from where the drag began; upward speed is positive. */
export function snapAfterDrag(from: SheetSnap, height: number, speed: number, windowHeight: number): SheetSnap {
  if (Math.abs(speed) > FLING_SPEED) {
    const next = ORDER.indexOf(from) + Math.sign(speed);
    return ORDER[Math.min(Math.max(next, 0), ORDER.length - 1)];
  }
  const gap = (snap: SheetSnap) => Math.abs(sheetHeight(snap, windowHeight) - height);
  return ORDER.reduce((best, snap) => (gap(snap) < gap(best) ? snap : best));
}
