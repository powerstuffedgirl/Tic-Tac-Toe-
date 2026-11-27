import type {
  ConnectFourGridId,
  GameSnapshot,
  GameType,
  OnlinePlayerInfo,
  PlayerMark,
  RoomStatePayload,
  ScoreBoard,
} from './types.ts';
import { applyGameMove, createInitialGame, isValidConnectFourGrid, otherPlayer } from './rules.ts';

interface PlayerSeat extends OnlinePlayerInfo {
  sessionId: string;
}

export interface RoomRecord {
  code: string;
  gameType: GameType;
  connect4Grid: ConnectFourGridId;
  status: 'waiting' | 'playing' | 'gameover';
  players: {
    1: PlayerSeat | null;
    2: PlayerSeat | null;
  };
  startingPlayer: PlayerMark;
  game: GameSnapshot;
  scores: ScoreBoard;
  updatedAt: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function sanitizeName(raw: string, fallback: string): string {
  const cleaned = (raw || '').trim().replace(/\s+/g, ' ').slice(0, 18);
  return cleaned.length > 0 ? cleaned : fallback;
}

export class RoomManager {
  private rooms = new Map<string, RoomRecord>();

  generateRoomCode(): string {
    for (let attempt = 0; attempt < 40; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `R${Date.now().toString(36).toUpperCase().slice(-5)}`;
  }

  createRoom(
    gameType: GameType,
    name: string,
    sessionId: string,
    connect4Grid: ConnectFourGridId = '7x6',
  ): {
    room: RoomRecord;
    slot: PlayerMark;
  } {
    const code = this.generateRoomCode();
    const safeGrid: ConnectFourGridId = isValidConnectFourGrid(connect4Grid) ? connect4Grid : '7x6';
    const room: RoomRecord = {
      code,
      gameType,
      connect4Grid: safeGrid,
      status: 'waiting',
      players: {
        1: {
          slot: 1,
          name: sanitizeName(name, 'Player 1'),
          sessionId,
          connected: true,
          wantsRematch: false,
        },
        2: null,
      },
      startingPlayer: 1,
      game: createInitialGame(gameType, 1, safeGrid),
      scores: { p1: 0, p2: 0, draws: 0 },
      updatedAt: Date.now(),
    };
    this.rooms.set(code, room);
    return { room, slot: 1 };
  }

  joinRoom(
    rawCode: string,
    name: string,
    sessionId: string,
  ): { ok: true; room: RoomRecord; slot: PlayerMark } | { ok: false; error: string } {
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) {
      return { ok: false, error: 'Please enter a 6-character room code.' };
    }
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Room "${code}" was not found. Double-check the code or create a new room.` };
    }

    // Reconnect existing session
    if (room.players[1]?.sessionId === sessionId) {
      room.players[1].connected = true;
      if (name.trim()) room.players[1].name = sanitizeName(name, room.players[1].name);
      room.updatedAt = Date.now();
      return { ok: true, room, slot: 1 };
    }
    if (room.players[2]?.sessionId === sessionId) {
      room.players[2].connected = true;
      if (name.trim()) room.players[2].name = sanitizeName(name, room.players[2].name);
      room.updatedAt = Date.now();
      return { ok: true, room, slot: 2 };
    }

    // Fill open seat 2
    if (!room.players[2]) {
      room.players[2] = {
        slot: 2,
        name: sanitizeName(name, 'Player 2'),
        sessionId,
        connected: true,
        wantsRematch: false,
      };
      if (room.status === 'waiting') {
        room.status = 'playing';
      }
      room.updatedAt = Date.now();
      return { ok: true, room, slot: 2 };
    }

    // Fill open seat 1 if seat 1 left
    if (!room.players[1]) {
      room.players[1] = {
        slot: 1,
        name: sanitizeName(name, 'Player 1'),
        sessionId,
        connected: true,
        wantsRematch: false,
      };
      if (room.status === 'waiting') {
        room.status = 'playing';
      }
      room.updatedAt = Date.now();
      return { ok: true, room, slot: 1 };
    }

    return { ok: false, error: 'This room already has two players.' };
  }

  applyMove(
    code: string,
    slot: PlayerMark,
    move: { row?: number; col: number },
  ): { ok: true; room: RoomRecord } | { ok: false; error: string } {
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (!room.players[1] || !room.players[2]) {
      return { ok: false, error: 'Waiting for your friend to join before making a move.' };
    }
    if (room.status !== 'playing') {
      return { ok: false, error: 'Match is not active.' };
    }

    const result = applyGameMove(room.game, slot, move);
    if (!result.valid || !result.next) {
      return { ok: false, error: result.error || 'Invalid move.' };
    }

    room.game = result.next;
    if (room.game.winner !== null) {
      room.status = 'gameover';
      if (room.game.winner === 1) room.scores.p1 += 1;
      else if (room.game.winner === 2) room.scores.p2 += 1;
      else room.scores.draws += 1;
    }
    room.updatedAt = Date.now();
    return { ok: true, room };
  }

  requestRematch(
    code: string,
    slot: PlayerMark,
  ): { ok: true; room: RoomRecord; started: boolean } | { ok: false; error: string } {
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room not found.' };

    const seat = room.players[slot];
    if (!seat) return { ok: false, error: 'Player not in room.' };

    seat.wantsRematch = true;
    room.updatedAt = Date.now();

    const bothReady =
      Boolean(room.players[1]?.wantsRematch) && Boolean(room.players[2]?.wantsRematch);

    if (bothReady) {
      room.startingPlayer = otherPlayer(room.startingPlayer);
      room.game = createInitialGame(room.gameType, room.startingPlayer, room.connect4Grid);
      room.status = 'playing';
      if (room.players[1]) room.players[1].wantsRematch = false;
      if (room.players[2]) room.players[2].wantsRematch = false;
      return { ok: true, room, started: true };
    }

    return { ok: true, room, started: false };
  }

  switchGame(
    code: string,
    nextGameType: GameType,
    nextConnect4Grid?: ConnectFourGridId,
  ): { ok: true; room: RoomRecord } | { ok: false; error: string } {
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'Room not found.' };
    if (nextGameType !== 'tictactoe' && nextGameType !== 'connect4') {
      return { ok: false, error: 'Unsupported game type.' };
    }

    const safeGrid: ConnectFourGridId = isValidConnectFourGrid(nextConnect4Grid)
      ? nextConnect4Grid
      : room.connect4Grid;

    room.gameType = nextGameType;
    room.connect4Grid = safeGrid;
    room.startingPlayer = 1;
    room.game = createInitialGame(nextGameType, 1, safeGrid);
    room.status = room.players[1] && room.players[2] ? 'playing' : 'waiting';
    if (room.players[1]) room.players[1].wantsRematch = false;
    if (room.players[2]) room.players[2].wantsRematch = false;
    room.updatedAt = Date.now();
    return { ok: true, room };
  }

  setDisconnected(code: string, slot: PlayerMark): RoomRecord | null {
    const room = this.rooms.get(code);
    if (!room) return null;
    const seat = room.players[slot];
    if (seat) {
      seat.connected = false;
      room.updatedAt = Date.now();
    }
    return room;
  }

  leaveRoom(code: string, slot: PlayerMark): RoomRecord | null {
    const room = this.rooms.get(code);
    if (!room) return null;
    room.players[slot] = null;
    if (!room.players[1] && !room.players[2]) {
      this.rooms.delete(code);
      return null;
    }
    room.status = 'waiting';
    if (room.players[1]) room.players[1].wantsRematch = false;
    if (room.players[2]) room.players[2].wantsRematch = false;
    room.updatedAt = Date.now();
    return room;
  }

  getRoom(code: string): RoomRecord | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  pruneStaleRooms(maxIdleMs = 1000 * 60 * 60 * 2): void {
    const cutoff = Date.now() - maxIdleMs;
    for (const [code, room] of this.rooms.entries()) {
      const anyConnected = Boolean(room.players[1]?.connected || room.players[2]?.connected);
      if (!anyConnected && room.updatedAt < cutoff) {
        this.rooms.delete(code);
      }
    }
  }

  toPublicPayload(room: RoomRecord): RoomStatePayload {
    return {
      code: room.code,
      gameType: room.gameType,
      connect4Grid: room.connect4Grid,
      status: room.status,
      players: {
        1: room.players[1]
          ? {
              slot: 1,
              name: room.players[1].name,
              connected: room.players[1].connected,
              wantsRematch: room.players[1].wantsRematch,
            }
          : null,
        2: room.players[2]
          ? {
              slot: 2,
              name: room.players[2].name,
              connected: room.players[2].connected,
              wantsRematch: room.players[2].wantsRematch,
            }
          : null,
      },
      startingPlayer: room.startingPlayer,
      game: room.game,
      scores: { ...room.scores },
    };
  }
}
