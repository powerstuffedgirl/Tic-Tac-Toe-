import React from 'react';

interface KissSvgProps {
  className?: string;
  color?: string;
}

/**
 * Hand-drawn cute minimalist lip-print kiss doodle SVG.
 */
export const KissMarkSvg: React.FC<KissSvgProps> = ({
  className = 'w-6 h-6',
  color = '#FF2D55',
}) => (
  <svg
    viewBox="0 0 64 44"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    {/* Upper lip doodle */}
    <path
      d="M7 22C13 13 21 8.5 27.5 13C29.8 14.6 31.2 15.8 32 15.8C32.8 15.8 34.2 14.6 36.5 13C43 8.5 51 13 57 22C49.5 19.5 41.5 21.8 32 21.8C22.5 21.8 14.5 19.5 7 22Z"
      fill={color}
    />
    {/* Lower lip doodle */}
    <path
      d="M10 24.5C17.5 24 25 25.5 32 25.5C39 25.5 46.5 24 54 24.5C49.5 33.8 41.5 38 32 38C22.5 38 14.5 33.8 10 24.5Z"
      fill={color}
      fillOpacity="0.92"
    />
    {/* Cute doodle specular highlight */}
    <path
      d="M23 31.5C27 33.2 31.5 33.5 36 32.5"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeOpacity="0.55"
    />
  </svg>
);

/**
 * Cute doodle outline kiss + tiny sparkle heart for subtle embossing / stickers
 */
export const DoodleHeartSvg: React.FC<KissSvgProps> = ({
  className = 'w-4 h-4',
  color = '#FF5C8A',
}) => (
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
    <path
      d="M16 26.5C16 26.5 5.5 19.5 5.5 12C5.5 8.5 8.2 6 11.4 6C13.6 6 15.2 7.2 16 8.8C16.8 7.2 18.4 6 20.6 6C23.8 6 26.5 8.5 26.5 12C26.5 19.5 16 26.5 16 26.5Z"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={color}
      fillOpacity="0.22"
    />
  </svg>
);

const SCATTERED_KISSES: Array<{
  top: string;
  left: string;
  size: string;
  rot: string;
  color: string;
  kind: 'kiss' | 'heart' | 'xo';
  delay: string;
}> = [
  { top: '6%', left: '4%', size: 'w-11 h-8', rot: '-16deg', color: '#FF2D55', kind: 'kiss', delay: '0s' },
  { top: '12%', left: '89%', size: 'w-12 h-9', rot: '14deg', color: '#FF4F79', kind: 'kiss', delay: '0.6s' },
  { top: '24%', left: '94%', size: 'w-7 h-7', rot: '-12deg', color: '#FF6B9D', kind: 'heart', delay: '1.1s' },
  { top: '19%', left: '46%', size: 'w-9 h-7', rot: '18deg', color: '#FF5C8A', kind: 'kiss', delay: '1.8s' },
  { top: '34%', left: '2.5%', size: 'w-8 h-6', rot: '22deg', color: '#FF6B9D', kind: 'kiss', delay: '0.9s' },
  { top: '44%', left: '91%', size: 'w-10 h-8', rot: '-19deg', color: '#FF2D55', kind: 'kiss', delay: '2.1s' },
  { top: '58%', left: '5%', size: 'w-12 h-9', rot: '-11deg', color: '#FF3B6B', kind: 'kiss', delay: '1.4s' },
  { top: '69%', left: '88%', size: 'w-11 h-8', rot: '15deg', color: '#FF4F79', kind: 'kiss', delay: '0.3s' },
  { top: '82%', left: '8%', size: 'w-10 h-7', rot: '16deg', color: '#FF2D55', kind: 'kiss', delay: '2.5s' },
  { top: '88%', left: '48%', size: 'w-9 h-7', rot: '-14deg', color: '#FF6B9D', kind: 'kiss', delay: '1.6s' },
  { top: '84%', left: '92%', size: 'w-11 h-8', rot: '-21deg', color: '#FF3B6B', kind: 'kiss', delay: '0.8s' },
  { top: '8%', left: '29%', size: 'w-6 h-6', rot: '10deg', color: '#FF7BA9', kind: 'heart', delay: '1.9s' },
  { top: '76%', left: '28%', size: 'w-8 h-6', rot: '-8deg', color: '#FF5C8A', kind: 'kiss', delay: '2.2s' },
  { top: '50%', left: '48%', size: 'w-6 h-6', rot: '8deg', color: '#FF7BA9', kind: 'heart', delay: '1.2s' },
  { top: '15%', left: '68%', size: 'text-lg', rot: '-10deg', color: '#FF4F79', kind: 'xo', delay: '0.4s' },
  { top: '78%', left: '72%', size: 'text-lg', rot: '12deg', color: '#FF4F79', kind: 'xo', delay: '1.7s' },
  { top: '42%', left: '11%', size: 'text-base', rot: '-15deg', color: '#FF6B9D', kind: 'xo', delay: '2.8s' },
];

/**
 * Full-viewport atmospheric doodle kisses layer.
 * Subtle enough to preserve Apple iOS minimal readability while filling the space with cute kisses!
 */
export const KissAtmosphere: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0"
    >
      {SCATTERED_KISSES.map((item, i) => (
        <div
          key={i}
          className="absolute animate-kiss-drift opacity-[0.22] dark:opacity-[0.19]"
          style={
            {
              top: item.top,
              left: item.left,
              '--kiss-rot': item.rot,
              animationDelay: item.delay,
              transform: `rotate(${item.rot})`,
            } as React.CSSProperties
          }
        >
          {item.kind === 'kiss' && (
            <KissMarkSvg className={item.size} color={item.color} />
          )}
          {item.kind === 'heart' && (
            <DoodleHeartSvg className={item.size} color={item.color} />
          )}
          {item.kind === 'xo' && (
            <span
              className={`${item.size} font-bold tracking-wider`}
              style={{ fontFamily: 'var(--font-doodle)', color: item.color }}
            >
              xoxo
            </span>
          )}
        </div>
      ))}
    </div>
  );
};
