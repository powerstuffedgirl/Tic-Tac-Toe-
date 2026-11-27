import React, { useEffect, useState } from 'react';
import { getConnectFourDropRow } from '../game/rules';
import type { GameSnapshot, PlayerMark } from '../game/types';
import { KissMarkSvg } from './KissDoodles';

interface ConnectFourBoardProps {
  game: GameSnapshot;
  canInteract: boolean;
  activeMark: PlayerMark;
  onDropColumn: (col: number) => void;
  compact?: boolean;
}

function getDiscSizeClass(cols: number, compact: boolean): string {
  if (compact) {
    if (cols >= 9) return 'w-6 h-6 sm:w-7 sm:h-7';
    if (cols === 8) return 'w-6 h-6 sm:w-7 sm:h-7';
    return 'w-7 h-7 sm:w-8 sm:h-8';
  }
  if (cols >= 9) {
    return 'w-8 h-8 sm:w-11 sm:h-11 md:w-12 md:h-12';
  }
  if (cols === 8) {
    return 'w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14';
  }
  if (cols <= 6) {
    return 'w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16';
  }
  return 'w-10 h-10 sm:w-13 sm:h-13 md:w-15 md:h-15';
}

export const ConnectFourBoard: React.FC<ConnectFourBoardProps> = ({
  game,
  canInteract,
  activeMark,
  onDropColumn,
  compact = false,
}) => {
  const cols = game.cols;
  const rows = game.rows;
  const [selectedCol, setSelectedCol] = useState<number>(Math.floor(cols / 2));
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  // Keep selected column clamped when user switches grid sizes
  const safeSelectedCol = Math.min(selectedCol, cols - 1);
  const previewCol = hoverCol !== null && hoverCol < cols ? hoverCol : safeSelectedCol;

  // Dynamic keyboard support: keys 1..cols + Left/Right arrows + Enter/Space
  useEffect(() => {
    if (!canInteract || compact) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const num = Number(e.key);
      if (e.key.length === 1 && num >= 1 && num <= cols) {
        const col = num - 1;
        setSelectedCol(col);
        if (getConnectFourDropRow(game.board, col) !== -1) {
          onDropColumn(col);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHoverCol(null);
        setSelectedCol((prev) => (Math.min(prev, cols - 1) + cols - 1) % cols);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHoverCol(null);
        setSelectedCol((prev) => (Math.min(prev, cols - 1) + 1) % cols);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const col = hoverCol !== null && hoverCol < cols ? hoverCol : Math.min(selectedCol, cols - 1);
        if (getConnectFourDropRow(game.board, col) !== -1) {
          onDropColumn(col);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [canInteract, cols, compact, game.board, hoverCol, onDropColumn, selectedCol]);

  const winSet = new Set(
    (game.winningLine?.cells ?? []).map(([r, c]) => `${r}-${c}`),
  );

  const discSizeClass = getDiscSizeClass(cols, compact);
  const gapClass =
    cols >= 9
      ? 'gap-1 sm:gap-1.5'
      : cols === 8
        ? 'gap-1 sm:gap-2'
        : 'gap-1.5 sm:gap-2';

  const gridStyle: React.CSSProperties = {
    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
  };

  return (
    <div className="flex flex-col items-center select-none max-w-full" data-testid="connect4-board">
      {/* Hover / Drop preview rail above the board */}
      {!compact && (
        <div
          className={`grid ${gapClass} px-3.5 sm:px-5 pb-2 w-full`}
          style={gridStyle}
          aria-hidden="true"
        >
          {Array.from({ length: cols }, (_, col) => {
            const isFull = getConnectFourDropRow(game.board, col) === -1;
            const showGhost = canInteract && !isFull && previewCol === col;
            return (
              <div
                key={col}
                className="flex flex-col items-center justify-end h-10 sm:h-12"
              >
                {showGhost ? (
                  <div
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-transform duration-150 ${
                      activeMark === 1
                        ? 'bg-[#FF2D55] shadow-[inset_0_3px_5px_rgba(255,215,225,0.55),0_6px_14px_rgba(255,45,85,0.35)]'
                        : 'bg-[#FF9F0A] shadow-[inset_0_3px_5px_rgba(255,244,200,0.6),0_6px_14px_rgba(255,159,10,0.32)]'
                    }`}
                  >
                    <KissMarkSvg className="w-5 h-3.5 opacity-85" color="#FFFFFF" />
                  </div>
                ) : (
                  <span className="font-mono text-[11px] text-[#9b8d94] dark:text-[#707082] mb-1">
                    {col + 1}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Apple-minimal sculpted Connect Four board frame */}
      <div className={`relative ios-c4-frame rounded-[26px] ${compact ? 'p-2.5' : 'p-3 sm:p-4'}`}>
        {/* Cute kiss stickers on frame corners */}
        <div className="absolute -top-3 -right-2 rotate-12 pointer-events-none z-10">
          <KissMarkSvg className="w-8 h-6 opacity-90" color="#FF2D55" />
        </div>
        <div className="absolute -bottom-2.5 -left-2 -rotate-12 pointer-events-none z-10">
          <KissMarkSvg className="w-7 h-5 opacity-80" color="#FF6B9D" />
        </div>

        <div className="rounded-[18px] bg-[#f4eaee] dark:bg-[#131319] p-1.5 sm:p-2.5 shadow-[inset_0_2px_6px_rgba(24,18,22,0.06)] dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.45)]">
          <div
            className={`grid ${gapClass}`}
            style={gridStyle}
            role="group"
            aria-label={`Connect Four ${cols} by ${rows} columns`}
          >
            {Array.from({ length: cols }, (_, col) => {
              const dropRow = getConnectFourDropRow(game.board, col);
              const isColumnPlayable = canInteract && dropRow !== -1;
              const isColHighlighted = isColumnPlayable && previewCol === col;

              return (
                <button
                  key={col}
                  type="button"
                  disabled={!isColumnPlayable}
                  onClick={() => onDropColumn(col)}
                  onMouseEnter={() => {
                    setHoverCol(col);
                    setSelectedCol(col);
                  }}
                  onMouseLeave={() => setHoverCol((prev) => (prev === col ? null : prev))}
                  aria-label={`Drop disc in column ${col + 1}${dropRow === -1 ? ' (Full)' : ''}`}
                  data-col={col}
                  className={[
                    `flex flex-col ${gapClass} rounded-xl p-0.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff2d55]`,
                    isColHighlighted
                      ? 'bg-[#ff2d55]/[0.08] dark:bg-[#ff375f]/[0.12]'
                      : 'bg-transparent',
                    isColumnPlayable ? 'cursor-pointer' : 'cursor-default',
                  ].join(' ')}
                >
                  {Array.from({ length: rows }, (_, row) => {
                    const cell = game.board[row]?.[col] ?? 0;
                    const isWinning = winSet.has(`${row}-${col}`);
                    const isLastDrop =
                      game.lastMove?.row === row && game.lastMove?.col === col;
                    const isTargetPreview =
                      isColHighlighted && row === dropRow && cell === 0;

                    const dropStart = `-${(row + 1.4) * 112}%`;
                    const dropDuration = `${165 + row * 34}ms`;

                    return (
                      <div
                        key={row}
                        className={`relative ${discSizeClass} rounded-full bg-white/95 dark:bg-[#1d1d26] shadow-[inset_0_2px_5px_rgba(32,18,26,0.12)] dark:shadow-[inset_0_3px_7px_rgba(0,0,0,0.62)] border border-black/[0.04] dark:border-white/[0.05] flex items-center justify-center overflow-visible`}
                      >
                        {/* Soft landing preview ring */}
                        {isTargetPreview && (
                          <div
                            className={`w-[82%] h-[82%] rounded-full border-2 border-dashed ${
                              activeMark === 1
                                ? 'border-[#FF2D55]/60 bg-[#FF2D55]/12'
                                : 'border-[#FF9F0A]/65 bg-[#FF9F0A]/14'
                            }`}
                          />
                        )}

                        {/* Placed Tactile Kiss Disc */}
                        {cell !== 0 && (
                          <div
                            key={`${row}-${col}-${cell}-${isLastDrop ? game.moveCount : 'static'}`}
                            style={
                              isLastDrop
                                ? ({
                                    '--drop-start': dropStart,
                                    '--drop-duration': dropDuration,
                                  } as React.CSSProperties)
                                : undefined
                            }
                            className={[
                              'w-[92%] h-[92%] rounded-full flex items-center justify-center',
                              isLastDrop ? 'animate-disc-drop' : '',
                              isWinning
                                ? 'animate-win-pulse ring-[3px] ring-[#1d1d22] dark:ring-white'
                                : '',
                              cell === 1
                                ? 'bg-[#FF2D55] shadow-[inset_0_4px_6px_rgba(255,215,225,0.5),inset_0_-3px_6px_rgba(165,12,48,0.45)]'
                                : 'bg-[#FF9F0A] shadow-[inset_0_4px_6px_rgba(255,244,205,0.6),inset_0_-3px_6px_rgba(165,92,0,0.42)]',
                            ].join(' ')}
                          >
                            {/* Subtle kiss-mark embossed on every token! */}
                            <KissMarkSvg
                              className="w-[56%] h-[42%] opacity-65"
                              color="#FFFFFF"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Minimal iOS base shadow plinth */}
      {!compact && (
        <div
          aria-hidden="true"
          className="w-[88%] h-2.5 rounded-b-xl bg-[#eadbe1] dark:bg-[#23232f] border-x border-b border-black/[0.06] dark:border-white/[0.08]"
        />
      )}
    </div>
  );
};
