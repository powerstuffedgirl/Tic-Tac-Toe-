import React from 'react';
import { KissMarkSvg } from './KissDoodles';

interface BrandEmblemProps {
  compact?: boolean;
}

/**
 * Cute Apple iOS squircle app icon + hand-drawn doodle lockup for Volk's Training Ground.
 */
export const BrandEmblem: React.FC<BrandEmblemProps> = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="flex items-center gap-2.5 select-none">
        <div className="w-9 h-9 rounded-[11px] bg-white dark:bg-[#23232d] border border-[#ff2d55]/20 dark:border-[#ff4f79]/30 shadow-sm flex items-center justify-center shrink-0">
          <KissMarkSvg className="w-6 h-4" color="#FF2D55" />
        </div>
        <span
          className="text-xl font-bold tracking-tight text-[#1d1d22] dark:text-[#f5f5f8] whitespace-nowrap"
          style={{ fontFamily: 'var(--font-doodle)' }}
        >
          Volk&apos;s Training Ground
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 select-none">
      {/* Apple iOS squircle app icon with hand-drawn kiss & game grid doodle */}
      <div className="relative w-16 h-16 rounded-[18px] bg-white dark:bg-[#22222c] border border-black/[0.08] dark:border-white/[0.12] shadow-[0_10px_24px_rgba(255,45,85,0.16)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] flex items-center justify-center shrink-0">
        <svg
          width="48"
          height="48"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          {/* Faint doodle grid */}
          <line x1="24" y1="7" x2="24" y2="41" stroke="#FF2D55" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="7" y1="24" x2="41" y2="24" stroke="#FF2D55" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="3 3" />
          {/* Cute doodle X */}
          <path
            d="M11 11L19 19M19 11L11 19"
            stroke="#FF2D55"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Cute doodle O */}
          <circle
            cx="33"
            cy="33"
            r="5.2"
            stroke="#FF9F0A"
            strokeWidth="3.2"
            fill="#FF9F0A"
            fillOpacity="0.18"
          />
          {/* Tiny lip kiss in top-right quadrant */}
          <path
            d="M27.5 15.5C29.5 12.6 31.8 11.8 33.2 13.2C34.6 11.8 36.9 12.6 38.9 15.5C36.5 14.8 34.8 15.6 33.2 15.6C31.6 15.6 29.9 14.8 27.5 15.5Z"
            fill="#FF2D55"
          />
          <path
            d="M28.4 16.4C30.8 16.2 35.6 16.2 38 16.4C36.8 19.2 35.1 20.5 33.2 20.5C31.3 20.5 29.6 19.2 28.4 16.4Z"
            fill="#FF4F79"
          />
          {/* Tiny sunny dot in bottom-left */}
          <circle cx="15" cy="33" r="4" fill="#FF9F0A" />
        </svg>
        {/* Little cheeky tilted kiss sticker on corner */}
        <div className="absolute -top-2 -right-2.5 rotate-12 pointer-events-none">
          <KissMarkSvg className="w-7 h-5 drop-shadow-sm" color="#FF2D55" />
        </div>
      </div>

      <div>
        <h1
          className="text-4xl sm:text-5xl font-bold tracking-tight text-[#1d1d22] dark:text-[#f5f5f8] leading-[1.02]"
          style={{ fontFamily: 'var(--font-doodle)', textWrap: 'balance' }}
        >
          Volk&apos;s Training Ground
        </h1>
        <p className="mt-1 text-sm sm:text-base text-[#666673] dark:text-[#a2a2b3]">
          Tic-Tac-Toe &amp; Connect Four — Friends Online or God Mode Bot
        </p>
      </div>
    </div>
  );
};
