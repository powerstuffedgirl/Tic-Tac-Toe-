import React, { useState } from 'react';
import { BarChart3, Flame, RotateCcw, Trophy, X } from 'lucide-react';
import type { PlayMode, PlayerMark, ScoreBoard as SessionScoreBoard } from '../game/types';
import {
  type CareerStats,
  formatWinLossRatio,
  getTotalGames,
  getWinRatePercent,
} from '../game/careerStats';
import { KissMarkSvg } from './KissDoodles';

interface CareerStatsPanelProps {
  careerStats: CareerStats;
  onResetCareerStats: () => void;
  compact?: boolean;
}

/**
 * Displays long-term career statistics stored in localStorage with an inline
 * two-step Reset Stats control (no browser alerts/confirms).
 */
export const CareerStatsPanel: React.FC<CareerStatsPanelProps> = ({
  careerStats,
  onResetCareerStats,
  compact = false,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const totalGames = getTotalGames(careerStats.total);
  const winRate = getWinRatePercent(careerStats.total);
  const wlRatio = formatWinLossRatio(careerStats.total);

  const tttGames = getTotalGames(careerStats.byGame.tictactoe);
  const c4Games = getTotalGames(careerStats.byGame.connect4);

  const handleConfirmReset = () => {
    onResetCareerStats();
    setConfirmingReset(false);
  };

  return (
    <div
      data-testid="career-stats-panel"
      className={`w-full rounded-[22px] bg-white/90 dark:bg-[#1c1c25]/95 border border-black/[0.07] dark:border-white/[0.09] shadow-xs ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      {/* Header row + Reset Stats button */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-[#ff2d55] shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-tight text-[#1d1d22] dark:text-[#f5f5f8]">
            Career Stats
          </span>
          {careerStats.currentWinStreak >= 2 && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#ff9f0a] whitespace-nowrap">
              <Flame className="w-3 h-3" aria-hidden="true" />
              <span>{careerStats.currentWinStreak} streak</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {confirmingReset ? (
            <>
              <button
                type="button"
                data-testid="confirm-reset-stats-btn"
                onClick={handleConfirmReset}
                className="px-2.5 py-1 rounded-lg bg-[#ff2d55] hover:bg-[#e82248] text-white text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                data-testid="cancel-reset-stats-btn"
                onClick={() => setConfirmingReset(false)}
                className="px-2 py-1 rounded-lg bg-[#f2eaed] dark:bg-[#2a2a35] text-[#686876] dark:text-[#b4b4c6] text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              data-testid="reset-stats-btn"
              disabled={totalGames === 0}
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#756b71] dark:text-[#9c9cad] hover:text-[#ff2d55] dark:hover:text-[#ff5c7c] hover:bg-[#ff2d55]/[0.07] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-default"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset Stats</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary Career KPI Grid: Games, Win Rate, W/L Ratio, Best Streak */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="rounded-xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.04] dark:border-white/[0.06] py-2 px-1.5">
          <span className="block text-[10px] font-medium text-[#756b71] dark:text-[#8e8ea2]">
            Games
          </span>
          <span
            data-testid="career-total-games"
            className="mt-0.5 block font-mono text-base font-bold text-[#1d1d22] dark:text-[#f5f5f8] tabular-nums"
          >
            {totalGames}
          </span>
        </div>

        <div className="rounded-xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.04] dark:border-white/[0.06] py-2 px-1.5">
          <span className="block text-[10px] font-medium text-[#756b71] dark:text-[#8e8ea2]">
            Win Rate
          </span>
          <span
            data-testid="career-win-rate"
            className="mt-0.5 block font-mono text-base font-bold text-[#ff2d55] dark:text-[#ff5c7c] tabular-nums"
          >
            {winRate}%
          </span>
        </div>

        <div className="rounded-xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.04] dark:border-white/[0.06] py-2 px-1.5">
          <span className="block text-[10px] font-medium text-[#756b71] dark:text-[#8e8ea2]">
            W/L Ratio
          </span>
          <span
            data-testid="career-wl-ratio"
            className="mt-0.5 block font-mono text-base font-bold text-[#1d1d22] dark:text-[#f5f5f8] tabular-nums"
          >
            {wlRatio}
          </span>
        </div>

        <div className="rounded-xl bg-[#f6eff2] dark:bg-[#14141a] border border-black/[0.04] dark:border-white/[0.06] py-2 px-1.5">
          <span className="block text-[10px] font-medium text-[#756b71] dark:text-[#8e8ea2]">
            Best Run
          </span>
          <span
            data-testid="career-best-streak"
            className="mt-0.5 block font-mono text-base font-bold text-[#ff9f0a] tabular-nums"
          >
            {careerStats.bestWinStreak}
          </span>
        </div>
      </div>

      {/* Detailed W-L-D & Per-Game Breakdown */}
      <div className="mt-2.5 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6d6469] dark:text-[#9a9aad]">
        <span data-testid="career-wld-summary" className="font-mono tabular-nums">
          <strong className="text-[#ff2d55] dark:text-[#ff5c7c]">{careerStats.total.wins}W</strong>
          {' · '}
          <strong className="text-[#1d1d22] dark:text-[#f5f5f8]">{careerStats.total.losses}L</strong>
          {' · '}
          <span>{careerStats.total.draws}D</span>
        </span>
        <span className="font-mono text-[10px] tabular-nums text-[#8d7f86] dark:text-[#7e7e92]">
          TTT {careerStats.byGame.tictactoe.wins}-{careerStats.byGame.tictactoe.losses}
          {tttGames > 0 ? ` (${tttGames})` : ''}
          {' · '}
          C4 {careerStats.byGame.connect4.wins}-{careerStats.byGame.connect4.losses}
          {c4Games > 0 ? ` (${c4Games})` : ''}
        </span>
      </div>
    </div>
  );
};

interface HudScoreBoardProps {
  p1Name: string;
  p2Name: string;
  scores: SessionScoreBoard;
  careerStats: CareerStats;
  playMode: PlayMode;
  mySlot: PlayerMark;
  p1Active: boolean;
  p2Active: boolean;
  onResetCareerStats: () => void;
}

/**
 * Extended ScoreBoard component for the live GameArena HUD:
 * displays current session scores alongside a quick-access Career Stats popover
 * showing lifetime W/L ratio, total games played, and Reset Stats control.
 */
export const ScoreBoard: React.FC<HudScoreBoardProps> = ({
  p1Name,
  p2Name,
  scores,
  careerStats,
  playMode,
  mySlot,
  p1Active,
  p2Active,
  onResetCareerStats,
}) => {
  const [careerOpen, setCareerOpen] = useState(false);

  const totalGames = getTotalGames(careerStats.total);
  const winRate = getWinRatePercent(careerStats.total);

  return (
    <div className="relative flex items-center gap-1.5 sm:gap-2.5 min-w-0" data-testid="scoreboard-hud">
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
          <span className="block text-[11px] text-[#6d6469] dark:text-[#a2a2b3] max-w-[62px] sm:max-w-[96px] truncate">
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
          <span className="block text-[11px] text-[#6d6469] dark:text-[#a2a2b3] max-w-[62px] sm:max-w-[100px] truncate">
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

      {/* Lifetime Career Stats Toggle Button */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="hud-career-toggle"
        aria-expanded={careerOpen}
        aria-label="Toggle career statistics"
        title="Career Stats"
        onClick={(e) => {
          e.currentTarget.blur();
          setCareerOpen((prev) => !prev);
        }}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl border transition-colors cursor-pointer shrink-0 ${
          careerOpen
            ? 'bg-[#ff2d55] text-white border-[#ff2d55] shadow-xs'
            : 'bg-white/85 dark:bg-[#1c1c24]/90 text-[#1d1d22] dark:text-[#f5f5f8] border-black/[0.07] dark:border-white/[0.09] hover:border-[#ff2d55]/40'
        }`}
      >
        <BarChart3
          className={`w-3.5 h-3.5 shrink-0 ${careerOpen ? 'text-white' : 'text-[#ff2d55]'}`}
          aria-hidden="true"
        />
        <div className="hidden md:block text-left leading-tight">
          <span
            className={`block text-[10px] ${
              careerOpen ? 'text-white/85' : 'text-[#756b71] dark:text-[#9a9aad]'
            }`}
          >
            Career
          </span>
          <span className="font-mono text-xs font-bold tabular-nums whitespace-nowrap">
            {totalGames}G · {winRate}%
          </span>
        </div>
      </button>

      {/* Popover with Full Career Stats & Reset Stats Button */}
      {careerOpen && (
        <div
          className="absolute top-full left-0 mt-2 z-50 w-[300px] sm:w-[340px]"
          role="dialog"
          aria-label="Career statistics"
        >
          <div className="relative ios-card rounded-[24px] p-1">
            <button
              type="button"
              onClick={() => setCareerOpen(false)}
              aria-label="Close career statistics"
              className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-white dark:bg-[#2a2a36] border border-black/[0.1] dark:border-white/[0.14] shadow-sm flex items-center justify-center text-[#686876] dark:text-[#b4b4c6] hover:text-[#1d1d22] dark:hover:text-white cursor-pointer z-10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <CareerStatsPanel
              careerStats={careerStats}
              onResetCareerStats={onResetCareerStats}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
};
