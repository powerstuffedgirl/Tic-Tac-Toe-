import {
  CONNECT_FOUR_GRIDS,
  type CellValue,
  type ConnectFourGridId,
  type GameSnapshot,
  type GameType,
  type PlayerMark,
  type WinningLine,
} from './types.ts';

export const TTT_SIZE = 3;
export const C4_ROWS = 6;
export const C4_COLS = 7;

export function isValidConnectFourGrid(value: unknown): value is ConnectFourGridId {
  return value === '6x5' || value === '7x6' || value === '8x7' || value === '9x7';
}

export function getBoardDimensions(
  gameType: GameType,
  connect4Grid: ConnectFourGridId = '7x6',
): { rows: number; cols: number } {
  if (gameType === 'tictactoe') {
    return { rows: TTT_SIZE, cols: TTT_SIZE };
  }
  const spec = CONNECT_FOUR_GRIDS[connect4Grid] ?? CONNECT_FOUR_GRIDS['7x6'];
  return { rows: spec.rows, cols: spec.cols };
}

export function createEmptyBoard(rows: number, cols: number): CellValue[][] {
  return Array.from({ length: rows }, () => Array<CellValue>(cols).fill(0));
}

export function cloneBoard(board: CellValue[][]): CellValue[][] {
  return board.map((row) => [...row]);
}

export function createInitialGame(
  gameType: GameType,
  startingPlayer: PlayerMark = 1,
  connect4Grid: ConnectFourGridId = '7x6',
): GameSnapshot {
  const { rows, cols } = getBoardDimensions(gameType, connect4Grid);
  return {
    gameType,
    connect4Grid,
    rows,
    cols,
    board: createEmptyBoard(rows, cols),
    currentTurn: startingPlayer,
    winner: null,
    winningLine: null,
    lastMove: null,
    moveCount: 0,
  };
}

export function otherPlayer(player: PlayerMark): PlayerMark {
  return player === 1 ? 2 : 1;
}

export function checkTicTacToeWinner(board: CellValue[][]): {
  winner: PlayerMark | 'draw' | null;
  winningLine: WinningLine | null;
} {
  const lines: Array<Array<[number, number]>> = [
    // Rows
    [[0, 0], [0, 1], [0, 2]],
    [[1, 0], [1, 1], [1, 2]],
    [[2, 0], [2, 1], [2, 2]],
    // Columns
    [[0, 0], [1, 0], [2, 0]],
    [[0, 1], [1, 1], [2, 1]],
    [[0, 2], [1, 2], [2, 2]],
    // Diagonals
    [[0, 0], [1, 1], [2, 2]],
    [[0, 2], [1, 1], [2, 0]],
  ];

  for (const line of lines) {
    const [r0, c0] = line[0];
    const [r1, c1] = line[1];
    const [r2, c2] = line[2];
    const v = board[r0][c0];
    if (v !== 0 && v === board[r1][c1] && v === board[r2][c2]) {
      return { winner: v, winningLine: { cells: line } };
    }
  }

  let hasEmpty = false;
  for (let r = 0; r < TTT_SIZE; r++) {
    for (let c = 0; c < TTT_SIZE; c++) {
      if (board[r][c] === 0) {
        hasEmpty = true;
        break;
      }
    }
    if (hasEmpty) break;
  }

  if (!hasEmpty) {
    return { winner: 'draw', winningLine: null };
  }

  return { winner: null, winningLine: null };
}

export function getConnectFourDropRow(board: CellValue[][], col: number): number {
  const rows = board.length;
  const cols = rows > 0 ? board[0].length : 0;
  if (col < 0 || col >= cols) return -1;
  for (let r = rows - 1; r >= 0; r--) {
    if (board[r][col] === 0) {
      return r;
    }
  }
  return -1;
}

export function checkConnectFourWinner(board: CellValue[][]): {
  winner: PlayerMark | 'draw' | null;
  winningLine: WinningLine | null;
} {
  const rows = board.length;
  const cols = rows > 0 ? board[0].length : 0;

  const directions: Array<[number, number]> = [
    [0, 1],  // horizontal
    [1, 0],  // vertical
    [1, 1],  // diagonal down-right
    [-1, 1], // diagonal up-right
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (cell === 0) continue;

      for (const [dr, dc] of directions) {
        const line: Array<[number, number]> = [[r, c]];
        let nr = r + dr;
        let nc = c + dc;
        while (
          nr >= 0 &&
          nr < rows &&
          nc >= 0 &&
          nc < cols &&
          board[nr][nc] === cell
        ) {
          line.push([nr, nc]);
          nr += dr;
          nc += dc;
        }
        if (line.length >= 4) {
          return { winner: cell, winningLine: { cells: line } };
        }
      }
    }
  }

  let topFull = true;
  for (let c = 0; c < cols; c++) {
    if (board[0][c] === 0) {
      topFull = false;
      break;
    }
  }

  if (topFull) {
    return { winner: 'draw', winningLine: null };
  }

  return { winner: null, winningLine: null };
}

export interface MoveResult {
  valid: boolean;
  error?: string;
  next?: GameSnapshot;
}

export function applyGameMove(
  state: GameSnapshot,
  player: PlayerMark,
  move: { row?: number; col: number },
): MoveResult {
  if (state.winner !== null) {
    return { valid: false, error: 'Game is already over.' };
  }
  if (state.currentTurn !== player) {
    return { valid: false, error: 'Not your turn.' };
  }

  if (state.gameType === 'tictactoe') {
    const row = move.row;
    const col = move.col;
    if (
      typeof row !== 'number' ||
      !Number.isInteger(row) ||
      !Number.isInteger(col) ||
      row < 0 ||
      row >= TTT_SIZE ||
      col < 0 ||
      col >= TTT_SIZE
    ) {
      return { valid: false, error: 'Invalid square.' };
    }
    if (state.board[row][col] !== 0) {
      return { valid: false, error: 'Square is already occupied.' };
    }

    const nextBoard = cloneBoard(state.board);
    nextBoard[row][col] = player;
    const outcome = checkTicTacToeWinner(nextBoard);
    return {
      valid: true,
      next: {
        ...state,
        board: nextBoard,
        currentTurn: outcome.winner === null ? otherPlayer(player) : state.currentTurn,
        winner: outcome.winner,
        winningLine: outcome.winningLine,
        lastMove: { row, col, player },
        moveCount: state.moveCount + 1,
      },
    };
  }

  // Dynamic Connect Four (supports 6x5, 7x6, 8x7, 9x7)
  const col = move.col;
  if (!Number.isInteger(col) || col < 0 || col >= state.cols) {
    return { valid: false, error: 'Invalid column.' };
  }
  const dropRow = getConnectFourDropRow(state.board, col);
  if (dropRow === -1) {
    return { valid: false, error: 'Column is full.' };
  }

  const nextBoard = cloneBoard(state.board);
  nextBoard[dropRow][col] = player;
  const outcome = checkConnectFourWinner(nextBoard);

  return {
    valid: true,
    next: {
      ...state,
      board: nextBoard,
      currentTurn: outcome.winner === null ? otherPlayer(player) : state.currentTurn,
      winner: outcome.winner,
      winningLine: outcome.winningLine,
      lastMove: { row: dropRow, col, player },
      moveCount: state.moveCount + 1,
    },
  };
}
