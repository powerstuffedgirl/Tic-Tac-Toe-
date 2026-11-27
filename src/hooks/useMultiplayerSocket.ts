import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  ConnectFourGridId,
  GameType,
  PlayerMark,
  RoomStatePayload,
  ServerMessage,
} from '../game/types';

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
  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const pendingQueueRef = useRef<ClientMessage[]>([]);
  const activeRoomCodeRef = useRef<string | null>(null);
  const playerNameRef = useRef<string>('');
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionalCloseRef = useRef(false);

  const sendRaw = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      pendingQueueRef.current.push(msg);
    }
  }, []);

  const ensureSocket = useCallback(() => {
    const existing = wsRef.current;
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      return;
    }

    intentionalCloseRef.current = false;
    setConnecting(true);

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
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

      if (msg.type === 'room:joined') {
        activeRoomCodeRef.current = msg.room.code;
        setMySlot(msg.slot);
        setRoom(msg.room);
        setError(null);
      } else if (msg.type === 'room:state') {
        activeRoomCodeRef.current = msg.room.code;
        setRoom(msg.room);
      } else if (msg.type === 'room:error') {
        setError(msg.message);
      } else if (msg.type === 'room:left') {
        activeRoomCodeRef.current = null;
        setRoom(null);
        setMySlot(null);
      }
    };

    ws.onerror = () => {
      setConnecting(false);
    };

    ws.onclose = () => {
      setConnected(false);
      setConnecting(false);
      wsRef.current = null;

      if (!intentionalCloseRef.current && activeRoomCodeRef.current) {
        reconnectTimerRef.current = window.setTimeout(() => {
          ensureSocket();
        }, 1200);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      intentionalCloseRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, []);

  const createRoom = useCallback(
    (gameType: GameType, playerName: string, connect4Grid: ConnectFourGridId = '7x6') => {
      setError(null);
      playerNameRef.current = playerName;
      ensureSocket();
      sendRaw({
        type: 'room:create',
        gameType,
        connect4Grid,
        name: playerName,
        sessionId: sessionIdRef.current,
      });
    },
    [ensureSocket, sendRaw],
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
      ensureSocket();
      sendRaw({
        type: 'room:join',
        code: cleaned,
        name: playerName,
        sessionId: sessionIdRef.current,
      });
    },
    [ensureSocket, sendRaw],
  );

  const sendMove = useCallback(
    (move: { row?: number; col: number }) => {
      sendRaw({ type: 'room:move', row: move.row, col: move.col });
    },
    [sendRaw],
  );

  const requestRematch = useCallback(() => {
    sendRaw({ type: 'room:rematch' });
  }, [sendRaw]);

  const switchGame = useCallback(
    (gameType: GameType, connect4Grid?: ConnectFourGridId) => {
      sendRaw({ type: 'room:switch_game', gameType, connect4Grid });
    },
    [sendRaw],
  );

  const leaveRoom = useCallback(() => {
    activeRoomCodeRef.current = null;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:leave' } satisfies ClientMessage));
    }
    setRoom(null);
    setMySlot(null);
    setError(null);
  }, []);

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
