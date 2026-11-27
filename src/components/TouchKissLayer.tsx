import React, { useEffect, useRef, useState } from 'react';
import { KissMarkSvg } from './KissDoodles';

interface TouchKissItem {
  id: number;
  x: number;
  y: number;
  rot: number;
  size: number;
  color: string;
}

const TOUCH_KISS_COLORS = ['#FF2D55', '#FF4F79', '#E63963', '#FF6B9D'];
const MAX_ACTIVE_KISSES = 20;
const KISS_LIFETIME_MS = 1040;

/**
 * Renders a crisp animated SVG vector kiss mark wherever the user taps or clicks
 * anywhere on the screen. Uses pointer-events-none so UI interactions are never blocked.
 */
export const TouchKissLayer: React.FC = () => {
  const [kisses, setKisses] = useState<TouchKissItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      // Only spawn on primary mouse button or touch/pen taps
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const id = nextIdRef.current++;
      const rot = Math.round(((id * 37) % 36) - 18);
      const size = 32 + ((id * 7) % 12);
      const color = TOUCH_KISS_COLORS[id % TOUCH_KISS_COLORS.length];

      const item: TouchKissItem = {
        id,
        x: e.clientX,
        y: e.clientY,
        rot,
        size,
        color,
      };

      setKisses((prev) => [...prev.slice(-(MAX_ACTIVE_KISSES - 1)), item]);

      const timer = window.setTimeout(() => {
        setKisses((prev) => prev.filter((k) => k.id !== id));
      }, KISS_LIFETIME_MS);
      timersRef.current.push(timer);
    };

    window.addEventListener('pointerdown', handlePointerDown, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      for (const t of timersRef.current) {
        window.clearTimeout(t);
      }
      timersRef.current = [];
    };
  }, []);

  return (
    <div
      data-testid="touch-kiss-layer"
      aria-hidden="true"
      className="fixed inset-0 z-[60] pointer-events-none overflow-hidden select-none"
    >
      {kisses.map((k) => (
        <div
          key={k.id}
          className="fixed animate-touch-kiss drop-shadow-[0_4px_10px_rgba(255,45,85,0.28)]"
          style={
            {
              left: `${k.x}px`,
              top: `${k.y}px`,
              width: `${k.size}px`,
              height: `${Math.round(k.size * 0.72)}px`,
              '--kiss-rot': `${k.rot}deg`,
            } as React.CSSProperties
          }
        >
          <KissMarkSvg className="w-full h-full" color={k.color} />
        </div>
      ))}
    </div>
  );
};
