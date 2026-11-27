import React, { useEffect, useState } from 'react';
import type { GameSnapshot, PlayerMark } from '../game/types';
import { KissMarkSvg } from './KissDoodles';

interface TicTacToeBoardProps {
  game: GameSnapshot;
  canInteract: boolean;
  activeMark: PlayerMark;
  onSelectCell: (row: number, col: number) => void;
  compact?: boolean;
}

function getLineCoords(cells: Array<[number, number]>): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
} {
  const first = cells[0];
  const last = cells[cells.length - 1];
  const center = (idx: number) => idx * 100 + 50;
  return {
    x1: center(first[1]),
    y1: center(first[0]),
    x2: center(last[1]),
    y2: center(last[0]),
  };
}

export const TicTacToeBoard: React.FC<TicTacToeBoardProps> = ({
  game,
  canInteract,
  activeMark,
  onSelectCell,
  compact = false,
}) => {
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  useEffect(() => {
    if (!canInteract || compact) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '9') {
        const index = Number(e.key) - 1;
        const row = Math.floor(index / 3);
        const col = index % 3;
        if (game.board[row][col] === 0) {
          onSelectCell(row, col);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canInteract, compact, game.board, onSelectCell]);

  const winSet = new Set(
    (game.winningLine?.cells ?? []).map(([r, c]) => `${r}-${c}`),
  );

  const strike = game.winningLine ? getLineCoords(game.winningLine.cells) : null;

  return (
    <div
      className={`relative ios-board-shell rounded-[28px] ${compact ? 'p-3.5' : 'p-4 sm:p-5'} select-none`}
      data-testid="tictactoe-board"
    >
      {/* Cute tilted kiss sticker tucked on board rim */}
      <div className="absolute -top-3 -right-2 rotate-12 pointer-events-none z-10">
        <KissMarkSvg className="w-8 h-6 opacity-90" color="#FF2D55" />
      </div>
      <div className="absolute -bottom-2.5 -left-2 -rotate-15 pointer-events-none z-10">
        <KissMarkSvg className="w-7 h-5 opacity-80" color="#FF6B9D" />
      </div>

      <div className="relative rounded-[20px] bg-[#f4edf0] dark:bg-[#14141a] p-2.5 sm:p-3">
        <div
          className={`grid grid-cols-3 ${compact ? 'gap-2' : 'gap-2.5 sm:gap-3'}`}
          role="grid"
          aria-label="Tic-Tac-Toe board"
        >
          {game.board.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const key = `${r}-${c}`;
              const isEmpty = cell === 0;
              const isWinning = winSet.has(key);
              const isLast =
                game.lastMove?.row === r && game.lastMove?.col === c;
              const isHovering = hoveredCell === key && isEmpty && canInteract;
              const pieceLabel = cell === 1 ? 'X' : cell === 2 ? 'O' : 'Empty';
              const cellNumber = r * 3 + c + 1;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={!canInteract || !isEmpty}
                  onClick={() => onSelectCell(r, c)}
                  onMouseEnter={() => setHoveredCell(key)}
                  onMouseLeave={() => setHoveredCell((prev) => (prev === key ? null : prev))}
                  aria-label={`Row ${r + 1}, Column ${c + 1}, ${pieceLabel}`}
                  data-cell={`${r}-${c}`}
                  className={[
                    'relative flex items-center justify-center rounded-2xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff2d55]',
                    compact
                      ? 'w-20 h-20 sm:w-24 sm:h-24'
                      : 'w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36',
                    isWinning
                      ? 'bg-[#ffe6ed] dark:bg-[#3a1d28] border-2 border-[#ff2d55] shadow-sm'
                      : isLast
                        ? 'bg-white dark:bg-[#252530] border border-[#ff2d55]/45 shadow-sm'
                        : 'bg-white/95 dark:bg-[#1e1e27] border border-black/[0.06] dark:border-white/[0.08] shadow-[0_2px_6px_rgba(24,18,22,0.04)]',
                    canInteract && isEmpty
                      ? 'cursor-pointer hover:bg-[#fff6f8] dark:hover:bg-[#272733] hover:border-[#ff2d55]/35 active:scale-[0.97]'
                      : 'cursor-default',
                  ].join(' ')}
                >
                  {/* Subtle keypad hint */}
                  {!compact && isEmpty && canInteract && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 left-2.5 font-mono text-[11px] text-[#b4a6ad] dark:text-[#626273] pointer-events-none"
                    >
                      {cellNumber}
                    </span>
                  )}

                  {/* Hand-drawn doodle X (Kiss Rose) */}
                  {cell === 1 && (
                    <svg
                      viewBox="0 0 80 80"
                      className={`${compact ? 'w-12 h-12' : 'w-16 h-16 sm:w-20 sm:h-20'} animate-mark-pop ${isWinning ? 'animate-win-pulse' : ''}`}
                      aria-hidden="true"
                    >
                      <path
                        d="M19 19C30 31 50 50 61 61M61 19C50 31 30 50 19 61"
                        stroke="#FF2D55"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                      <path
                        d="M21 19C32 30 50 48 60 58"
                        stroke="#FF9BB0"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        opacity="0.6"
                      />
                    </svg>
                  )}

                  {/* Hand-drawn doodle O (Apple Sunny Amber) */}
                  {cell === 2 && (
                    <svg
                      viewBox="0 0 80 80"
                      className={`${compact ? 'w-12 h-12' : 'w-16 h-16 sm:w-20 sm:h-20'} animate-mark-pop ${isWinning ? 'animate-win-pulse' : ''}`}
                      aria-hidden="true"
                    >
                      <circle
                        cx="40"
                        cy="40"
                        r="22"
                        fill="none"
                        stroke="#FF9F0A"
                        strokeWidth="10"
                        strokeLinecap="round"
                      />
                      <path
                        d="M28 24C34 20 44 19 52 24"
                        fill="none"
                        stroke="#FFE29E"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        opacity="0.7"
                      />
                    </svg>
                  )}

                  {/* Ghost hover preview */}
                  {isHovering && activeMark === 1 && (
                    <svg
                      viewBox="0 0 80 80"
                      className={`${compact ? 'w-12 h-12' : 'w-16 h-16 sm:w-20 sm:h-20'} opacity-28 pointer-events-none`}
                      aria-hidden="true"
                    >
                      <path
                        d="M19 19L61 61M61 19L19 61"
                        stroke="#FF2D55"
                        strokeWidth="9"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  {isHovering && activeMark === 2 && (
                    <svg
                      viewBox="0 0 80 80"
                      className={`${compact ? 'w-12 h-12' : 'w-16 h-16 sm:w-20 sm:h-20'} opacity-28 pointer-events-none`}
                      aria-hidden="true"
                    >
                      <circle
                        cx="40"
                        cy="40"
                        r="22"
                        fill="none"
                        stroke="#FF9F0A"
                        strokeWidth="9"
                      />
                    </svg>
                  )}
                </button>
              );
            }),
          )}
        </div>

        {/* Victory strike line */}
        {strike && (
          <svg
            viewBox="0 0 300 300"
            className="absolute inset-2.5 sm:inset-3 w-[calc(100%-1.25rem)] sm:w-[calc(100%-1.5rem)] h-[calc(100%-1.25rem)] sm:h-[calc(100%-1.5rem)] pointer-events-none"
            aria-hidden="true"
          >
            <line
              x1={strike.x1}
              y1={strike.y1}
              x2={strike.x2}
              y2={strike.y2}
              stroke="#FF2D55"
              strokeWidth="7"
              strokeLinecap="round"
              opacity="0.9"
            />
          </svg>
        )}
      </div>
    </div>
  );
};
