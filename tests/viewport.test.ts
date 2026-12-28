import { describe, expect, it } from 'vitest';
import {
  clampZoom,
  fitBounds,
  isOffScreen,
  rubberBand,
  toWorld,
  zoomAt,
  zoomLimits,
} from '@/components/canvas/viewport';

const bounds = { minX: 100, minY: 100, maxX: 500, maxY: 300 };
const size = { width: 1000, height: 800 };
const none = { top: 0, right: 0, bottom: 0, left: 0 };

describe('fitBounds', () => {
  it('centres the content in the uncovered area', () => {
    const insets = { top: 100, right: 300, bottom: 50, left: 20 };
    const vp = fitBounds(bounds, size, insets);
    const centre = toWorld({ x: 20 + (1000 - 320) / 2, y: 100 + (800 - 150) / 2 }, vp);
    expect(centre.x).toBeCloseTo(300);
    expect(centre.y).toBeCloseTo(200);
    expect(bounds.minX * vp.zoom + vp.panX).toBeGreaterThan(20);
    expect(bounds.maxX * vp.zoom + vp.panX).toBeLessThan(700);
  });

  it('limits the zoom for small content and survives insets larger than the screen', () => {
    expect(fitBounds({ minX: 0, minY: 0, maxX: 10, maxY: 10 }, size, none).zoom).toBe(2.5);
    expect(fitBounds(bounds, size, { ...none, bottom: 900 }).zoom).toBeGreaterThan(0);
  });
});

describe('zooming', () => {
  const vp = { zoom: 1.5, panX: 30, panY: -20 };

  it('keeps the anchor over the same world point', () => {
    const anchor = { x: 200, y: 340 };
    const before = toWorld(anchor, vp);
    const after = toWorld(anchor, zoomAt(vp, 3, anchor));
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('follows a moving pinch', () => {
    const before = toWorld({ x: 200, y: 340 }, vp);
    const after = toWorld({ x: 260, y: 300 }, zoomAt(vp, 2, { x: 200, y: 340 }, { x: 260, y: 300 }));
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('resists past the limits', () => {
    const limits = zoomLimits(1);
    expect(clampZoom(9, limits)).toBe(5);
    expect(rubberBand(9, limits)).toBe(6);
    expect(rubberBand(2, limits)).toBe(2);
    expect(rubberBand(0.2, limits)).toBeCloseTo(0.35);
  });
});

describe('isOffScreen', () => {
  it('counts floating UI as off-screen', () => {
    const at = (panX: number) => ({ zoom: 1, panX, panY: 0 });
    expect(isOffScreen(bounds, at(0), size, none)).toBe(false);
    expect(isOffScreen(bounds, at(-490), size, none)).toBe(true);
    expect(isOffScreen(bounds, at(600), size, none)).toBe(false);
    expect(isOffScreen(bounds, at(600), size, { ...none, right: 372 })).toBe(true);
  });
});
