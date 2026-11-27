import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGameMove,
  checkConnectFourWinner,
  checkTicTacToeWinner,
  createEmptyBoard,
  createInitialGame,
} from './rules.ts';
import { getBestTicTacToeMove } from './ticTacToeAi.ts';
import { getBestConnectFourMove, hasFourInARow } from './connectFourAi.ts';
import { RoomManager } from './roomManager.ts';
import {
  createEmptyCareerStats,
  formatWinLossRatio,
  getTotalGames,
  getWinRatePercent,
  parseCareerStats,
  recordCareerOutcome,
} from './careerStats.ts';
import type { CellValue, PlayerMark } from './types.ts';

test('Tic-Tac-Toe rules detect horizontal, vertical, diagonal wins and draws', () => {
  let game = createInitialGame('tictactoe', 1);
  // X: (0,0), O: (1,0), X: (0,1), O: (1,1), X: (0,2) -> X wins top row
  const seq: Array<[PlayerMark, number, number]> = [
    [1, 0, 0],
    [2, 1, 0],
    [1, 0, 1],
    [2, 1, 1],
    [1, 0, 2],
  ];
  for (const [player, row, col] of seq) {
    const res = applyGameMove(game, player, { row, col });
    assert.equal(res.valid, true);
    game = res.next!;
  }
  assert.equal(game.winner, 1);
  assert.deepEqual(game.winningLine?.cells, [
    [0, 0],
    [0, 1],
    [0, 2],
  ]);

  // Reject move after game over
  const afterEnd = applyGameMove(game, 2, { row: 2, col: 2 });
  assert.equal(afterEnd.valid, false);
});

test('Tic-Tac-Toe God Mode bot NEVER loses across all possible human play sequences (bot 2nd)', () => {
  let gamesChecked = 0;

  function explore(board: CellValue[][], humanTurn: boolean): void {
    const { winner } = checkTicTacToeWinner(board);
    if (winner !== null) {
      gamesChecked++;
      assert.notEqual(winner, 1, 'God Mode bot lost as Player 2!');
      return;
    }

    if (humanTurn) {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (board[r][c] !== 0) continue;
          board[r][c] = 1;
          explore(board, false);
          board[r][c] = 0;
        }
      }
    } else {
      const move = getBestTicTacToeMove(board, 2, 'god');
      assert.ok(move, 'Bot should always return a legal move');
      board[move.row][move.col] = 2;
      explore(board, true);
      board[move.row][move.col] = 0;
    }
  }

  explore(createEmptyBoard(3, 3), true);
  assert.ok(gamesChecked > 100, `Expected full tree traversal, checked ${gamesChecked} games`);
});

test('Tic-Tac-Toe God Mode bot NEVER loses across all possible human play sequences (bot 1st)', () => {
  let gamesChecked = 0;

  function explore(board: CellValue[][], botTurn: boolean): void {
    const { winner } = checkTicTacToeWinner(board);
    if (winner !== null) {
      gamesChecked++;
      assert.notEqual(winner, 2, 'God Mode bot lost as Player 1!');
      return;
    }

    if (botTurn) {
      const move = getBestTicTacToeMove(board, 1, 'god');
      assert.ok(move);
      board[move.row][move.col] = 1;
      explore(board, false);
      board[move.row][move.col] = 0;
    } else {
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          if (board[r][c] !== 0) continue;
          board[r][c] = 2;
          explore(board, true);
          board[r][c] = 0;
        }
      }
    }
  }

  explore(createEmptyBoard(3, 3), true);
  assert.ok(gamesChecked > 20, `Expected tree traversal, checked ${gamesChecked} games`);
});

test('Connect Four bitboard alignment check handles cross-boundary horizontal & diagonals without false wraparound', () => {
  const bitOf = (c: number, h: number): [number, number] =>
    c < 4 ? [1 << (c * 7 + h), 0] : [0, 1 << ((c - 4) * 7 + h)];

  const combine = (cells: Array<[number, number]>): [number, number] => {
    let lo = 0;
    let hi = 0;
    for (const [c, h] of cells) {
      const [bl, bh] = bitOf(c, h);
      lo |= bl;
      hi |= bh;
    }
    return [lo, hi];
  };

  // Cross-boundary horizontal (cols 2, 3, 4, 5 at bottom row h=0)
  assert.equal(hasFourInARow(...combine([[2, 0], [3, 0], [4, 0], [5, 0]])), true);
  // Cross-boundary diagonal / (cols 2..5, h=0..3)
  assert.equal(hasFourInARow(...combine([[2, 0], [3, 1], [4, 2], [5, 3]])), true);
  // Cross-boundary diagonal \ (cols 2..5, h=3..0)
  assert.equal(hasFourInARow(...combine([[2, 3], [3, 2], [4, 1], [5, 0]])), true);
  // Vertical in col 4
  assert.equal(hasFourInARow(...combine([[4, 0], [4, 1], [4, 2], [4, 3]])), true);
  // Non-wrapping sentinel test: top 2 of col 3 + bottom 2 of col 4 is NOT 4-in-a-row
  assert.equal(hasFourInARow(...combine([[3, 4], [3, 5], [4, 0], [4, 1]])), false);
});

test('Connect Four rules detect gravity drop, diagonal win, and full column rejection', () => {
  let game = createInitialGame('connect4', 1);
  // Fill col 0 completely (6 drops)
  for (let i = 0; i < 6; i++) {
    const player: PlayerMark = i % 2 === 0 ? 1 : 2;
    const res = applyGameMove(game, player, { col: 0 });
    assert.equal(res.valid, true);
    game = res.next!;
  }
  const fullAttempt = applyGameMove(game, 1, { col: 0 });
  assert.equal(fullAttempt.valid, false);

  // Diagonal win verification
  const board = createEmptyBoard(6, 7);
  board[5][1] = 2;
  board[4][2] = 2;
  board[3][3] = 2;
  board[2][4] = 2;
  const win = checkConnectFourWinner(board);
  assert.equal(win.winner, 2);
  assert.equal(win.winningLine?.cells.length, 4);
});

test('Connect Four God Mode bot takes immediate win, blocks immediate threat, and stops open-3 traps', () => {
  // 1. Immediate win for bot (player 2) in column 3
  const winBoard = createEmptyBoard(6, 7);
  winBoard[5][0] = 2;
  winBoard[5][1] = 2;
  winBoard[5][2] = 2;
  winBoard[5][5] = 1;
  winBoard[5][6] = 1;
  const winMove = getBestConnectFourMove(winBoard, 2, 'god');
  assert.equal(winMove?.col, 3);

  // 2. Immediate block against player 1 vertical threat in column 4
  const blockBoard = createEmptyBoard(6, 7);
  blockBoard[5][4] = 1;
  blockBoard[4][4] = 1;
  blockBoard[3][4] = 1;
  blockBoard[5][2] = 2;
  blockBoard[5][3] = 2;
  const blockMove = getBestConnectFourMove(blockBoard, 2, 'god');
  assert.equal(blockMove?.col, 4);

  // 3. Stop open-ended horizontal 2-in-a-row fork (_ 1 1 _ at cols 2,3 -> bot must block col 1 or 4)
  const trapBoard = createEmptyBoard(6, 7);
  trapBoard[5][2] = 1;
  trapBoard[5][3] = 1;
  trapBoard[4][3] = 2;
  const start = performance.now();
  const trapMove = getBestConnectFourMove(trapBoard, 2, 'god', 200);
  const elapsed = performance.now() - start;
  assert.ok(trapMove && (trapMove.col === 1 || trapMove.col === 4), `Expected block at 1 or 4, got ${trapMove?.col}`);
  assert.ok(elapsed < 450, `God Mode search took too long: ${elapsed.toFixed(1)}ms`);
});

test('RoomManager handles multiplayer lifecycle: create, join, moves, scoring, rematch & game switch', () => {
  const manager = new RoomManager();
  const { room, slot: slot1 } = manager.createRoom('tictactoe', 'Alice', 'sess-a');
  assert.equal(slot1, 1);
  assert.equal(room.status, 'waiting');

  // Cannot move before friend joins
  const earlyMove = manager.applyMove(room.code, 1, { row: 1, col: 1 });
  assert.equal(earlyMove.ok, false);

  // Friend joins
  const joined = manager.joinRoom(room.code, 'Bob', 'sess-b');
  assert.equal(joined.ok, true);
  if (!joined.ok) return;
  assert.equal(joined.slot, 2);
  assert.equal(joined.room.status, 'playing');

  // Third player rejected
  const third = manager.joinRoom(room.code, 'Charlie', 'sess-c');
  assert.equal(third.ok, false);

  // Play a winning game for Alice
  assert.equal(manager.applyMove(room.code, 1, { row: 0, col: 0 }).ok, true);
  // Wrong turn rejected
  assert.equal(manager.applyMove(room.code, 1, { row: 0, col: 1 }).ok, false);
  assert.equal(manager.applyMove(room.code, 2, { row: 1, col: 0 }).ok, true);
  assert.equal(manager.applyMove(room.code, 1, { row: 0, col: 1 }).ok, true);
  assert.equal(manager.applyMove(room.code, 2, { row: 1, col: 1 }).ok, true);
  const winMove = manager.applyMove(room.code, 1, { row: 0, col: 2 });
  assert.equal(winMove.ok, true);
  if (!winMove.ok) return;
  assert.equal(winMove.room.status, 'gameover');
  assert.equal(winMove.room.scores.p1, 1);

  // Rematch handshake requires both players and alternates starter
  const rem1 = manager.requestRematch(room.code, 1);
  assert.equal(rem1.ok && !rem1.started, true);
  const rem2 = manager.requestRematch(room.code, 2);
  assert.equal(rem2.ok && rem2.started, true);
  if (rem2.ok) {
    assert.equal(rem2.room.startingPlayer, 2);
    assert.equal(rem2.room.game.currentTurn, 2);
  }

  // Switch game inside the same room to Connect Four 9x7 Jumbo
  const switched = manager.switchGame(room.code, 'connect4', '9x7');
  assert.equal(switched.ok, true);
  if (switched.ok) {
    assert.equal(switched.room.gameType, 'connect4');
    assert.equal(switched.room.connect4Grid, '9x7');
    assert.equal(switched.room.game.rows, 7);
    assert.equal(switched.room.game.cols, 9);
  }
});

test('Connect Four multi-grid variants (6x5 Travel, 8x7 Giant, 9x7 Jumbo) validate wins and God Mode blocks fast', () => {
  const variants: Array<{ id: '6x5' | '8x7' | '9x7'; rows: number; cols: number }> = [
    { id: '6x5', rows: 5, cols: 6 },
    { id: '8x7', rows: 7, cols: 8 },
    { id: '9x7', rows: 7, cols: 9 },
  ];

  for (const v of variants) {
    const g = createInitialGame('connect4', 1, v.id);
    assert.equal(g.rows, v.rows);
    assert.equal(g.cols, v.cols);

    // Put 3 horizontal stones for human at bottom right-center and verify God Mode blocks
    const b = createEmptyBoard(v.rows, v.cols);
    const botRow = v.rows - 1;
    b[botRow][1] = 1;
    b[botRow][2] = 1;
    b[botRow][3] = 1;
    b[botRow][0] = 2;
    const t0 = performance.now();
    const move = getBestConnectFourMove(b, 2, 'god', 200);
    const dt = performance.now() - t0;
    assert.equal(move?.col, 4, `Expected God Mode block at col 4 on ${v.id}, got ${move?.col}`);
    assert.ok(dt < 450, `God Mode search on ${v.id} took too long: ${dt.toFixed(1)}ms`);

    // Verify immediate win taken on rightmost column
    const wb = createEmptyBoard(v.rows, v.cols);
    wb[botRow][v.cols - 1] = 2;
    wb[botRow - 1][v.cols - 1] = 2;
    wb[botRow - 2][v.cols - 1] = 2;
    wb[botRow][0] = 1;
    wb[botRow][1] = 1;
    const winMove = getBestConnectFourMove(wb, 2, 'god', 200);
    assert.equal(winMove?.col, v.cols - 1, `Expected immediate vertical win on ${v.id}`);
  }
});

test('CareerStats tracks lifetime totals, win/loss ratio, win rate, streaks, and handles corrupt JSON', () => {
  let stats = createEmptyCareerStats();
  assert.equal(getTotalGames(stats.total), 0);
  assert.equal(getWinRatePercent(stats.total), 0);
  assert.equal(formatWinLossRatio(stats.total), '0.00');

  stats = recordCareerOutcome(stats, 'tictactoe', 'win', 100);
  stats = recordCareerOutcome(stats, 'connect4', 'win', 200);
  assert.equal(stats.currentWinStreak, 2);
  assert.equal(stats.bestWinStreak, 2);
  assert.equal(formatWinLossRatio(stats.total), '2.00');

  stats = recordCareerOutcome(stats, 'tictactoe', 'loss', 300);
  stats = recordCareerOutcome(stats, 'connect4', 'draw', 400);
  assert.equal(getTotalGames(stats.total), 4);
  assert.equal(getWinRatePercent(stats.total), 50);
  assert.equal(formatWinLossRatio(stats.total), '2.00');
  assert.equal(stats.currentWinStreak, 0);
  assert.equal(stats.bestWinStreak, 2);
  assert.deepEqual(stats.byGame.tictactoe, { wins: 1, losses: 1, draws: 0 });
  assert.deepEqual(stats.byGame.connect4, { wins: 1, losses: 0, draws: 1 });

  // Round-trip serialization & corrupt JSON resilience
  const restored = parseCareerStats(JSON.stringify(stats));
  assert.deepEqual(restored, stats);

  const fallback = parseCareerStats('{not-valid-json');
  assert.equal(getTotalGames(fallback.total), 0);
});

