import type { BotDifficulty, CellValue, PlayerMark } from './types.ts';
import { getConnectFourDropRow } from './rules.ts';

export interface ConnectFourMove {
  col: number;
  score: number;
  depth: number;
}

const WIN_SCORE = 1_000_000;
const LO_MASK = 0x0fffffff;

// Exported 7x6 fast bitboard alignment check (preserved for backward compatibility & 7x6 speed)
export function hasFourInARow(lo: number, hi: number): boolean {
  let ml = lo & (((lo >>> 7) | (hi << 21)) & LO_MASK);
  let mh = hi & (hi >>> 7);
  if (((ml & (((ml >>> 14) | (mh << 14)) & LO_MASK)) | (mh & (mh >>> 14))) !== 0) {
    return true;
  }
  ml = lo & (((lo >>> 8) | (hi << 20)) & LO_MASK);
  mh = hi & (hi >>> 8);
  if (((ml & (((ml >>> 16) | (mh << 12)) & LO_MASK)) | (mh & (mh >>> 16))) !== 0) {
    return true;
  }
  ml = lo & (((lo >>> 6) | (hi << 22)) & LO_MASK);
  mh = hi & (hi >>> 6);
  if (((ml & (((ml >>> 12) | (mh << 16)) & LO_MASK)) | (mh & (mh >>> 12))) !== 0) {
    return true;
  }
  ml = lo & (lo >>> 1);
  mh = hi & (hi >>> 1);
  if (((ml & (ml >>> 2)) | (mh & (mh >>> 2))) !== 0) {
    return true;
  }
  return false;
}

/**
 * Generalized High-Speed Connect Four Engine supporting ANY grid size (6x5, 7x6, 8x7, 9x7).
 * Uses flat Int8Array board + incremental Zobrist hashing + Transposition Table +
 * Iterative Deepening Negamax with Alpha-Beta Pruning + Forced-Block & Double-Threat Detection.
 */

const TT_BITS = 17;
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;

const FLAG_EXACT = 1;
const FLAG_LOWER = 2;
const FLAG_UPPER = 3;

const ttKey1 = new Int32Array(TT_SIZE);
const ttKey2 = new Int32Array(TT_SIZE);
const ttScore = new Int32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE);
const ttMove = new Int8Array(TT_SIZE);
const ttGen = new Uint16Array(TT_SIZE);
let currentGen = 1;

// Deterministic xorshift32 Zobrist table for up to 10x10 boards (2 players, 2x32-bit hash)
const MAX_CELLS = 100;
const zobrist1 = new Int32Array(MAX_CELLS * 3);
const zobrist2 = new Int32Array(MAX_CELLS * 3);
const sideHash1 = 0x51a7c3d9 | 0;
const sideHash2 = 0x2f8b41e7 | 0;

(function initZobrist() {
  let s = 0x9e3779b9 | 0;
  const nextRand = (): number => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return s | 0;
  };
  for (let i = 0; i < zobrist1.length; i++) {
    zobrist1[i] = nextRand();
    zobrist2[i] = nextRand();
  }
})();

interface GridGeometry {
  rows: number;
  cols: number;
  totalCells: number;
  colOrder: number[];
  windows: Int16Array; // flat quadruples [idx0, idx1, idx2, idx3, ...]
  windowCount: number;
  colWeights: Int8Array;
}

const geometryCache = new Map<string, GridGeometry>();

function getGridGeometry(rows: number, cols: number): GridGeometry {
  const key = `${rows}x${cols}`;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  // Center-outward column move ordering
  const center = (cols - 1) / 2;
  const colOrder = Array.from({ length: cols }, (_, c) => c).sort((a, b) => {
    const da = Math.abs(a - center);
    const db = Math.abs(b - center);
    return da !== db ? da - db : a - b;
  });

  const colWeights = new Int8Array(cols);
  for (let c = 0; c < cols; c++) {
    colWeights[c] = Math.max(1, Math.round(6 - Math.abs(c - center) * 1.8));
  }

  const winList: number[] = [];
  const idx = (r: number, c: number) => r * cols + c;

  // Horizontal
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= cols - 4; c++) {
      winList.push(idx(r, c), idx(r, c + 1), idx(r, c + 2), idx(r, c + 3));
    }
  }
  // Vertical
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r <= rows - 4; r++) {
      winList.push(idx(r, c), idx(r + 1, c), idx(r + 2, c), idx(r + 3, c));
    }
  }
  // Diagonal down-right
  for (let r = 0; r <= rows - 4; r++) {
    for (let c = 0; c <= cols - 4; c++) {
      winList.push(idx(r, c), idx(r + 1, c + 1), idx(r + 2, c + 2), idx(r + 3, c + 3));
    }
  }
  // Diagonal up-right
  for (let r = 3; r < rows; r++) {
    for (let c = 0; c <= cols - 4; c++) {
      winList.push(idx(r, c), idx(r - 1, c + 1), idx(r - 2, c + 2), idx(r - 3, c + 3));
    }
  }

  const geo: GridGeometry = {
    rows,
    cols,
    totalCells: rows * cols,
    colOrder,
    windows: new Int16Array(winList),
    windowCount: winList.length / 4,
    colWeights,
  };
  geometryCache.set(key, geo);
  return geo;
}

function isWinningPlacement(
  cells: Int8Array,
  rows: number,
  cols: number,
  row: number,
  col: number,
  player: number,
): boolean {
  // Check 4 axes directly from (row, col)
  // 1. Horizontal
  let count = 1;
  for (let c = col - 1; c >= 0 && cells[row * cols + c] === player; c--) count++;
  for (let c = col + 1; c < cols && cells[row * cols + c] === player; c++) count++;
  if (count >= 4) return true;

  // 2. Vertical (only need to look downward since above is empty)
  count = 1;
  for (let r = row + 1; r < rows && cells[r * cols + col] === player; r++) count++;
  if (count >= 4) return true;

  // 3. Diagonal \
  count = 1;
  for (let r = row - 1, c = col - 1; r >= 0 && c >= 0 && cells[r * cols + c] === player; r--, c--) count++;
  for (let r = row + 1, c = col + 1; r < rows && c < cols && cells[r * cols + c] === player; r++, c++) count++;
  if (count >= 4) return true;

  // 4. Diagonal /
  count = 1;
  for (let r = row + 1, c = col - 1; r < rows && c >= 0 && cells[r * cols + c] === player; r++, c--) count++;
  for (let r = row - 1, c = col + 1; r >= 0 && c < cols && cells[r * cols + c] === player; r--, c++) count++;
  return count >= 4;
}

function evaluateBoard(
  cells: Int8Array,
  geo: GridGeometry,
  curPlayer: number,
  oppPlayer: number,
): number {
  let score = 0;

  // Center control bonus
  const { rows, cols, colWeights, windows, windowCount } = geo;
  for (let r = 0; r < rows; r++) {
    const rowBase = r * cols;
    for (let c = 0; c < cols; c++) {
      const v = cells[rowBase + c];
      if (v === curPlayer) score += colWeights[c] * 3;
      else if (v === oppPlayer) score -= colWeights[c] * 3;
    }
  }

  // Evaluate every 4-cell window
  for (let i = 0; i < windowCount; i++) {
    const base = i << 2;
    const a = cells[windows[base]];
    const b = cells[windows[base + 1]];
    const c = cells[windows[base + 2]];
    const d = cells[windows[base + 3]];

    let curCnt = 0;
    let oppCnt = 0;
    if (a === curPlayer) curCnt++;
    else if (a === oppPlayer) oppCnt++;
    if (b === curPlayer) curCnt++;
    else if (b === oppPlayer) oppCnt++;
    if (c === curPlayer) curCnt++;
    else if (c === oppPlayer) oppCnt++;
    if (d === curPlayer) curCnt++;
    else if (d === oppPlayer) oppCnt++;

    if (curCnt > 0 && oppCnt > 0) continue;
    if (curCnt === 3) score += 145;
    else if (curCnt === 2) score += 22;
    else if (curCnt === 1) score += 2;
    else if (oppCnt === 3) score -= 160;
    else if (oppCnt === 2) score -= 25;
    else if (oppCnt === 1) score -= 2;
  }

  return score;
}

interface SearchState {
  cells: Int8Array;
  nextRow: Int8Array; // next playable row index (rows-1 down to 0, -1 if full)
  geo: GridGeometry;
  deadline: number;
  aborted: boolean;
  nodes: number;
}

function storeTT(
  idx: number,
  h1: number,
  h2: number,
  depth: number,
  score: number,
  origAlpha: number,
  beta: number,
  bestCol: number,
): void {
  if (ttGen[idx] === currentGen && ttDepth[idx] > depth) return;
  ttGen[idx] = currentGen;
  ttKey1[idx] = h1;
  ttKey2[idx] = h2;
  ttDepth[idx] = depth;
  ttScore[idx] = score;
  ttMove[idx] = bestCol;
  if (score <= origAlpha) ttFlag[idx] = FLAG_UPPER;
  else if (score >= beta) ttFlag[idx] = FLAG_LOWER;
  else ttFlag[idx] = FLAG_EXACT;
}

function negamax(
  curPlayer: number,
  oppPlayer: number,
  moveCount: number,
  depth: number,
  alpha: number,
  beta: number,
  h1: number,
  h2: number,
  st: SearchState,
): number {
  st.nodes++;
  if ((st.nodes & 2047) === 0 && performance.now() >= st.deadline) {
    st.aborted = true;
    return 0;
  }

  const { geo, cells, nextRow } = st;
  if (moveCount === geo.totalCells) return 0;

  // Immediate win check
  for (let i = 0; i < geo.cols; i++) {
    const col = geo.colOrder[i];
    const r = nextRow[col];
    if (r >= 0 && isWinningPlacement(cells, geo.rows, geo.cols, r, col, curPlayer)) {
      return WIN_SCORE - moveCount;
    }
  }

  if (depth === 0) {
    return evaluateBoard(cells, geo, curPlayer, oppPlayer);
  }

  const maxPossible = WIN_SCORE - (moveCount + 2);
  if (beta > maxPossible) {
    beta = maxPossible;
    if (alpha >= beta) return beta;
  }

  const origAlpha = alpha;
  const ttIdx = h1 & TT_MASK;
  let ttBestCol = -1;

  if (ttGen[ttIdx] === currentGen && ttKey1[ttIdx] === h1 && ttKey2[ttIdx] === h2) {
    ttBestCol = ttMove[ttIdx];
    if (ttDepth[ttIdx] >= depth) {
      const flag = ttFlag[ttIdx];
      const val = ttScore[ttIdx];
      if (flag === FLAG_EXACT) return val;
      if (flag === FLAG_LOWER && val > alpha) alpha = val;
      else if (flag === FLAG_UPPER && val < beta) beta = val;
      if (alpha >= beta) return val;
    }
  }

  // Forced block & double-threat check
  let forcedCol = -1;
  let oppThreats = 0;
  for (let i = 0; i < geo.cols; i++) {
    const col = geo.colOrder[i];
    const r = nextRow[col];
    if (r >= 0 && isWinningPlacement(cells, geo.rows, geo.cols, r, col, oppPlayer)) {
      forcedCol = col;
      oppThreats++;
    }
  }

  if (oppThreats >= 2) {
    return -(WIN_SCORE - (moveCount + 1));
  }

  let bestScore = -Infinity;
  let bestCol = -1;

  const tryCol = (col: number): boolean => {
    const r = nextRow[col];
    if (r < 0) return false;
    const cellIdx = r * geo.cols + col;
    const zIdx = cellIdx * 3 + curPlayer;

    cells[cellIdx] = curPlayer;
    nextRow[col] = r - 1;

    const score = -negamax(
      oppPlayer,
      curPlayer,
      moveCount + 1,
      depth - 1,
      -beta,
      -alpha,
      h1 ^ zobrist1[zIdx] ^ sideHash1,
      h2 ^ zobrist2[zIdx] ^ sideHash2,
      st,
    );

    cells[cellIdx] = 0;
    nextRow[col] = r;

    if (st.aborted) return true;

    if (score > bestScore) {
      bestScore = score;
      bestCol = col;
    }
    if (score > alpha) alpha = score;
    return alpha >= beta;
  };

  if (forcedCol !== -1) {
    tryCol(forcedCol);
  } else {
    if (ttBestCol >= 0 && nextRow[ttBestCol] >= 0) {
      const cut = tryCol(ttBestCol);
      if (cut || st.aborted) {
        if (!st.aborted) storeTT(ttIdx, h1, h2, depth, bestScore, origAlpha, beta, bestCol);
        return bestScore;
      }
    }

    for (let i = 0; i < geo.cols; i++) {
      const col = geo.colOrder[i];
      if (col === ttBestCol || nextRow[col] < 0) continue;
      const cut = tryCol(col);
      if (cut || st.aborted) break;
    }
  }

  if (!st.aborted && bestCol !== -1) {
    storeTT(ttIdx, h1, h2, depth, bestScore, origAlpha, beta, bestCol);
  }

  return bestScore;
}

/**
 * Computes the bot's column choice for ANY Connect Four grid size (6x5, 7x6, 8x7, 9x7).
 * - 'god': Iterative deepening Negamax + Transposition Table + Forced-Block & Fork Detection.
 * - 'master': Depth 5 tactical alpha-beta.
 * - 'casual': Depth 2 with gentle forgiveness.
 */
export function getBestConnectFourMove(
  board: CellValue[][],
  botPlayer: PlayerMark,
  difficulty: BotDifficulty = 'god',
  timeBudgetMs = 240,
): ConnectFourMove | null {
  const rows = board.length;
  const cols = rows > 0 ? board[0].length : 0;
  if (rows === 0 || cols === 0) return null;

  const geo = getGridGeometry(rows, cols);
  const validCols = geo.colOrder.filter((col) => getConnectFourDropRow(board, col) !== -1);
  if (validCols.length === 0) return null;

  const oppPlayer: PlayerMark = botPlayer === 1 ? 2 : 1;

  const cells = new Int8Array(geo.totalCells);
  const nextRow = new Int8Array(cols);
  nextRow.fill(-1);

  let moveCount = 0;
  let h1 = 0;
  let h2 = 0;

  for (let c = 0; c < cols; c++) {
    for (let r = rows - 1; r >= 0; r--) {
      const val = board[r][c];
      if (val !== 0) {
        const cellIdx = r * cols + c;
        cells[cellIdx] = val;
        const zIdx = cellIdx * 3 + val;
        h1 ^= zobrist1[zIdx];
        h2 ^= zobrist2[zIdx];
        moveCount++;
      } else if (nextRow[c] === -1) {
        nextRow[c] = r;
      }
    }
  }
  if (botPlayer === 2) {
    h1 ^= sideHash1;
    h2 ^= sideHash2;
  }

  // 1. Always take an immediate winning move
  for (const col of validCols) {
    const r = nextRow[col];
    if (r >= 0 && isWinningPlacement(cells, rows, cols, r, col, botPlayer)) {
      return { col, score: WIN_SCORE - moveCount, depth: 1 };
    }
  }

  // 2. Opening center control on empty / 1-ply board
  const centerCol = Math.floor(cols / 2);
  if (difficulty !== 'casual' && moveCount <= 1 && nextRow[centerCol] >= 0) {
    return { col: centerCol, score: 50, depth: 1 };
  }

  // 3. Casual mode: softer play with occasional blocks
  if (difficulty === 'casual') {
    if (Math.random() < 0.55) {
      for (const col of validCols) {
        const r = nextRow[col];
        if (r >= 0 && isWinningPlacement(cells, rows, cols, r, col, oppPlayer)) {
          return { col, score: 0, depth: 1 };
        }
      }
    }
    if (Math.random() < 0.35) {
      const pick = validCols[Math.floor(Math.random() * validCols.length)];
      return { col: pick, score: 0, depth: 1 };
    }
  }

  // 4. Urgent single block
  const urgentBlocks: number[] = [];
  for (const col of validCols) {
    const r = nextRow[col];
    if (r >= 0 && isWinningPlacement(cells, rows, cols, r, col, oppPlayer)) {
      urgentBlocks.push(col);
    }
  }
  if (urgentBlocks.length === 1) {
    return { col: urgentBlocks[0], score: 0, depth: 1 };
  }

  // 5. Reset TT generation cleanly
  currentGen = (currentGen + 1) & 0xffff;
  if (currentGen === 0) {
    ttGen.fill(0);
    currentGen = 1;
  }

  const remainingPlies = geo.totalCells - moveCount;
  const maxDepth =
    difficulty === 'casual'
      ? Math.min(2, remainingPlies)
      : difficulty === 'master'
        ? Math.min(5, remainingPlies)
        : Math.min(remainingPlies <= 14 ? remainingPlies : 11, remainingPlies);

  const budget = difficulty === 'god' ? timeBudgetMs : difficulty === 'master' ? 90 : 30;
  const deadline = performance.now() + budget;

  let bestCol = validCols[0];
  let bestScore = -Infinity;
  let completedDepth = 1;
  const rootOrder = [...validCols];

  for (let depth = 1; depth <= maxDepth; depth++) {
    const st: SearchState = {
      cells: new Int8Array(cells),
      nextRow: new Int8Array(nextRow),
      geo,
      deadline,
      aborted: false,
      nodes: 0,
    };

    let iterBestCol = rootOrder[0];
    let iterBestScore = -Infinity;
    let alpha = -Infinity;
    const beta = Infinity;

    for (let i = 0; i < rootOrder.length; i++) {
      const col = rootOrder[i];
      const r = st.nextRow[col];
      if (r < 0) continue;

      const cellIdx = r * cols + col;
      const zIdx = cellIdx * 3 + botPlayer;

      st.cells[cellIdx] = botPlayer;
      st.nextRow[col] = r - 1;

      const score = -negamax(
        oppPlayer,
        botPlayer,
        moveCount + 1,
        depth - 1,
        -beta,
        -alpha,
        h1 ^ zobrist1[zIdx] ^ sideHash1,
        h2 ^ zobrist2[zIdx] ^ sideHash2,
        st,
      );

      st.cells[cellIdx] = 0;
      st.nextRow[col] = r;

      if (st.aborted) break;

      if (score > iterBestScore) {
        iterBestScore = score;
        iterBestCol = col;
      }
      if (score > alpha) alpha = score;
    }

    if (st.aborted) break;

    bestCol = iterBestCol;
    bestScore = iterBestScore;
    completedDepth = depth;

    const pvIdx = rootOrder.indexOf(bestCol);
    if (pvIdx > 0) {
      rootOrder.splice(pvIdx, 1);
      rootOrder.unshift(bestCol);
    }

    if (bestScore >= WIN_SCORE - geo.totalCells) break;
    if (performance.now() >= deadline) break;
  }

  return { col: bestCol, score: bestScore, depth: completedDepth };
}
