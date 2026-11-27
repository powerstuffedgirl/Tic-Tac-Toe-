import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './src/game/roomManager.ts';
import type { ClientMessage, PlayerMark, ServerMessage } from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json());

const roomManager = new RoomManager();

// Lightweight room-check endpoint so invite links can inspect room availability
app.get('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = roomManager.getRoom(code);
  if (!room) {
    res.status(404).json({ exists: false });
    return;
  }
  res.json({
    exists: true,
    code: room.code,
    gameType: room.gameType,
    status: room.status,
    playerCount: (room.players[1] ? 1 : 0) + (room.players[2] ? 1 : 0),
  });
});

const server = http.createServer(app);

// Real-time WebSocket server attached on /ws alongside HTTP on port 3000
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientMeta {
  ws: WebSocket;
  roomCode: string | null;
  slot: PlayerMark | null;
}

const clients = new Map<WebSocket, ClientMeta>();
const roomSockets = new Map<string, Set<WebSocket>>();

function sendMessage(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoomState(code: string): void {
  const room = roomManager.getRoom(code);
  const sockets = roomSockets.get(code);
  if (!room || !sockets) return;
  const payload = roomManager.toPublicPayload(room);
  const msg: ServerMessage = { type: 'room:state', room: payload };
  const serialized = JSON.stringify(msg);
  for (const sock of sockets) {
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(serialized);
    }
  }
}

function attachSocketToRoom(ws: WebSocket, code: string, slot: PlayerMark): void {
  const meta = clients.get(ws);
  if (!meta) return;

  if (meta.roomCode && meta.roomCode !== code) {
    detachSocketFromRoom(ws, true);
  }

  meta.roomCode = code;
  meta.slot = slot;

  let set = roomSockets.get(code);
  if (!set) {
    set = new Set<WebSocket>();
    roomSockets.set(code, set);
  }
  set.add(ws);
}

function detachSocketFromRoom(ws: WebSocket, permanentLeave: boolean): void {
  const meta = clients.get(ws);
  if (!meta || !meta.roomCode || !meta.slot) return;

  const { roomCode, slot } = meta;
  meta.roomCode = null;
  meta.slot = null;

  const set = roomSockets.get(roomCode);
  if (set) {
    set.delete(ws);
    if (set.size === 0) {
      roomSockets.delete(roomCode);
    }
  }

  if (permanentLeave) {
    const remaining = roomManager.leaveRoom(roomCode, slot);
    if (remaining) {
      broadcastRoomState(roomCode);
    }
  } else {
    const updated = roomManager.setDisconnected(roomCode, slot);
    if (updated) {
      broadcastRoomState(roomCode);
    }
  }
}

wss.on('connection', (ws) => {
  clients.set(ws, { ws, roomCode: null, slot: null });

  ws.on('message', (raw) => {
    let data: ClientMessage;
    try {
      data = JSON.parse(String(raw)) as ClientMessage;
    } catch {
      sendMessage(ws, { type: 'room:error', message: 'Malformed message.' });
      return;
    }

    const meta = clients.get(ws);
    if (!meta) return;

    switch (data.type) {
      case 'room:create': {
        const gameType = data.gameType === 'connect4' ? 'connect4' : 'tictactoe';
        const sessionId = String(data.sessionId || '').slice(0, 64) || `s_${Date.now()}`;
        const { room, slot } = roomManager.createRoom(
          gameType,
          data.name || 'Player 1',
          sessionId,
          data.connect4Grid,
        );
        attachSocketToRoom(ws, room.code, slot);
        sendMessage(ws, {
          type: 'room:joined',
          slot,
          room: roomManager.toPublicPayload(room),
        });
        break;
      }

      case 'room:join': {
        const sessionId = String(data.sessionId || '').slice(0, 64) || `s_${Date.now()}`;
        const res = roomManager.joinRoom(data.code, data.name || 'Player 2', sessionId);
        if (!res.ok) {
          sendMessage(ws, { type: 'room:error', message: res.error });
          return;
        }
        attachSocketToRoom(ws, res.room.code, res.slot);
        sendMessage(ws, {
          type: 'room:joined',
          slot: res.slot,
          room: roomManager.toPublicPayload(res.room),
        });
        broadcastRoomState(res.room.code);
        break;
      }

      case 'room:move': {
        if (!meta.roomCode || !meta.slot) {
          sendMessage(ws, { type: 'room:error', message: 'You are not in an active room.' });
          return;
        }
        const res = roomManager.applyMove(meta.roomCode, meta.slot, {
          row: data.row,
          col: data.col,
        });
        if (!res.ok) {
          sendMessage(ws, { type: 'room:error', message: res.error });
          return;
        }
        broadcastRoomState(meta.roomCode);
        break;
      }

      case 'room:rematch': {
        if (!meta.roomCode || !meta.slot) return;
        const res = roomManager.requestRematch(meta.roomCode, meta.slot);
        if (!res.ok) {
          sendMessage(ws, { type: 'room:error', message: res.error });
          return;
        }
        broadcastRoomState(meta.roomCode);
        break;
      }

      case 'room:switch_game': {
        if (!meta.roomCode || !meta.slot) return;
        const res = roomManager.switchGame(meta.roomCode, data.gameType, data.connect4Grid);
        if (!res.ok) {
          sendMessage(ws, { type: 'room:error', message: res.error });
          return;
        }
        broadcastRoomState(meta.roomCode);
        break;
      }

      case 'room:leave': {
        detachSocketFromRoom(ws, true);
        sendMessage(ws, { type: 'room:left' });
        break;
      }

      default:
        sendMessage(ws, { type: 'room:error', message: 'Unknown event.' });
    }
  });

  ws.on('close', () => {
    detachSocketFromRoom(ws, false);
    clients.delete(ws);
  });
});

// Periodically prune long-abandoned rooms
setInterval(() => {
  roomManager.pruneStaleRooms();
}, 1000 * 60 * 10).unref();

async function startServer(): Promise<void> {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Parlor Duel server listening on http://localhost:${PORT}`);
  });
}

startServer();
