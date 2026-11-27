import React, { useMemo } from 'react';

export interface KissParticle {
  id: number;
  emoji: string;
  leftPercent: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  swayAPx: number;
  swayBPx: number;
  startRotDeg: number;
  midRotDeg: number;
  endRotDeg: number;
}

const KISS_EMOJIS = ['💋', '💋', '😘', '💋', '😚', '💋'];

/**
 * Generates an evenly distributed deterministic set of celebratory kiss particles
 * across the viewport width so the rain feels lush without clumping.
 */
export function generateKissParticles(count = 34, seed = 1): KissParticle[] {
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
      emoji: KISS_EMOJIS[i % KISS_EMOJIS.length],
      leftPercent,
      sizePx: 22 + Math.round(nextRand() * 20),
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
  /** Number of floating/raining kiss emojis rendered */
  count?: number;
}

/**
 * Celebratory full-screen overlay that rains and floats animated kiss emojis
 * whenever a player wins a game. Uses pointer-events-none so modals and boards
 * remain completely clickable.
 */
export const VictoryKissShower: React.FC<VictoryKissShowerProps> = ({
  active,
  burstKey = 1,
  count = 34,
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
        <span
          key={`${burstKey}-${p.id}`}
          className="absolute top-0 animate-kiss-rain leading-none drop-shadow-[0_4px_10px_rgba(255,45,85,0.28)]"
          style={
            {
              left: `${p.leftPercent}%`,
              fontSize: `${p.sizePx}px`,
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
          {p.emoji}
        </span>
      ))}
    </div>
  );
};
