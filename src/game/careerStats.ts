import type { GameType } from './types.ts';

export type MatchOutcome = 'win' | 'loss' | 'draw';

export interface ModeStats {
  wins: number;
  losses: number;
  draws: number;
}

export interface CareerStats {
  total: ModeStats;
  byGame: {
    tictactoe: ModeStats;
    connect4: ModeStats;
  };
  currentWinStreak: number;
  bestWinStreak: number;
  updatedAt: number;
}

export const CAREER_STATS_STORAGE_KEY = 'volk_tg_career_stats_v1';

export function createEmptyModeStats(): ModeStats {
  return { wins: 0, losses: 0, draws: 0 };
}

export function createEmptyCareerStats(): CareerStats {
  return {
    total: createEmptyModeStats(),
    byGame: {
      tictactoe: createEmptyModeStats(),
      connect4: createEmptyModeStats(),
    },
    currentWinStreak: 0,
    bestWinStreak: 0,
    updatedAt: 0,
  };
}

function sanitizeCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

function sanitizeModeStats(raw: unknown): ModeStats {
  if (!raw || typeof raw !== 'object') return createEmptyModeStats();
  const obj = raw as Record<string, unknown>;
  return {
    wins: sanitizeCount(obj.wins),
    losses: sanitizeCount(obj.losses),
    draws: sanitizeCount(obj.draws),
  };
}

export function parseCareerStats(raw: string | null): CareerStats {
  if (!raw) return createEmptyCareerStats();
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return createEmptyCareerStats();

    const byGameRaw =
      parsed.byGame && typeof parsed.byGame === 'object'
        ? (parsed.byGame as Record<string, unknown>)
        : {};

    const tictactoe = sanitizeModeStats(byGameRaw.tictactoe);
    const connect4 = sanitizeModeStats(byGameRaw.connect4);
    const totalFromStorage = sanitizeModeStats(parsed.total);

    // Ensure total is at least the sum of per-game counts
    const total: ModeStats = {
      wins: Math.max(totalFromStorage.wins, tictactoe.wins + connect4.wins),
      losses: Math.max(totalFromStorage.losses, tictactoe.losses + connect4.losses),
      draws: Math.max(totalFromStorage.draws, tictactoe.draws + connect4.draws),
    };

    const currentWinStreak = sanitizeCount(parsed.currentWinStreak);
    const bestWinStreak = Math.max(currentWinStreak, sanitizeCount(parsed.bestWinStreak));

    return {
      total,
      byGame: { tictactoe, connect4 },
      currentWinStreak,
      bestWinStreak,
      updatedAt: sanitizeCount(parsed.updatedAt),
    };
  } catch {
    return createEmptyCareerStats();
  }
}

export function recordCareerOutcome(
  stats: CareerStats,
  gameType: GameType,
  outcome: MatchOutcome,
  now = Date.now(),
): CareerStats {
  const apply = (bucket: ModeStats): ModeStats => ({
    wins: bucket.wins + (outcome === 'win' ? 1 : 0),
    losses: bucket.losses + (outcome === 'loss' ? 1 : 0),
    draws: bucket.draws + (outcome === 'draw' ? 1 : 0),
  });

  const nextStreak = outcome === 'win' ? stats.currentWinStreak + 1 : 0;
  const nextBest = Math.max(stats.bestWinStreak, nextStreak);

  return {
    total: apply(stats.total),
    byGame: {
      tictactoe:
        gameType === 'tictactoe'
          ? apply(stats.byGame.tictactoe)
          : { ...stats.byGame.tictactoe },
      connect4:
        gameType === 'connect4'
          ? apply(stats.byGame.connect4)
          : { ...stats.byGame.connect4 },
    },
    currentWinStreak: nextStreak,
    bestWinStreak: nextBest,
    updatedAt: now,
  };
}

export function getTotalGames(stats: ModeStats): number {
  return stats.wins + stats.losses + stats.draws;
}

export function getWinRatePercent(stats: ModeStats): number {
  const total = getTotalGames(stats);
  if (total === 0) return 0;
  return Math.round((stats.wins / total) * 100);
}

export function formatWinLossRatio(stats: ModeStats): string {
  if (stats.wins === 0 && stats.losses === 0) return '0.00';
  if (stats.losses === 0) return `${stats.wins.toFixed(2)}`;
  return (stats.wins / stats.losses).toFixed(2);
}

export function loadCareerStats(): CareerStats {
  if (typeof window === 'undefined') return createEmptyCareerStats();
  try {
    return parseCareerStats(window.localStorage.getItem(CAREER_STATS_STORAGE_KEY));
  } catch {
    return createEmptyCareerStats();
  }
}

export function saveCareerStats(stats: CareerStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CAREER_STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore quota / privacy mode storage errors
  }
}

export function clearCareerStats(): CareerStats {
  const empty = createEmptyCareerStats();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(CAREER_STATS_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return empty;
}
