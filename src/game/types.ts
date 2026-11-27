export type GameType = 'tictactoe' | 'connect4';

export type ConnectFourGridId = '6x5' | '7x6' | '8x7' | '9x7';

export interface ConnectFourGridOption {
  id: ConnectFourGridId;
  label: string;
  shortLabel: string;
  rows: number;
  cols: number;
  tagline: string;
}

export const CONNECT_FOUR_GRIDS: Record<ConnectFourGridId, ConnectFourGridOption> = {
  '6x5': {
    id: '6x5',
    label: '6 × 5 Travel',
    shortLabel: '6×5 Mini',
    rows: 5,
    cols: 6,
    tagline: 'Compact Hasbro Travel board',
  },
  '7x6': {
    id: '7x6',
    label: '7 × 6 Classic',
    shortLabel: '7×6 Classic',
    rows: 6,
    cols: 7,
    tagline: 'Original 1974 regulation grid',
  },
  '8x7': {
    id: '8x7',
    label: '8 × 7 Giant',
    shortLabel: '8×7 Giant',
    rows: 7,
    cols: 8,
    tagline: 'Expanded tournament board',
  },
  '9x7': {
    id: '9x7',
    label: '9 × 7 Jumbo',
    shortLabel: '9×7 Jumbo',
    rows: 7,
    cols: 9,
    tagline: 'Connect Four XL wide grid',
  },
};

export const CONNECT_FOUR_GRID_LIST: ConnectFourGridOption[] = [
  CONNECT_FOUR_GRIDS['6x5'],
  CONNECT_FOUR_GRIDS['7x6'],
  CONNECT_FOUR_GRIDS['8x7'],
  CONNECT_FOUR_GRIDS['9x7'],
];

export type PlayMode = 'bot' | 'online';

export type BotDifficulty = 'casual' | 'master' | 'god';

export type PlayerMark = 1 | 2; // 1 = Player 1 (Kiss Rose / X), 2 = Player 2 or Bot (Sunny Gold / O)

export type CellValue = 0 | PlayerMark;

export type ScreenPhase = 'title' | 'waiting' | 'playing' | 'paused' | 'gameover';

export type ThemeMode = 'light' | 'dark';

export interface WinningLine {
  cells: Array<[number, number]>; // [row, col] pairs
}

export interface GameSnapshot {
  gameType: GameType;
  connect4Grid: ConnectFourGridId;
  rows: number;
  cols: number;
  board: CellValue[][];
  currentTurn: PlayerMark;
  winner: PlayerMark | 'draw' | null;
  winningLine: WinningLine | null;
  lastMove: { row: number; col: number; player: PlayerMark } | null;
  moveCount: number;
}

export interface ScoreBoard {
  p1: number;
  p2: number;
  draws: number;
}

export interface OnlinePlayerInfo {
  slot: PlayerMark;
  name: string;
  connected: boolean;
  wantsRematch: boolean;
}

export interface RoomStatePayload {
  code: string;
  gameType: GameType;
  connect4Grid: ConnectFourGridId;
  status: 'waiting' | 'playing' | 'gameover';
  players: {
    1: OnlinePlayerInfo | null;
    2: OnlinePlayerInfo | null;
  };
  startingPlayer: PlayerMark;
  game: GameSnapshot;
  scores: ScoreBoard;
}

// Client -> Server WebSocket messages
export type ClientMessage =
  | {
      type: 'room:create';
      gameType: GameType;
      connect4Grid?: ConnectFourGridId;
      name: string;
      sessionId: string;
    }
  | { type: 'room:join'; code: string; name: string; sessionId: string }
  | { type: 'room:move'; row?: number; col: number }
  | { type: 'room:rematch' }
  | { type: 'room:switch_game'; gameType: GameType; connect4Grid?: ConnectFourGridId }
  | { type: 'room:leave' };

// Server -> Client WebSocket messages
export type ServerMessage =
  | { type: 'room:joined'; slot: PlayerMark; room: RoomStatePayload }
  | { type: 'room:state'; room: RoomStatePayload }
  | { type: 'room:error'; message: string; code?: string }
  | { type: 'room:left' };
