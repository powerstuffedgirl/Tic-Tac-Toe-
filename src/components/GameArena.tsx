import React, { useState } from 'react';
import { Check, Copy, Moon, Pause, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import {
  CONNECT_FOUR_GRID_LIST,
  CONNECT_FOUR_GRIDS,
  type BotDifficulty,
  type ConnectFourGridId,
  type GameSnapshot,
  type GameType,
  type PlayMode,
  type PlayerMark,
  type RoomStatePayload,
  type ScoreBoard,
  type ThemeMode,
} from '../game/types';
import { TicTacToeBoard } from './TicTacToeBoard';
import { ConnectFourBoard } from './ConnectFourBoard';
import { KissAtmosphere, KissMarkSvg } from './KissDoodles';

interface GameArenaProps {
  game: GameSnapshot;
  playMode: PlayMode;
  difficulty: BotDifficulty;
  mySlot: PlayerMark;
  p1Name: string;
  p2Name: string;
  scores: ScoreBoard;
  botThinking: boolean;
  muted: boolean;
  theme: ThemeMode;
  room: RoomStatePayload | null;
  boardInspected: boolean;
  onMakeMove: (move: { row?: number; col: number }) => void;
  onToggleMute: () => void;
  onToggleTheme: () => void;
  onOpenPause: () => void;
  onQuickRestart: () => void;
  onReopenGameOver: () => void;
  onSwitchGame: (next: GameType, grid?: ConnectFourGridId) => void;
}

export const GameArena: React.FC<GameArenaProps> = ({
  game,
  playMode,
  difficulty,
  mySlot,
  p1Name,
  p2Name,
  scores,
  botThinking,
  muted,
  theme,
  room,
  boardInspected,
  onMakeMove,
  onToggleMute,
  onToggleTheme,
  onOpenPause,
  onQuickRestart,
  onReopenGameOver,
  onSwitchGame,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  const isMyTurn =
    game.winner === null &&
    game.currentTurn === mySlot &&
    !botThinking &&
    (playMode === 'bot' || room?.status === 'playing');

  const opponentSlot: PlayerMark = mySlot === 1 ? 2 : 1;
  const opponentDisconnected =
    playMode === 'online' &&
    room &&
    room.players[opponentSlot] &&
    !room.players[opponentSlot]?.connected;

  const turnStatusText = (() => {
    if (game.winner === 'draw') return 'Match Drawn';
    if (game.winner === 1) return `${p1Name} Wins`;
    if (game.winner === 2) return `${p2Name} Wins`;
    if (botThinking) {
      return difficulty === 'god' ? 'God Bot Thinking…' : 'Bot Thinking…';
    }
    if (opponentDisconnected) return 'Friend Reconnecting…';
    if (game.currentTurn === mySlot) return 'Your Turn';
    return `${game.currentTurn === 1 ? p1Name : p2Name}'s Turn`;
  })();

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
    } catch {
      // ignore fallback
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1600);
  };

  const p1Active = game.winner === null && game.currentTurn === 1;
  const p2Active = game.winner === null && game.currentTurn === 2;
  const gridLabel =
    game.gameType === 'tictactoe'
      ? 'Tic-Tac-Toe'
      : `Connect Four · ${CONNECT_FOUR_GRIDS[game.connect4Grid]?.shortLabel ?? `${game.cols}×${game.rows}`}`;

  return (
    <div className="relative volk-canvas min-h-screen w-full flex flex-col justify-between px-3 sm:px-8 py-3.5 sm:py-5 overflow-x-hidden">
      <KissAtmosphere />

      {/* Unified Perimeter Top HUD Strip (Apple iOS minimal) */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
        <div className="flex items-center justify-between sm:contents gap-2">
          {/* Left: Scoreboard & Player Nameplates */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            {/* Player 1 (Kiss Rose) */}
            <div
              className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl transition-all min-w-0 ${
                p1Active
                  ? 'bg-white dark:bg-[#2a1c22] ring-2 ring-[#ff2d55] shadow-sm'
                  : 'bg-white/85 dark:bg-[#1c1c24]/90 border border-black/[0.07] dark:border-white/[0.09]'
              }`}
            >
              <KissMarkSvg className="w-4 h-3 shrink-0" color="#FF2D55" />
              <div className="leading-tight min-w-0">
                <span className="block text-[11px] text-[#6d6469] dark:text-[#a2a2b3] max-w-[68px] sm:max-w-[100px] truncate">
                  {p1Name}
                  {playMode === 'online' && mySlot === 1 ? ' (You)' : ''}
                </span>
                <span
                  className="font-mono text-base sm:text-lg font-bold text-[#1d1d22] dark:text-[#f5f5f8] tabular-nums"
                  data-testid="score-p1"
                >
                  {scores.p1}
                </span>
              </div>
            </div>

            <span
              className="text-xs text-[#9c8c94] dark:text-[#6f6f82] select-none shrink-0"
              style={{ fontFamily: 'var(--font-doodle)' }}
              aria-hidden="true"
            >
              vs
            </span>

            {/* Player 2 (Sunny Gold) */}
            <div
              className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl transition-all min-w-0 ${
                p2Active
                  ? 'bg-white dark:bg-[#2a2417] ring-2 ring-[#ff9f0a] shadow-sm'
                  : 'bg-white/85 dark:bg-[#1c1c24]/90 border border-black/[0.07] dark:border-white/[0.09]'
              }`}
            >
              <KissMarkSvg className="w-4 h-3 shrink-0" color="#FF9F0A" />
              <div className="leading-tight min-w-0">
                <span className="block text-[11px] text-[#6d6469] dark:text-[#a2a2b3] max-w-[68px] sm:max-w-[105px] truncate">
                  {p2Name}
                  {playMode === 'online' && mySlot === 2 ? ' (You)' : ''}
                </span>
                <span
                  className="font-mono text-base sm:text-lg font-bold text-[#1d1d22] dark:text-[#f5f5f8] tabular-nums"
                  data-testid="score-p2"
                >
                  {scores.p2}
                </span>
              </div>
            </div>
          </div>

          {/* Right: iOS Square Utility Buttons (Theme, Mute [M], Restart [R], Pause [P]) */}
          <div className="sm:order-3 flex items-center gap-1.5 shrink-0">
            {/* Desktop quick game toggle */}
            <div
              className="hidden lg:flex items-center gap-1 p-1 rounded-[12px] bg-[#f2eaed]/90 dark:bg-[#1a1a22] border border-black/[0.05] dark:border-white/[0.08] mr-1"
              role="group"
              aria-label="Quick switch game"
            >
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (game.gameType !== 'tictactoe') onSwitchGame('tictactoe');
                }}
                aria-pressed={game.gameType === 'tictactoe'}
                className={`px-2.5 py-1 rounded-[8px] text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  game.gameType === 'tictactoe'
                    ? 'bg-white dark:bg-[#2b2b36] text-[#1d1d22] dark:text-white shadow-xs'
                    : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                }`}
              >
                Tic-Tac-Toe
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (game.gameType !== 'connect4') onSwitchGame('connect4', game.connect4Grid);
                }}
                aria-pressed={game.gameType === 'connect4'}
                className={`px-2.5 py-1 rounded-[8px] text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                  game.gameType === 'connect4'
                    ? 'bg-white dark:bg-[#2b2b36] text-[#1d1d22] dark:text-white shadow-xs'
                    : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                }`}
              >
                Connect Four
              </button>
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="theme-toggle"
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTheme();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/90 dark:bg-[#1e1e27] hover:bg-white dark:hover:bg-[#282834] border border-black/[0.08] dark:border-white/[0.1] shadow-xs flex items-center justify-center text-[#1d1d22] dark:text-[#f5f5f8] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF9F0A]" />
              ) : (
                <Moon className="w-4 h-4 text-[#FF2D55]" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
              title={muted ? 'Unmute (M)' : 'Mute (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/90 dark:bg-[#1e1e27] hover:bg-white dark:hover:bg-[#282834] border border-black/[0.08] dark:border-white/[0.1] shadow-xs flex items-center justify-center text-[#1d1d22] dark:text-[#f5f5f8] transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {playMode === 'bot' && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Restart board (R)"
                title="Restart (R)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onQuickRestart();
                }}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/90 dark:bg-[#1e1e27] hover:bg-white dark:hover:bg-[#282834] border border-black/[0.08] dark:border-white/[0.1] shadow-xs flex items-center justify-center text-[#1d1d22] dark:text-[#f5f5f8] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause menu (P or Escape)"
              title="Pause (P / Esc)"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenPause();
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/90 dark:bg-[#1e1e27] hover:bg-white dark:hover:bg-[#282834] border border-black/[0.08] dark:border-white/[0.1] shadow-xs flex items-center justify-center text-[#1d1d22] dark:text-[#f5f5f8] transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center: Live Turn Status & Board Info */}
        <div className="sm:order-2 flex items-center justify-center gap-3 text-center">
          <div className="flex flex-col items-center">
            <span
              data-testid="turn-status"
              className={`text-lg sm:text-xl font-bold leading-tight ${
                game.winner !== null
                  ? 'text-[#ff2d55] dark:text-[#ff5c7c]'
                  : isMyTurn
                    ? 'text-[#1d1d22] dark:text-[#f5f5f8]'
                    : 'text-[#7b7076] dark:text-[#9a9aad]'
              }`}
              style={{ fontFamily: 'var(--font-doodle)' }}
            >
              {turnStatusText}
            </span>
            <div className="flex items-center gap-2 text-xs text-[#7c7077] dark:text-[#8b8b9e]">
              <span>{gridLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Move {game.moveCount}</span>
              {playMode === 'online' && room && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 font-mono text-[#ff2d55] dark:text-[#ff5c7c] hover:underline cursor-pointer"
                    title="Copy Room Code"
                  >
                    <span>{room.code}</span>
                    {copiedCode ? (
                      <Check className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3" aria-hidden="true" />
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Center Stage: Dominant Focal Game Board */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center py-3 sm:py-4">
        {game.gameType === 'tictactoe' ? (
          <TicTacToeBoard
            game={game}
            canInteract={isMyTurn}
            activeMark={mySlot}
            onSelectCell={(row, col) => onMakeMove({ row, col })}
          />
        ) : (
          <>
            <ConnectFourBoard
              game={game}
              canInteract={isMyTurn}
              activeMark={mySlot}
              onDropColumn={(col) => onMakeMove({ col })}
            />

            {/* Clean Apple iOS Grid Size Switcher under Connect Four board */}
            <div
              className="mt-4 inline-flex items-center gap-1 p-1 rounded-[14px] bg-white/85 dark:bg-[#1c1c24]/90 border border-black/[0.07] dark:border-white/[0.09] shadow-xs"
              role="group"
              aria-label="Switch Connect Four grid size"
            >
              {CONNECT_FOUR_GRID_LIST.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (game.connect4Grid !== opt.id) {
                      onSwitchGame('connect4', opt.id);
                    }
                  }}
                  aria-pressed={game.connect4Grid === opt.id}
                  className={`px-2.5 sm:px-3 py-1 rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    game.connect4Grid === opt.id
                      ? 'bg-[#ff2d55] text-white shadow-xs'
                      : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          </>
        )}

        {game.winner !== null && boardInspected && (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={onReopenGameOver}
              className="px-5 py-2.5 rounded-2xl bg-[#ff2d55] hover:bg-[#e82248] text-white font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer shadow-sm"
            >
              Show Match Summary
            </button>
          </div>
        )}
      </main>

      {/* Quiet bottom keyboard cue */}
      <div className="relative z-10 text-center text-xs text-[#8d7f86] dark:text-[#78788b] select-none">
        {game.gameType === 'tictactoe'
          ? playMode === 'bot'
            ? 'Click square or press 1–9 · R Restart · Esc Pause'
            : 'Click square or press 1–9 · Esc Pause'
          : playMode === 'bot'
            ? `Click column or press 1–${game.cols} / Arrows + Enter · R Restart · Esc Pause`
            : `Click column or press 1–${game.cols} / Arrows + Enter · Esc Pause`}
      </div>
    </div>
  );
};
