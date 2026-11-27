import { useCallback, useEffect, useRef, useState } from 'react';
import type Peer from 'peerjs';
import type { DataConnection } from 'peerjs';
import { RoomManager } from '../game/roomManager';
import type {
  ClientMessage,
  ConnectFourGridId,
  GameType,
  PlayerMark,
  RoomStatePayload,
  ServerMessage,
} from '../game/types';

const PEER_PREFIX = 'volk-tg-';

function getOrCreateSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem('volk_tg_sid');
    if (existing) return existing;
    const generated = `vt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.sessionStorage.setItem('volk_tg_sid', generated);
    return generated;
  } catch {
    return `vt_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function isStaticHostingEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith('.github.io') ||
    host === 'github.io' ||
    window.location.protocol === 'file:'
  );
}

export interface MultiplayerHook {
  connected: boolean;
  connecting: boolean;
  room: RoomStatePayload | null;
  mySlot: PlayerMark | null;
  error: string | null;
  clearError: () => void;
  createRoom: (gameType: GameType, playerName: string, connect4Grid?: ConnectFourGridId) => void;
  joinRoom: (code: string, playerName: string) => void;
  sendMove: (move: { row?: number; col: number }) => void;
  requestRematch: () => void;
  switchGame: (gameType: GameType, connect4Grid?: ConnectFourGridId) => void;
  leaveRoom: () => void;
}

export function useMultiplayerSocket(): MultiplayerHook {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [room, setRoom] = useState<RoomStatePayload | null>(null);
  const [mySlot, setMySlot] = useState<PlayerMark | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const wsOpenedOnceRef = useRef(false);
  const transportRef = useRef<'ws' | 'p2p'>(isStaticHostingEnvironment() ? 'p2p' : 'ws');

  // PeerJS P2P refs (used on static hosts like GitHub Pages or when /ws is unavailable)
  const peerRef = useRef<Peer | null>(null);
  const p2pRoleRef = useRef<'host' | 'guest' | null>(null);
  const hostManagerRef = useRef<RoomManager | null>(null);
  const guestConnRef = useRef<DataConnection | null>(null);
  const hostConnRef = useRef<DataConnection | null>(null);
  const joinTimeoutRef = useRef<number | null>(null);

  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const pendingQueueRef = useRef<ClientMessage[]>([]);
  const activeRoomCodeRef = useRef<string | null>(null);
  const playerNameRef = useRef<string>('');
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionalCloseRef = useRef(false);

  const cleanupPeer = useCallback(() => {
    if (joinTimeoutRef.current !== null) {
      window.clearTimeout(joinTimeoutRef.current);
      joinTimeoutRef.current = null;
    }
    try {
      guestConnRef.current?.close();
    } catch {
      // ignore
    }
    try {
      hostConnRef.current?.close();
    } catch {
      // ignore
    }
    try {
      peerRef.current?.destroy();
    } catch {
      // ignore
    }
    guestConnRef.current = null;
    hostConnRef.current = null;
    peerRef.current = null;
    hostManagerRef.current = null;
    p2pRoleRef.current = null;
  }, []);

  const applyServerMessage = useCallback((msg: ServerMessage) => {
    if (msg.type === 'room:joined') {
      activeRoomCodeRef.current = msg.room.code;
      setMySlot(msg.slot);
      setRoom(msg.room);
      setError(null);
      setConnected(true);
      setConnecting(false);
    } else if (msg.type === 'room:state') {
      activeRoomCodeRef.current = msg.room.code;
      setRoom(msg.room);
    } else if (msg.type === 'room:error') {
      setError(msg.message);
      setConnecting(false);
    } else if (msg.type === 'room:left') {
      activeRoomCodeRef.current = null;
      setRoom(null);
      setMySlot(null);
      setConnecting(false);
    }
  }, []);

  const broadcastFromHost = useCallback((payload: RoomStatePayload) => {
    setRoom(payload);
    const guest = guestConnRef.current;
    if (guest && guest.open) {
      guest.send({ type: 'room:state', room: payload } satisfies ServerMessage);
    }
  }, []);

  const startP2PHost = useCallback(
    async (gameType: GameType, playerName: string, connect4Grid: ConnectFourGridId) => {
      cleanupPeer();
      transportRef.current = 'p2p';
      p2pRoleRef.current = 'host';
      setConnecting(true);
      setError(null);

      try {
        const { default: PeerCtor } = await import('peerjs');
        const manager = new RoomManager();
        const created = manager.createRoom(
          gameType,
          playerName,
          sessionIdRef.current,
          connect4Grid,
        );
        hostManagerRef.current = manager;
        const roomCode = created.room.code;

        const peer = new PeerCtor(`${PEER_PREFIX}${roomCode}`);
        peerRef.current = peer;

        peer.on('open', () => {
          activeRoomCodeRef.current = roomCode;
          setConnected(true);
          setConnecting(false);
          setMySlot(1);
          setRoom(manager.toPublicPayload(created.room));
          setError(null);
        });

        peer.on('connection', (conn) => {
          guestConnRef.current = conn;

          conn.on('data', (raw) => {
            const msg = raw as ClientMessage;
            if (!msg || typeof msg !== 'object' || !('type' in msg)) return;

            if (msg.type === 'room:join') {
              const res = manager.joinRoom(roomCode, msg.name, msg.sessionId);
              if (!res.ok) {
                conn.send({ type: 'room:error', message: res.error } satisfies ServerMessage);
                return;
              }
              const payload = manager.toPublicPayload(res.room);
              conn.send({
                type: 'room:joined',
                slot: res.slot,
                room: payload,
              } satisfies ServerMessage);
              setRoom(payload);
            } else if (msg.type === 'room:move') {
              const res = manager.applyMove(roomCode, 2, { row: msg.row, col: msg.col });
              if (!res.ok) {
                conn.send({ type: 'room:error', message: res.error } satisfies ServerMessage);
                return;
              }
              broadcastFromHost(manager.toPublicPayload(res.room));
            } else if (msg.type === 'room:rematch') {
              const res = manager.requestRematch(roomCode, 2);
              if (!res.ok) {
                conn.send({ type: 'room:error', message: res.error } satisfies ServerMessage);
                return;
              }
              broadcastFromHost(manager.toPublicPayload(res.room));
            } else if (msg.type === 'room:switch_game') {
              const res = manager.switchGame(roomCode, msg.gameType, msg.connect4Grid);
              if (!res.ok) {
                conn.send({ type: 'room:error', message: res.error } satisfies ServerMessage);
                return;
              }
              broadcastFromHost(manager.toPublicPayload(res.room));
            } else if (msg.type === 'room:leave') {
              const updated = manager.leaveRoom(roomCode, 2);
              conn.send({ type: 'room:left' } satisfies ServerMessage);
              if (updated) {
                setRoom(manager.toPublicPayload(updated));
              }
            }
          });

          conn.on('close', () => {
            if (guestConnRef.current === conn) {
              guestConnRef.current = null;
            }
            const updated = manager.setDisconnected(roomCode, 2);
            if (updated) {
              setRoom(manager.toPublicPayload(updated));
            }
          });
        });

        peer.on('error', (err) => {
          setConnecting(false);
          if (err.type === 'unavailable-id') {
            setError('Room code collided on network. Please tap Create Room again.');
          } else {
            setError('Could not connect to peer network. Check your connection and try again.');
          }
        });
      } catch {
        setConnecting(false);
        setError('Peer-to-peer connection could not initialize in this browser.');
      }
    },
    [broadcastFromHost, cleanupPeer],
  );

  const startP2PGuest = useCallback(
    async (cleanedCode: string, playerName: string) => {
      cleanupPeer();
      transportRef.current = 'p2p';
      p2pRoleRef.current = 'guest';
      setConnecting(true);
      setError(null);

      try {
        const { default: PeerCtor } = await import('peerjs');
        const peer = new PeerCtor();
        peerRef.current = peer;

        joinTimeoutRef.current = window.setTimeout(() => {
          setConnecting(false);
          setError(`Room "${cleanedCode}" could not be reached. Verify your friend has the room open.`);
          cleanupPeer();
        }, 12000);

        peer.on('open', () => {
          const conn = peer.connect(`${PEER_PREFIX}${cleanedCode}`, { reliable: true });
          hostConnRef.current = conn;

          conn.on('open', () => {
            if (joinTimeoutRef.current !== null) {
              window.clearTimeout(joinTimeoutRef.current);
              joinTimeoutRef.current = null;
            }
            conn.send({
              type: 'room:join',
              code: cleanedCode,
              name: playerName,
              sessionId: sessionIdRef.current,
            } satisfies ClientMessage);
          });

          conn.on('data', (raw) => {
            const msg = raw as ServerMessage;
            if (!msg || typeof msg !== 'object' || !('type' in msg)) return;
            applyServerMessage(msg);
          });

          conn.on('close', () => {
            setConnected(false);
            setConnecting(false);
            if (activeRoomCodeRef.current) {
              setError('Host closed the room.');
              activeRoomCodeRef.current = null;
              setRoom(null);
              setMySlot(null);
            }
          });
        });

        peer.on('error', (err) => {
          if (joinTimeoutRef.current !== null) {
            window.clearTimeout(joinTimeoutRef.current);
            joinTimeoutRef.current = null;
          }
          setConnecting(false);
          if (err.type === 'peer-unavailable') {
            setError(`Room "${cleanedCode}" was not found. Make sure your friend has the room open.`);
          } else {
            setError('Could not connect to peer network. Check your connection and try again.');
          }
        });
      } catch {
        setConnecting(false);
        setError('Peer-to-peer connection could not initialize in this browser.');
      }
    },
    [applyServerMessage, cleanupPeer],
  );

  const sendRawWs = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      pendingQueueRef.current.push(msg);
    }
  }, []);

  const ensureSocket = useCallback(() => {
    const existing = wsRef.current;
    if (
      existing &&
      (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    intentionalCloseRef.current = false;
    setConnecting(true);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      wsOpenedOnceRef.current = true;
      setConnected(true);
      setConnecting(false);

      if (activeRoomCodeRef.current && pendingQueueRef.current.length === 0) {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: activeRoomCodeRef.current,
            name: playerNameRef.current || 'Player',
            sessionId: sessionIdRef.current,
          } satisfies ClientMessage),
        );
      }

      while (pendingQueueRef.current.length > 0) {
        const queued = pendingQueueRef.current.shift()!;
        ws.send(JSON.stringify(queued));
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerMessage;
      } catch {
        return;
      }
      applyServerMessage(msg);
    };

    ws.onerror = () => {
      // Handled in onclose so we can cleanly fall back to P2P if /ws is unavailable
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;

      // If /ws never opened (e.g. static hosting without server.ts), fall back to PeerJS P2P!
      if (!intentionalCloseRef.current && !wsOpenedOnceRef.current && pendingQueueRef.current.length > 0) {
        const queued = pendingQueueRef.current.splice(0);
        const first = queued[0];
        if (first?.type === 'room:create') {
          void startP2PHost(first.gameType, first.name, first.connect4Grid ?? '7x6');
          return;
        }
        if (first?.type === 'room:join') {
          void startP2PGuest(first.code, first.name);
          return;
        }
      }

      setConnecting(false);
      if (!intentionalCloseRef.current && activeRoomCodeRef.current && transportRef.current === 'ws') {
        reconnectTimerRef.current = window.setTimeout(() => {
          ensureSocket();
        }, 1200);
      }
    };
  }, [applyServerMessage, startP2PGuest, startP2PHost]);

  useEffect(() => {
    return () => {
      intentionalCloseRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
      cleanupPeer();
    };
  }, [cleanupPeer]);

  const createRoom = useCallback(
    (gameType: GameType, playerName: string, connect4Grid: ConnectFourGridId = '7x6') => {
      setError(null);
      playerNameRef.current = playerName;

      if (transportRef.current === 'p2p') {
        void startP2PHost(gameType, playerName, connect4Grid);
        return;
      }

      ensureSocket();
      sendRawWs({
        type: 'room:create',
        gameType,
        connect4Grid,
        name: playerName,
        sessionId: sessionIdRef.current,
      });
    },
    [ensureSocket, sendRawWs, startP2PHost],
  );

  const joinRoom = useCallback(
    (code: string, playerName: string) => {
      const cleaned = code.trim().toUpperCase();
      if (!cleaned) {
        setError('Enter a 6-character room code to join.');
        return;
      }
      setError(null);
      playerNameRef.current = playerName;

      if (transportRef.current === 'p2p') {
        void startP2PGuest(cleaned, playerName);
        return;
      }

      ensureSocket();
      sendRawWs({
        type: 'room:join',
        code: cleaned,
        name: playerName,
        sessionId: sessionIdRef.current,
      });
    },
    [ensureSocket, sendRawWs, startP2PGuest],
  );

  const sendMove = useCallback(
    (move: { row?: number; col: number }) => {
      if (transportRef.current === 'p2p') {
        if (p2pRoleRef.current === 'host' && hostManagerRef.current && activeRoomCodeRef.current) {
          const res = hostManagerRef.current.applyMove(activeRoomCodeRef.current, 1, move);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          broadcastFromHost(hostManagerRef.current.toPublicPayload(res.room));
        } else if (p2pRoleRef.current === 'guest' && hostConnRef.current?.open) {
          hostConnRef.current.send({
            type: 'room:move',
            row: move.row,
            col: move.col,
          } satisfies ClientMessage);
        }
        return;
      }
      sendRawWs({ type: 'room:move', row: move.row, col: move.col });
    },
    [broadcastFromHost, sendRawWs],
  );

  const requestRematch = useCallback(() => {
    if (transportRef.current === 'p2p') {
      if (p2pRoleRef.current === 'host' && hostManagerRef.current && activeRoomCodeRef.current) {
        const res = hostManagerRef.current.requestRematch(activeRoomCodeRef.current, 1);
        if (res.ok) {
          broadcastFromHost(hostManagerRef.current.toPublicPayload(res.room));
        }
      } else if (p2pRoleRef.current === 'guest' && hostConnRef.current?.open) {
        hostConnRef.current.send({ type: 'room:rematch' } satisfies ClientMessage);
      }
      return;
    }
    sendRawWs({ type: 'room:rematch' });
  }, [broadcastFromHost, sendRawWs]);

  const switchGame = useCallback(
    (gameType: GameType, connect4Grid?: ConnectFourGridId) => {
      if (transportRef.current === 'p2p') {
        if (p2pRoleRef.current === 'host' && hostManagerRef.current && activeRoomCodeRef.current) {
          const res = hostManagerRef.current.switchGame(
            activeRoomCodeRef.current,
            gameType,
            connect4Grid,
          );
          if (res.ok) {
            broadcastFromHost(hostManagerRef.current.toPublicPayload(res.room));
          }
        } else if (p2pRoleRef.current === 'guest' && hostConnRef.current?.open) {
          hostConnRef.current.send({
            type: 'room:switch_game',
            gameType,
            connect4Grid,
          } satisfies ClientMessage);
        }
        return;
      }
      sendRawWs({ type: 'room:switch_game', gameType, connect4Grid });
    },
    [broadcastFromHost, sendRawWs],
  );

  const leaveRoom = useCallback(() => {
    activeRoomCodeRef.current = null;
    if (transportRef.current === 'p2p') {
      if (p2pRoleRef.current === 'host' && guestConnRef.current?.open) {
        guestConnRef.current.send({ type: 'room:left' } satisfies ServerMessage);
      } else if (p2pRoleRef.current === 'guest' && hostConnRef.current?.open) {
        hostConnRef.current.send({ type: 'room:leave' } satisfies ClientMessage);
      }
      cleanupPeer();
    } else if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:leave' } satisfies ClientMessage));
    }
    setConnected(false);
    setConnecting(false);
    setRoom(null);
    setMySlot(null);
    setError(null);
  }, [cleanupPeer]);

  const clearError = useCallback(() => setError(null), []);

  return {
    connected,
    connecting,
    room,
    mySlot,
    error,
    clearError,
    createRoom,
    joinRoom,
    sendMove,
    requestRematch,
    switchGame,
    leaveRoom,
  };
}
