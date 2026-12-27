import { describe, expect, it } from 'vitest';
import {
  calcCardHeight,
  cardContainsPoint,
  spreadPositionToRect,
} from '@/components/canvas/cardGeometry';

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
