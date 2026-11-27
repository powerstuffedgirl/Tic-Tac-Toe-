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
