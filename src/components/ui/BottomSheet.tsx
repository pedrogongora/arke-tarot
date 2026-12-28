'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useWindowHeight } from '@/lib/hooks/useWindowHeight';
import { cn } from '@/lib/utils/cn';
import { sheetHeight, snapAfterDrag, type SheetSnap } from '@/lib/utils/sheetSnap';

const TAP_PX = 5;

interface BottomSheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  title: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** A sheet that rests at three heights. Drag its bar, or tap the bar to open and close it. */
export function BottomSheet({ snap, onSnapChange, title, hint, children, className }: BottomSheetProps) {
  const t = useTranslations('spreadView');
  const windowHeight = useWindowHeight();
  const drag = useRef<{ startY: number; startHeight: number; lastY: number; lastT: number; speed: number } | null>(null);
  const pressed = useRef(false); // the next click repeats a press that was already handled
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const height = dragHeight ?? sheetHeight(snap, windowHeight);
  const isPeek = snap === 'peek';

  const toggle = () => onSnapChange(isPeek ? 'half' : 'peek');

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pressed.current = true;
    drag.current = { startY: e.clientY, startHeight: height, lastY: e.clientY, lastT: e.timeStamp, speed: 0 };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (dragHeight === null && Math.abs(e.clientY - d.startY) < TAP_PX) return;
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) {
      d.speed = (d.lastY - e.clientY) / dt;
      d.lastY = e.clientY;
      d.lastT = e.timeStamp;
    }
    const next = d.startHeight + d.startY - e.clientY;
    setDragHeight(Math.min(Math.max(next, sheetHeight('peek', windowHeight)), sheetHeight('full', windowHeight)));
  };

  const handleRelease = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (dragHeight === null) {
      if (e.type === 'pointerup') toggle();
      return;
    }
    const speed = e.timeStamp - d.lastT > 100 ? 0 : d.speed; // rested before lifting
    setDragHeight(null);
    onSnapChange(snapAfterDrag(snap, dragHeight, speed, windowHeight));
  };

  // For the keyboard (detail 0) and assistive technology. Taps are handled on release instead,
  // because Chrome drops the click of a tap that closely follows a fast swipe.
  const handleClick = (e: React.MouseEvent) => {
    if (e.detail === 0 || !pressed.current) toggle();
    pressed.current = false;
  };

  return (
    <section
      className={cn(
        'glass absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-2xl border-b-0',
        dragHeight === null && 'transition-[height] duration-300 ease-out motion-reduce:transition-none',
        className
      )}
      style={{ height }}
    >
      <button
        type="button"
        aria-expanded={!isPeek}
        title={t(isPeek ? 'openSheet' : 'closeSheet')}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handleRelease}
        onPointerCancel={handleRelease}
        onClick={handleClick}
        className="flex-none h-[72px] px-4 pt-2.5 flex flex-col gap-2.5 cursor-grab touch-none select-none text-left"
      >
        <span className="w-11 h-1 rounded-full bg-muted/50 self-center" />
        <span className="w-full flex items-center justify-between gap-3 text-sm font-semibold text-foreground">
          <span className="truncate">{title}</span>
          {hint && <span className="flex-none text-xs font-medium text-muted tabular-nums">{hint}</span>}
        </span>
      </button>
      <div data-scroll-body className="flex-1 min-h-0 overflow-y-auto overscroll-contain" inert={isPeek && dragHeight === null}>
        {children}
      </div>
    </section>
  );
}
