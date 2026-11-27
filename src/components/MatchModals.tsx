import React, { useState } from 'react';
import { Check, Copy, Link2, RotateCcw, Trophy } from 'lucide-react';
import {
  CONNECT_FOUR_GRID_LIST,
  type ConnectFourGridId,
  type GameSnapshot,
  type GameType,
  type PlayMode,
  type PlayerMark,
  type RoomStatePayload,
  type ScoreBoard,
} from '../game/types';
import { KissMarkSvg } from './KissDoodles';

interface WaitingOverlayProps {
  room: RoomStatePayload;
  onSwitchGame: (gameType: GameType, grid?: ConnectFourGridId) => void;
  onLeave: () => void;
}

export const WaitingRoomModal: React.FC<WaitingOverlayProps> = ({
  room,
  onSwitchGame,
  onLeave,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${room.code}`
      : `?room=${room.code}`;

  const copyText = async (text: string, which: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    if (which === 'code') {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 dark:bg-black/70 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="waiting-room-heading"
    >
      <div className="relative w-full max-w-md ios-card rounded-[28px] p-6 sm:p-7">
        <div className="absolute -top-3 -right-2 rotate-12 pointer-events-none">
          <KissMarkSvg className="w-9 h-7" color="#FF2D55" />
        </div>

        <h2
          id="waiting-room-heading"
          className="text-3xl font-bold text-[#1d1d22] dark:text-[#f5f5f8]"
          style={{ fontFamily: 'var(--font-doodle)' }}
        >
          Waiting for Friend
        </h2>
        <p className="mt-1 text-sm text-[#686876] dark:text-[#9c9cad]">
          Share this code or link so your friend can join from another device.
        </p>

        {/* Big Monospace Room Code */}
        <div className="mt-5 rounded-2xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.06] dark:border-white/[0.08] p-4 flex items-center justify-between gap-3">
          <div>
            <span className="block text-xs text-[#7c7077] dark:text-[#8b8b9e]">Room Code</span>
            <span
              data-testid="room-code-display"
              className="font-mono text-3xl font-bold tracking-[0.2em] text-[#ff2d55] dark:text-[#ff4f79] tabular-nums"
            >
              {room.code}
            </span>
          </div>
          <button
            type="button"
            onClick={() => copyText(room.code, 'code')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#262632] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1d1d22] dark:text-white whitespace-nowrap transition-colors cursor-pointer shadow-xs"
          >
            {copiedCode ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#ff2d55]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>

        {/* Copy Shareable Invite Link */}
        <button
          type="button"
          onClick={() => copyText(inviteUrl, 'link')}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#ff2d55] hover:bg-[#e82248] text-white font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer shadow-[0_8px_20px_rgba(255,45,85,0.26)]"
        >
          {copiedLink ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Invite Link Copied</span>
            </>
          ) : (
            <>
              <Link2 className="w-4 h-4" aria-hidden="true" />
              <span>Copy Invite Link</span>
            </>
          )}
        </button>

        {/* Game & Grid Switcher inside waiting room */}
        <div className="mt-5 pt-4 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2.5">
          <span className="block text-xs font-semibold text-[#686876] dark:text-[#9c9cad]">
            Game Selected
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-[12px] bg-[#f2eaed] dark:bg-[#14141a]">
            <button
              type="button"
              onClick={() => onSwitchGame('tictactoe')}
              aria-pressed={room.gameType === 'tictactoe'}
              className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap cursor-pointer ${
                room.gameType === 'tictactoe'
                  ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-xs'
                  : 'text-[#6e6e7c] dark:text-[#9898aa]'
              }`}
            >
              Tic-Tac-Toe
            </button>
            <button
              type="button"
              onClick={() => onSwitchGame('connect4', room.connect4Grid)}
              aria-pressed={room.gameType === 'connect4'}
              className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap cursor-pointer ${
                room.gameType === 'connect4'
                  ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-xs'
                  : 'text-[#6e6e7c] dark:text-[#9898aa]'
              }`}
            >
              Connect Four
            </button>
          </div>

          {room.gameType === 'connect4' && (
            <div className="grid grid-cols-4 gap-1 p-1 rounded-[12px] bg-[#f2eaed] dark:bg-[#14141a]">
              {CONNECT_FOUR_GRID_LIST.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSwitchGame('connect4', opt.id)}
                  aria-pressed={room.connect4Grid === opt.id}
                  className={`px-2 py-1.5 rounded-[8px] text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    room.connect4Grid === opt.id
                      ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-xs'
                      : 'text-[#6e6e7c] dark:text-[#9898aa]'
                  }`}
                >
                  {opt.id}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onLeave}
            className="px-4 py-2 rounded-xl text-sm font-medium text-[#686876] dark:text-[#9c9cad] hover:text-[#1d1d22] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            Cancel Room
          </button>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  playMode: PlayMode;
  gameType: GameType;
  connect4Grid: ConnectFourGridId;
  onResume: () => void;
  onRestart: () => void;
  onSwitchGame: (next: GameType, grid?: ConnectFourGridId) => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  playMode,
  gameType,
  connect4Grid,
  onResume,
  onRestart,
  onSwitchGame,
  onQuitToTitle,
}) => {
  const otherGame: GameType = gameType === 'tictactoe' ? 'connect4' : 'tictactoe';
  const otherGameLabel = otherGame === 'connect4' ? 'Connect Four' : 'Tic-Tac-Toe';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 dark:bg-black/70 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
    >
      <div className="relative w-full max-w-sm ios-card rounded-[28px] p-6">
        <div className="absolute -top-3 -right-2 rotate-12 pointer-events-none">
          <KissMarkSvg className="w-8 h-6" color="#FF2D55" />
        </div>

        <h2
          id="pause-heading"
          className="text-3xl font-bold text-[#1d1d22] dark:text-[#f5f5f8]"
          style={{ fontFamily: 'var(--font-doodle)' }}
        >
          Match Paused
        </h2>
        <p className="mt-1 text-sm text-[#686876] dark:text-[#9c9cad]">
          {playMode === 'online'
            ? 'Your room stays open while paused.'
            : 'Take a quick breather or swap boards anytime.'}
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full px-4 py-3 rounded-2xl bg-[#ff2d55] hover:bg-[#e82248] text-white font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer shadow-[0_8px_18px_rgba(255,45,85,0.24)]"
          >
            Resume Match
          </button>
          {playMode === 'bot' && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full px-4 py-2.5 rounded-2xl bg-[#f3ebee] dark:bg-[#262632] hover:bg-[#ebe0e5] dark:hover:bg-[#313140] text-[#1d1d22] dark:text-white font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer"
            >
              Restart Board
            </button>
          )}
          <button
            type="button"
            onClick={() => onSwitchGame(otherGame, connect4Grid)}
            className="w-full px-4 py-2.5 rounded-2xl bg-[#f3ebee] dark:bg-[#262632] hover:bg-[#ebe0e5] dark:hover:bg-[#313140] text-[#1d1d22] dark:text-white font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer"
          >
            Switch to {otherGameLabel}
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full px-4 py-2.5 rounded-2xl text-[#686876] dark:text-[#9c9cad] hover:text-[#1d1d22] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] font-medium text-sm whitespace-nowrap transition-colors cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  game: GameSnapshot;
  playMode: PlayMode;
  mySlot: PlayerMark;
  p1Name: string;
  p2Name: string;
  scores: ScoreBoard;
  room: RoomStatePayload | null;
  onPlayAgain: () => void;
  onSwitchGame: (next: GameType, grid?: ConnectFourGridId) => void;
  onInspectBoard: () => void;
  onQuitToTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  game,
  playMode,
  mySlot,
  p1Name,
  p2Name,
  scores,
  room,
  onPlayAgain,
  onSwitchGame,
  onInspectBoard,
  onQuitToTitle,
}) => {
  const otherGame: GameType = game.gameType === 'tictactoe' ? 'connect4' : 'tictactoe';
  const otherGameLabel = otherGame === 'connect4' ? 'Connect Four' : 'Tic-Tac-Toe';

  const isDraw = game.winner === 'draw';
  const iWon = !isDraw && game.winner === mySlot;
  const winnerName = game.winner === 1 ? p1Name : p2Name;

  const headline = isDraw
    ? 'Drawn Match'
    : iWon
      ? 'Sweet Victory!'
      : `${winnerName} Wins`;

  const subtitle = isDraw
    ? 'Nobody budged — super clean defense!'
    : iWon
      ? `You beat ${mySlot === 1 ? p2Name : p1Name} in ${game.moveCount} moves.`
      : `${winnerName} sealed the board in ${game.moveCount} moves.`;

  const myRematchReady =
    playMode === 'online' && room ? Boolean(room.players[mySlot]?.wantsRematch) : false;
  const oppSlot: PlayerMark = mySlot === 1 ? 2 : 1;
  const oppRematchReady =
    playMode === 'online' && room ? Boolean(room.players[oppSlot]?.wantsRematch) : false;

  const rematchLabel =
    playMode === 'online'
      ? myRematchReady
        ? 'Waiting for Friend…'
        : oppRematchReady
          ? 'Accept Rematch'
          : 'Request Rematch'
      : 'Play Again';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 dark:bg-black/70 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-heading"
    >
      <div className="relative w-full max-w-md ios-card rounded-[28px] p-6 sm:p-7">
        {/* Cute celebratory kiss marks on corners */}
        <div className="absolute -top-3.5 -right-2 rotate-14 pointer-events-none">
          <KissMarkSvg className="w-10 h-7" color="#FF2D55" />
        </div>
        <div className="absolute -bottom-3 -left-2 -rotate-14 pointer-events-none">
          <KissMarkSvg className="w-8 h-6 opacity-85" color="#FF6B9D" />
        </div>

        <div className="flex items-center gap-3.5">
          {!isDraw && (
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                iWon
                  ? 'bg-[#ffe6ed] dark:bg-[#3a1a26] text-[#ff2d55]'
                  : 'bg-[#fff2d9] dark:bg-[#382b15] text-[#ff9f0a]'
              }`}
              aria-hidden="true"
            >
              <Trophy className="w-5 h-5" />
            </div>
          )}
          <div>
            <h2
              id="gameover-heading"
              className="text-3xl font-bold text-[#1d1d22] dark:text-[#f5f5f8]"
              style={{ fontFamily: 'var(--font-doodle)' }}
            >
              {headline}
            </h2>
            <p className="text-sm text-[#686876] dark:text-[#9c9cad] mt-0.5">{subtitle}</p>
          </div>
        </div>

        {/* Frozen Match Metrics */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.05] dark:border-white/[0.07] py-3 px-2">
            <span className="block text-[11px] text-[#756b71] dark:text-[#9090a4] truncate">
              {p1Name}
            </span>
            <span className="mt-0.5 block font-mono text-2xl font-bold text-[#ff2d55] tabular-nums">
              {scores.p1}
            </span>
          </div>
          <div className="rounded-2xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.05] dark:border-white/[0.07] py-3 px-2">
            <span className="block text-[11px] text-[#756b71] dark:text-[#9090a4]">Draws</span>
            <span className="mt-0.5 block font-mono text-2xl font-bold text-[#1d1d22] dark:text-[#f5f5f8] tabular-nums">
              {scores.draws}
            </span>
          </div>
          <div className="rounded-2xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.05] dark:border-white/[0.07] py-3 px-2">
            <span className="block text-[11px] text-[#756b71] dark:text-[#9090a4] truncate">
              {p2Name}
            </span>
            <span className="mt-0.5 block font-mono text-2xl font-bold text-[#ff9f0a] tabular-nums">
              {scores.p2}
            </span>
          </div>
        </div>

        {playMode === 'online' && oppRematchReady && !myRematchReady && (
          <p className="mt-3 text-xs font-semibold text-[#ff2d55] dark:text-[#ff5c7c] text-center">
            Your friend is ready for a rematch!
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            disabled={myRematchReady}
            onClick={onPlayAgain}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#ff2d55] hover:bg-[#e82248] text-white font-semibold text-sm whitespace-nowrap transition-colors cursor-pointer shadow-[0_8px_20px_rgba(255,45,85,0.26)] disabled:opacity-65"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{rematchLabel}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSwitchGame(otherGame, game.connect4Grid)}
              className="px-3.5 py-2.5 rounded-2xl bg-[#f3ebee] dark:bg-[#262632] hover:bg-[#ebe0e5] dark:hover:bg-[#313140] text-[#1d1d22] dark:text-white font-semibold text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer"
            >
              Play {otherGameLabel}
            </button>
            <button
              type="button"
              onClick={onInspectBoard}
              className="px-3.5 py-2.5 rounded-2xl bg-[#f3ebee] dark:bg-[#262632] hover:bg-[#ebe0e5] dark:hover:bg-[#313140] text-[#555562] dark:text-[#c7c7d6] font-semibold text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer"
            >
              View Board
            </button>
          </div>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="w-full px-4 py-2 rounded-2xl text-[#686876] dark:text-[#9c9cad] hover:text-[#1d1d22] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer"
          >
            Back to Title
          </button>
        </div>
      </div>
    </div>
  );
};
