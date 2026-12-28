import type { Bounds, Point } from './cardGeometry';

/** Maps world units to canvas CSS pixels: screen = world * zoom + pan */
export interface Viewport {
  zoom: number;
  panX: number;
  panY: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Pixels covered by floating UI on each side of the canvas */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ZoomLimits {
  min: number;
  max: number;
}

const MAX_FIT_ZOOM = 2.5;
const FIT_FILL = 0.92;
const MIN_FIT_AREA = 80;
const OFF_SCREEN_MARGIN = 20;

export function toWorld(screen: Point, vp: Viewport): Point {
  return { x: (screen.x - vp.panX) / vp.zoom, y: (screen.y - vp.panY) / vp.zoom };
}

/** Centres the bounds in the part of the canvas that no floating UI covers. */
export function fitBounds(bounds: Bounds, size: Size, insets: Insets): Viewport {
  const availW = Math.max(size.width - insets.left - insets.right, MIN_FIT_AREA);
  const availH = Math.max(size.height - insets.top - insets.bottom, MIN_FIT_AREA);
  const zoom = Math.min(
    (availW * FIT_FILL) / (bounds.maxX - bounds.minX),
    (availH * FIT_FILL) / (bounds.maxY - bounds.minY),
    MAX_FIT_ZOOM
  );
  return {
    zoom,
    panX: insets.left + availW / 2 - ((bounds.minX + bounds.maxX) / 2) * zoom,
    panY: insets.top + availH / 2 - ((bounds.minY + bounds.maxY) / 2) * zoom,
  };
}

/** Relative to the fit, which is well below 1 on a phone */
export function zoomLimits(fitZoom: number): ZoomLimits {
  return { min: fitZoom * 0.4, max: fitZoom * 5 };
}

export function clampZoom(zoom: number, { min, max }: ZoomLimits): number {
  return Math.min(max, Math.max(min, zoom));
}

/** Lets the zoom pass its limits with growing resistance, for pinching. */
export function rubberBand(zoom: number, { min, max }: ZoomLimits): number {
  if (zoom > max) return max + (zoom - max) * 0.25;
  if (zoom < min) return min - (min - zoom) * 0.25;
  return zoom;
}

/** Changes the zoom, moving the world point that was under `from` to `to`. */
export function zoomAt(vp: Viewport, zoom: number, from: Point, to: Point = from): Viewport {
  const ratio = zoom / vp.zoom;
  return {
    zoom,
    panX: to.x - (from.x - vp.panX) * ratio,
    panY: to.y - (from.y - vp.panY) * ratio,
  };
}

/** Whether none of the bounds shows in the uncovered part of the canvas. */
export function isOffScreen(bounds: Bounds, vp: Viewport, size: Size, insets: Insets): boolean {
  const m = OFF_SCREEN_MARGIN;
  return (
    bounds.maxX * vp.zoom + vp.panX < insets.left + m ||
    bounds.maxY * vp.zoom + vp.panY < insets.top + m ||
    bounds.minX * vp.zoom + vp.panX > size.width - insets.right - m ||
    bounds.minY * vp.zoom + vp.panY > size.height - insets.bottom - m
  );
}
