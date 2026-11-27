import React, { useMemo } from 'react';
import { KissMarkSvg } from './KissDoodles';

export interface KissParticle {
  id: number;
  color: string;
  leftPercent: number;
  widthPx: number;
  durationSec: number;
  delaySec: number;
  swayAPx: number;
  swayBPx: number;
  startRotDeg: number;
  midRotDeg: number;
  endRotDeg: number;
}

const VECTOR_KISS_COLORS = ['#FF2D55', '#FF4F79', '#FF6B9D', '#FF9F0A', '#E63963'];

/**
 * Generates an evenly distributed deterministic set of celebratory vector kiss marks
 * across the viewport width (pure SVG vectors, zero emojis).
 */
export function generateKissParticles(count = 32, seed = 1): KissParticle[] {
  let state = (seed * 2654435761) >>> 0 || 1;
  const nextRand = (): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 10000) / 10000;
  };

  return Array.from({ length: count }, (_, i) => {
    const lane = (i + 0.5) / count;
    const jitter = (nextRand() - 0.5) * (88 / count);
    const leftPercent = Math.max(2, Math.min(96, lane * 92 + 4 + jitter));
    const swayDir = i % 2 === 0 ? 1 : -1;
    const swayMag = 14 + Math.round(nextRand() * 24);

    return {
      id: i,
      color: VECTOR_KISS_COLORS[i % VECTOR_KISS_COLORS.length],
      leftPercent,
      widthPx: 26 + Math.round(nextRand() * 22),
      durationSec: Number((2.4 + nextRand() * 2.1).toFixed(2)),
      delaySec: Number((nextRand() * 2.2).toFixed(2)),
      swayAPx: swayDir * swayMag,
      swayBPx: -swayDir * Math.round(swayMag * 0.9),
      startRotDeg: Math.round((nextRand() - 0.5) * 36),
      midRotDeg: Math.round((nextRand() - 0.5) * 44),
      endRotDeg: Math.round((nextRand() - 0.5) * 60),
    };
  });
}

interface VictoryKissShowerProps {
  active: boolean;
  /** Change this value on each new win to vary particle distribution */
  burstKey?: number;
  /** Number of raining vector kiss marks rendered */
  count?: number;
}

/**
 * Celebratory full-screen overlay that rains animated SVG vector kiss marks
 * whenever a player wins a game (zero emojis). Uses pointer-events-none so
 * modals and boards remain completely clickable.
 */
export const VictoryKissShower: React.FC<VictoryKissShowerProps> = ({
  active,
  burstKey = 1,
  count = 32,
}) => {
  const particles = useMemo(
    () => generateKissParticles(count, burstKey),
    [count, burstKey],
  );

  if (!active) return null;

  return (
    <div
      data-testid="victory-kiss-shower"
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none overflow-hidden select-none"
    >
      {particles.map((p) => (
        <div
          key={`${burstKey}-${p.id}`}
          className="absolute top-0 animate-kiss-rain drop-shadow-[0_4px_10px_rgba(255,45,85,0.28)]"
          style={
            {
              left: `${p.leftPercent}%`,
              width: `${p.widthPx}px`,
              height: `${Math.round(p.widthPx * 0.72)}px`,
              '--fall-duration': `${p.durationSec}s`,
              '--fall-delay': `${p.delaySec}s`,
              '--sway-a': `${p.swayAPx}px`,
              '--sway-b': `${p.swayBPx}px`,
              '--start-rot': `${p.startRotDeg}deg`,
              '--mid-rot': `${p.midRotDeg}deg`,
              '--end-rot': `${p.endRotDeg}deg`,
            } as React.CSSProperties
          }
        >
          <KissMarkSvg className="w-full h-full" color={p.color} />
        </div>
      ))}
    </div>
  );
};
