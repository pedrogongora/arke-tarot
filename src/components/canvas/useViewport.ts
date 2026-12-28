'use client';

import { useEffect, useState, type RefObject } from 'react';
import type { Point } from './cardGeometry';
import { clampZoom, zoomAt, zoomLimits, type Viewport, type ZoomLimits } from './viewport';

const FLING_DECAY_MS = 260; // time for a fling to lose about 63% of its speed
const FLING_MIN_SPEED = 0.02; // px per ms

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface ViewportControls {
  viewportRef: RefObject<Viewport>;
  fitZoomRef: RefObject<number>;
  limits: () => ZoomLimits;
  /** Ends any animation or fling. */
  stop: () => void;
  animateTo: (target: Viewport, ms?: number) => void;
  /** Zooms by a factor around a screen point, within the limits. */
  zoomBy: (factor: number, at: Point) => void;
  /** Keeps panning at a speed in px per ms, slowing down. */
  fling: (vx: number, vy: number) => void;
}

function createViewportControls(): ViewportControls {
  const viewportRef = { current: { zoom: 1, panX: 0, panY: 0 } };
  const fitZoomRef = { current: 1 };
  const limits = () => zoomLimits(fitZoomRef.current);
  let frame = 0;

  const stop = () => cancelAnimationFrame(frame);

  return {
    viewportRef,
    fitZoomRef,
    limits,
    stop,

    animateTo(target, ms = 320) {
      stop();
      if (prefersReducedMotion()) {
        viewportRef.current = target;
        return;
      }
      const from = viewportRef.current;
      const start = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - start) / ms);
        const eased = 1 - Math.pow(1 - t, 3);
        const mix = (a: number, b: number) => a + (b - a) * eased;
        viewportRef.current = {
          zoom: mix(from.zoom, target.zoom),
          panX: mix(from.panX, target.panX),
          panY: mix(from.panY, target.panY),
        };
        if (t < 1) frame = requestAnimationFrame(step);
      };
      step();
    },

    zoomBy(factor, at) {
      stop();
      const vp = viewportRef.current;
      viewportRef.current = zoomAt(vp, clampZoom(vp.zoom * factor, limits()), at);
    },

    fling(vx, vy) {
      stop();
      if (prefersReducedMotion()) return;
      let last = performance.now();
      const step = () => {
        const now = performance.now();
        const dt = now - last;
        last = now;
        const decay = Math.exp(-dt / FLING_DECAY_MS);
        vx *= decay;
        vy *= decay;
        const vp = viewportRef.current;
        viewportRef.current = { ...vp, panX: vp.panX + vx * dt, panY: vp.panY + vy * dt };
        if (Math.hypot(vx, vy) > FLING_MIN_SPEED) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
  };
}

/** Pan and zoom, kept outside React state because the canvas redraws every frame. */
export function useViewport(): ViewportControls {
  const [controls] = useState(createViewportControls);
  useEffect(() => controls.stop, [controls]);
  return controls;
}
