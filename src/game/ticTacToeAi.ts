import type { BotDifficulty, CellValue, PlayerMark } from './types.ts';
import { checkTicTacToeWinner, cloneBoard, otherPlayer, TTT_SIZE } from './rules.ts';

export interface TicTacToeMove {
  row: number;
  col: number;
  score: number;
}

const PREFERRED_ORDER: Array<[number, number]> = [
  [1, 1],
  [0, 0],
  [0, 2],
  [2, 0],
  [2, 2],
  [0, 1],
  [1, 0],
  [1, 2],
  [2, 1],
];

function getAvailableMoves(board: CellValue[][]): Array<[number, number]> {
  const moves: Array<[number, number]> = [];
  for (const [r, c] of PREFERRED_ORDER) {
    if (board[r][c] === 0) {
      moves.push([r, c]);
    }
  }
  return moves;
}

function minimax(
  board: CellValue[][],
  depth: number,
  isMaximizing: boolean,
  botPlayer: PlayerMark,
  humanPlayer: PlayerMark,
  alpha: number,
  beta: number,
): number {
  const { winner } = checkTicTacToeWinner(board);
  if (winner === botPlayer) return 100 - depth;
  if (winner === humanPlayer) return depth - 100;
  if (winner === 'draw') return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (const [r, c] of PREFERRED_ORDER) {
      if (board[r][c] !== 0) continue;
      board[r][c] = botPlayer;
      const val = minimax(board, depth + 1, false, botPlayer, humanPlayer, alpha, beta);
      board[r][c] = 0;
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const [r, c] of PREFERRED_ORDER) {
      if (board[r][c] !== 0) continue;
      board[r][c] = humanPlayer;
      const val = minimax(board, depth + 1, true, botPlayer, humanPlayer, alpha, beta);
      board[r][c] = 0;
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

function findImmediateWin(board: CellValue[][], player: PlayerMark): [number, number] | null {
  for (let r = 0; r < TTT_SIZE; r++) {
    for (let c = 0; c < TTT_SIZE; c++) {
      if (board[r][c] !== 0) continue;
      board[r][c] = player;
      const { winner } = checkTicTacToeWinner(board);
      board[r][c] = 0;
      if (winner === player) return [r, c];
    }
  }
  return null;
}

/**
 * Computes the bot's move for Tic-Tac-Toe.
 * - 'god': Full exact alpha-beta minimax. Mathematically unbeatable; forces fastest win or draw.
 * - 'master': Always takes immediate wins/blocks, plays optimal 80% of the time.
 * - 'casual': Takes immediate wins, occasionally misses forks/blocks for approachable play.
 */
export function getBestTicTacToeMove(
  inputBoard: CellValue[][],
  botPlayer: PlayerMark,
  difficulty: BotDifficulty = 'god',
): TicTacToeMove | null {
  const board = cloneBoard(inputBoard);
  const available = getAvailableMoves(board);
  if (available.length === 0) return null;

  const humanPlayer = otherPlayer(botPlayer);

  // Instant opening optimization for empty board in God Mode:
  // Center or corner are all game-theoretically drawn, center maximizes human mistake rate.
  if (difficulty === 'god' && available.length === 9) {
    return { row: 1, col: 1, score: 0 };
  }

  // Always check immediate win first across all difficulties
  const immediateWin = findImmediateWin(board, botPlayer);
  if (immediateWin) {
    return { row: immediateWin[0], col: immediateWin[1], score: 99 };
  }

  if (difficulty === 'casual') {
    if (Math.random() < 0.45) {
      const immediateBlock = findImmediateWin(board, humanPlayer);
      if (immediateBlock) {
        return { row: immediateBlock[0], col: immediateBlock[1], score: 0 };
      }
    }
    const pick = available[Math.floor(Math.random() * available.length)];
    return { row: pick[0], col: pick[1], score: 0 };
  }

  if (difficulty === 'master') {
    const immediateBlock = findImmediateWin(board, humanPlayer);
    if (immediateBlock) {
      return { row: immediateBlock[0], col: immediateBlock[1], score: 0 };
    }
    if (Math.random() < 0.22 && available.length > 2) {
      const pick = available[Math.floor(Math.random() * Math.min(4, available.length))];
      return { row: pick[0], col: pick[1], score: 0 };
    }
  }

  // Full exact minimax evaluation for God Mode (and Master fallback)
  let bestScore = -Infinity;
  let bestMoves: Array<[number, number]> = [];

  for (const [r, c] of available) {
    board[r][c] = botPlayer;
    const score = minimax(board, 0, false, botPlayer, humanPlayer, -Infinity, Infinity);
    board[r][c] = 0;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [[r, c]];
    } else if (score === bestScore) {
      bestMoves.push([r, c]);
    }
  }

  // Deterministic preference order (center -> corners -> edges) keeps God Mode ruthless and testable
  const [row, col] = bestMoves[0];
  return { row, col, score: bestScore };
}
