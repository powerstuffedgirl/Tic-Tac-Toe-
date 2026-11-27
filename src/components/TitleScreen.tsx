import React, { useMemo, useState } from 'react';
import { Bot, Cpu, Moon, Sun, Users } from 'lucide-react';
import {
  CONNECT_FOUR_GRID_LIST,
  CONNECT_FOUR_GRIDS,
  type BotDifficulty,
  type ConnectFourGridId,
  type GameSnapshot,
  type GameType,
  type PlayMode,
  type PlayerMark,
  type ThemeMode,
} from '../game/types';
import { applyGameMove, createInitialGame } from '../game/rules';
import type { CareerStats } from '../game/careerStats';
import { BrandEmblem } from './BrandEmblem';
import { TicTacToeBoard } from './TicTacToeBoard';
import { ConnectFourBoard } from './ConnectFourBoard';
import { KissMarkSvg } from './KissDoodles';
import { CareerStatsPanel } from './ScoreBoard';

interface TitleScreenProps {
  gameType: GameType;
  onGameTypeChange: (next: GameType) => void;
  connect4Grid: ConnectFourGridId;
  onConnect4GridChange: (next: ConnectFourGridId) => void;
  playMode: PlayMode;
  onPlayModeChange: (next: PlayMode) => void;
  difficulty: BotDifficulty;
  onDifficultyChange: (next: BotDifficulty) => void;
  humanStarts: boolean;
  onHumanStartsChange: (next: boolean) => void;
  playerName: string;
  onPlayerNameChange: (next: string) => void;
  joinCode: string;
  onJoinCodeChange: (next: string) => void;
  onlineAction: 'create' | 'join';
  onOnlineActionChange: (next: 'create' | 'join') => void;
  onlineError: string | null;
  connecting: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  careerStats: CareerStats;
  onResetCareerStats: () => void;
  onStartMatch: () => void;
}

function buildPreviewBoard(
  gameType: GameType,
  connect4Grid: ConnectFourGridId,
): GameSnapshot {
  let state = createInitialGame(gameType, 1, connect4Grid);
  if (gameType === 'tictactoe') {
    const seq: Array<[PlayerMark, number, number]> = [
      [1, 1, 1],
      [2, 0, 0],
      [1, 2, 0],
      [2, 0, 2],
    ];
    for (const [p, r, c] of seq) {
      const res = applyGameMove(state, p, { row: r, col: c });
      if (res.next) state = res.next;
    }
    return state;
  }

  const mid = Math.floor(state.cols / 2);
  const drops: Array<[PlayerMark, number]> = [
    [1, mid],
    [2, mid],
    [1, Math.max(0, mid - 1)],
    [2, Math.min(state.cols - 1, mid + 1)],
    [1, Math.min(state.cols - 1, mid + 1)],
    [2, Math.max(0, mid - 1)],
    [1, mid],
  ];
  for (const [p, col] of drops) {
    const res = applyGameMove(state, p, { col });
    if (res.next) state = res.next;
  }
  return state;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  gameType,
  onGameTypeChange,
  connect4Grid,
  onConnect4GridChange,
  playMode,
  onPlayModeChange,
  difficulty,
  onDifficultyChange,
  humanStarts,
  onHumanStartsChange,
  playerName,
  onPlayerNameChange,
  joinCode,
  onJoinCodeChange,
  onlineAction,
  onOnlineActionChange,
  onlineError,
  connecting,
  theme,
  onToggleTheme,
  careerStats,
  onResetCareerStats,
  onStartMatch,
}) => {
  const [previewOverride, setPreviewOverride] = useState<{
    key: string;
    snapshot: GameSnapshot;
  } | null>(null);

  const previewKey = `${gameType}:${connect4Grid}`;
  const basePreview = useMemo(
    () => buildPreviewBoard(gameType, connect4Grid),
    [gameType, connect4Grid],
  );
  const activePreview =
    previewOverride && previewOverride.key === previewKey
      ? previewOverride.snapshot
      : basePreview;

  const handlePreviewMove = (move: { row?: number; col: number }) => {
    const current = activePreview;
    if (current.winner !== null) {
      setPreviewOverride({ key: previewKey, snapshot: buildPreviewBoard(gameType, connect4Grid) });
      return;
    }
    const res = applyGameMove(current, current.currentTurn, move);
    if (res.valid && res.next) {
      setPreviewOverride({ key: previewKey, snapshot: res.next });
    }
  };

  const primaryCtaLabel =
    playMode === 'bot'
      ? 'Start Training'
      : onlineAction === 'create'
        ? connecting
          ? 'Opening Room…'
          : 'Create Room'
        : connecting
          ? 'Joining Room…'
          : 'Join Room';

  const currentGridSpec = CONNECT_FOUR_GRIDS[connect4Grid];

  return (
    <main className="relative volk-canvas min-h-screen w-full flex flex-col justify-between px-5 sm:px-10 lg:px-14 py-6 sm:py-8 overflow-x-hidden">

      {/* Minimal Top-Right Apple iOS Light/Dark Mode Switch */}
      <div className="relative z-10 w-full max-w-6xl mx-auto flex justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          data-testid="theme-toggle"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/90 dark:bg-[#1e1e27]/95 border border-black/[0.08] dark:border-white/[0.1] shadow-sm text-xs font-semibold text-[#1d1d22] dark:text-[#f5f5f8] hover:border-[#ff2d55]/40 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#ff2d55]"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#FF9F0A]" aria-hidden="true" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#FF2D55]" aria-hidden="true" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center py-4">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Stage: Cute Doodle Brand + Apple iOS Minimal Setup Card */}
          <section className="lg:col-span-6 flex flex-col gap-6" aria-label="Match setup">
            <BrandEmblem />

            <div className="ios-card rounded-[26px] p-5 sm:p-6 space-y-4 max-w-lg">
              {/* Game Selector (iOS Segmented Control) */}
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[#686876] dark:text-[#9c9cad]">
                    Choose Game
                  </span>
                  <span className="text-xs text-[#9c8c94] dark:text-[#7e7e90]">
                    {gameType === 'tictactoe'
                      ? '3 × 3 Doodle Grid'
                      : `${currentGridSpec.label} · ${currentGridSpec.tagline}`}
                  </span>
                </div>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-[14px] bg-[#f2eaed] dark:bg-[#14141a]"
                  role="group"
                  aria-label="Choose game"
                >
                  <button
                    type="button"
                    onClick={() => onGameTypeChange('tictactoe')}
                    aria-pressed={gameType === 'tictactoe'}
                    className={`px-4 py-2 rounded-[11px] text-sm font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff2d55] ${
                      gameType === 'tictactoe'
                        ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                        : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                    }`}
                  >
                    Tic-Tac-Toe
                  </button>
                  <button
                    type="button"
                    onClick={() => onGameTypeChange('connect4')}
                    aria-pressed={gameType === 'connect4'}
                    className={`px-4 py-2 rounded-[11px] text-sm font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff2d55] ${
                      gameType === 'connect4'
                        ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                        : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                    }`}
                  >
                    Connect Four
                  </button>
                </div>
              </div>

              {/* Connect Four Grid Size Picker (visible when Connect Four is selected) */}
              {gameType === 'connect4' && (
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-xs font-semibold text-[#686876] dark:text-[#9c9cad]">
                      Board Grid
                    </span>
                    <span className="text-xs text-[#ff2d55] dark:text-[#ff5c7c] font-medium">
                      Real Connect 4 variants
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-4 gap-1 p-1 rounded-[14px] bg-[#f2eaed] dark:bg-[#14141a]"
                    role="group"
                    aria-label="Connect Four board grid"
                  >
                    {CONNECT_FOUR_GRID_LIST.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onConnect4GridChange(opt.id)}
                        aria-pressed={connect4Grid === opt.id}
                        className={`px-2 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff2d55] ${
                          connect4Grid === opt.id
                            ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                            : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Opponent Selector */}
              <div>
                <span className="block text-xs font-semibold text-[#686876] dark:text-[#9c9cad] mb-1.5">
                  Opponent
                </span>
                <div
                  className="grid grid-cols-2 gap-1 p-1 rounded-[14px] bg-[#f2eaed] dark:bg-[#14141a]"
                  role="group"
                  aria-label="Choose opponent mode"
                >
                  <button
                    type="button"
                    onClick={() => onPlayModeChange('bot')}
                    aria-pressed={playMode === 'bot'}
                    className={`flex items-center justify-center gap-2 px-4 py-2 rounded-[11px] text-sm font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff2d55] ${
                      playMode === 'bot'
                        ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                        : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                    }`}
                  >
                    <Bot className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>vs Bot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayModeChange('online')}
                    aria-pressed={playMode === 'online'}
                    className={`flex items-center justify-center gap-2 px-4 py-2 rounded-[11px] text-sm font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff2d55] ${
                      playMode === 'online'
                        ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                        : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                    }`}
                  >
                    <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Online Friend</span>
                  </button>
                </div>
              </div>

              {/* Bot vs Online Controls */}
              {playMode === 'bot' ? (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="text-xs font-semibold text-[#686876] dark:text-[#9c9cad]">
                        Bot Strength
                      </span>
                      <span className="text-xs font-medium text-[#ff2d55] dark:text-[#ff5c7c]">
                        {difficulty === 'god'
                          ? gameType === 'tictactoe'
                            ? 'Unbeatable exact solver'
                            : 'Deep alpha-beta solver'
                          : difficulty === 'master'
                            ? 'Strong tactical bot'
                            : 'Relaxed practice'}
                      </span>
                    </div>
                    <div
                      className="grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-[#f2eaed] dark:bg-[#14141a]"
                      role="group"
                      aria-label="Bot difficulty"
                    >
                      {(
                        [
                          { id: 'casual', label: 'Casual' },
                          { id: 'master', label: 'Master' },
                          { id: 'god', label: 'God Mode' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onDifficultyChange(opt.id)}
                          aria-pressed={difficulty === opt.id}
                          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-[11px] text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#ff2d55] ${
                            difficulty === opt.id
                              ? opt.id === 'god'
                                ? 'bg-[#ff2d55] text-white shadow-sm'
                                : 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                              : 'text-[#6e6e7c] dark:text-[#9898aa] hover:text-[#1d1d22] dark:hover:text-white'
                          }`}
                        >
                          {opt.id === 'god' && (
                            <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Turn order */}
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-xs font-semibold text-[#686876] dark:text-[#9c9cad]">
                      First Move
                    </span>
                    <div
                      className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-[#f2eaed] dark:bg-[#14141a]"
                      role="group"
                      aria-label="First move order"
                    >
                      <button
                        type="button"
                        onClick={() => onHumanStartsChange(true)}
                        aria-pressed={humanStarts}
                        className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                          humanStarts
                            ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                            : 'text-[#6e6e7c] dark:text-[#9898aa]'
                        }`}
                      >
                        You First
                      </button>
                      <button
                        type="button"
                        onClick={() => onHumanStartsChange(false)}
                        aria-pressed={!humanStarts}
                        className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                          !humanStarts
                            ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                            : 'text-[#6e6e7c] dark:text-[#9898aa]'
                        }`}
                      >
                        Bot First
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div
                    className="grid grid-cols-2 gap-1 p-1 rounded-[14px] bg-[#f2eaed] dark:bg-[#14141a]"
                    role="group"
                    aria-label="Room action"
                  >
                    <button
                      type="button"
                      onClick={() => onOnlineActionChange('create')}
                      aria-pressed={onlineAction === 'create'}
                      className={`px-3 py-2 rounded-[11px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        onlineAction === 'create'
                          ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                          : 'text-[#6e6e7c] dark:text-[#9898aa]'
                      }`}
                    >
                      Create New Room
                    </button>
                    <button
                      type="button"
                      onClick={() => onOnlineActionChange('join')}
                      aria-pressed={onlineAction === 'join'}
                      className={`px-3 py-2 rounded-[11px] text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        onlineAction === 'join'
                          ? 'bg-white dark:bg-[#2a2a35] text-[#1d1d22] dark:text-white shadow-sm'
                          : 'text-[#6e6e7c] dark:text-[#9898aa]'
                      }`}
                    >
                      Join with Code
                    </button>
                  </div>

                  <div className={`grid gap-3 ${onlineAction === 'join' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                    <div>
                      <label
                        htmlFor="player-name-input"
                        className="block text-xs font-semibold text-[#686876] dark:text-[#9c9cad] mb-1.5"
                      >
                        Your Name
                      </label>
                      <input
                        id="player-name-input"
                        type="text"
                        maxLength={18}
                        value={playerName}
                        onChange={(e) => onPlayerNameChange(e.target.value)}
                        placeholder={onlineAction === 'create' ? 'Volk' : 'Friend'}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#f7f2f4] dark:bg-[#14141a] border border-black/[0.08] dark:border-white/[0.1] text-sm text-[#1d1d22] dark:text-[#f5f5f8] placeholder:text-[#9b9096] dark:placeholder:text-[#666677] focus:outline-none focus:border-[#ff2d55]"
                      />
                    </div>

                    {onlineAction === 'join' && (
                      <div>
                        <label
                          htmlFor="room-code-input"
                          className="block text-xs font-semibold text-[#686876] dark:text-[#9c9cad] mb-1.5"
                        >
                          Room Code
                        </label>
                        <input
                          id="room-code-input"
                          type="text"
                          maxLength={6}
                          value={joinCode}
                          onChange={(e) => onJoinCodeChange(e.target.value.toUpperCase())}
                          placeholder="e.g. K7M4XP"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#f7f2f4] dark:bg-[#14141a] border border-black/[0.08] dark:border-white/[0.1] font-mono text-sm tracking-widest uppercase text-[#1d1d22] dark:text-[#f5f5f8] placeholder:text-[#9b9096] placeholder:tracking-normal focus:outline-none focus:border-[#ff2d55]"
                        />
                      </div>
                    )}
                  </div>

                  {onlineError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#d7002e] dark:text-[#ff8da3] bg-[#ffe7ec] dark:bg-[#3a1622] border border-[#ff2d55]/30 rounded-xl px-3.5 py-2"
                    >
                      {onlineError}
                    </p>
                  )}
                </div>
              )}

              {/* Primary Apple iOS CTA */}
              <div className="pt-1">
                <button
                  type="button"
                  data-start="true"
                  disabled={connecting}
                  onClick={onStartMatch}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-[16px] bg-[#ff2d55] hover:bg-[#e82248] active:scale-[0.99] text-white font-semibold text-base tracking-tight whitespace-nowrap transition-all cursor-pointer shadow-[0_10px_24px_rgba(255,45,85,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff2d55] disabled:opacity-60"
                >
                  <span>{primaryCtaLabel}</span>
                  <KissMarkSvg className="w-5 h-3.5" color="#FFFFFF" />
                </button>
              </div>
            </div>
          </section>

          {/* Right Stage: Interactive Cute Doodle Board Preview */}
          <section
            className="lg:col-span-6 flex flex-col items-center justify-center"
            aria-label="Interactive board preview"
          >
            <div className="transition-transform duration-200">
              {gameType === 'tictactoe' ? (
                <TicTacToeBoard
                  game={activePreview}
                  canInteract={true}
                  activeMark={activePreview.currentTurn}
                  onSelectCell={(row, col) => handlePreviewMove({ row, col })}
                  compact
                />
              ) : (
                <ConnectFourBoard
                  game={activePreview}
                  canInteract={true}
                  activeMark={activePreview.currentTurn}
                  onDropColumn={(col) => handlePreviewMove({ col })}
                  compact
                />
              )}
            </div>
            <p
              className="mt-3 text-sm text-[#7f7178] dark:text-[#9a9aad] text-center"
              style={{ fontFamily: 'var(--font-doodle)' }}
            >
              {activePreview.winner !== null
                ? 'Tap any slot to reset the preview board'
                : 'Tap the board to test moves'}
            </p>

            <div className="mt-5 w-full max-w-md">
              <CareerStatsPanel
                careerStats={careerStats}
                onResetCareerStats={onResetCareerStats}
                compact
              />
            </div>
          </section>
        </div>
      </div>

      {/* Single flat borderless control hint line */}
      <footer className="relative z-10 pt-4 text-center text-xs text-[#8d7f86] dark:text-[#78788b] select-none">
        <span>Click or 1–9 Move</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>R Rematch</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>M Sound</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>Esc Pause</span>
      </footer>
    </main>
  );
};
