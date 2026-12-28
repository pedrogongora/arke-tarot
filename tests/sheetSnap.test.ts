import { describe, expect, it } from 'vitest';
import { sheetHeight, snapAfterDrag } from '@/lib/utils/sheetSnap';

describe('sheetHeight', () => {
  it('has three heights', () => {
    expect(['peek', 'half', 'full'].map((s) => sheetHeight(s as 'peek', 800))).toEqual([72, 400, 736]);
  });

  it('never goes below the peek bar', () => {
    expect(sheetHeight('half', 0)).toBe(72);
  });
});

describe('snapAfterDrag', () => {
  it('settles on the nearest height when released slowly', () => {
    expect(snapAfterDrag('peek', 200, 0, 800)).toBe('peek');
    expect(snapAfterDrag('peek', 300, 0, 800)).toBe('half');
    expect(snapAfterDrag('peek', 700, 0.1, 800)).toBe('full');
  });

  it('moves one step in the direction of a fling', () => {
    expect(snapAfterDrag('peek', 100, 1, 800)).toBe('half');
    expect(snapAfterDrag('half', 390, -1, 800)).toBe('peek');
    expect(snapAfterDrag('full', 736, 1, 800)).toBe('full');
  });
});
