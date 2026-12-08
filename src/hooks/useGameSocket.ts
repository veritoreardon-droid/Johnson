import { useCallback, useEffect, useRef, useState } from 'react';
import type { CharacterId, PowerUpType, RoomSettings, RoomState } from '../types/game';

interface SocketToast {
  text: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export function useGameSocket(onToast: (t: SocketToast) => void) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const onToastRef = useRef(onToast);
  onToastRef.current = onToast;

  useEffect(() => {
    let closedByUser = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setLastError(null);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as {
            type: string;
            playerId?: string;
            room?: RoomState;
            message?: string;
            text?: string;
            tone?: 'info' | 'success' | 'warning' | 'danger';
          };

          if (data.type === 'session:init' && data.playerId) {
            setPlayerId(data.playerId);
          } else if (data.type === 'room:state' && data.room) {
            setRoom(data.room);
            setLastError(null);
          } else if (data.type === 'error' && data.message) {
            setLastError(data.message);
            onToastRef.current({ text: data.message, tone: 'danger' });
          } else if (data.type === 'toast' && data.text) {
            onToastRef.current({ text: data.text, tone: data.tone ?? 'info' });
          }
        } catch {
          // Ignore malformed packet
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closedByUser) {
          reconnectTimer = window.setTimeout(connect, 1500);
        }
      };
    };

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
      }
      wsRef.current?.close();
    };
  }, []);

  const send = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    onToastRef.current({ text: 'Reconnecting to game server...', tone: 'warning' });
    return false;
  }, []);

  const createRoom = useCallback(
    (name: string, avatarId: CharacterId, settings?: Partial<RoomSettings>) => {
      return send({ type: 'room:create', name, avatarId, settings });
    },
    [send]
  );

  const quickPlay = useCallback(
    (name: string, avatarId: CharacterId, settings?: Partial<RoomSettings>) => {
      return send({ type: 'room:quickplay', name, avatarId, settings });
    },
    [send]
  );

  const joinRoom = useCallback(
    (code: string, name: string, avatarId: CharacterId) => {
      return send({ type: 'room:join', code, name, avatarId });
    },
    [send]
  );

  const leaveRoom = useCallback(() => {
    setRoom(null);
    return send({ type: 'room:leave' });
  }, [send]);

  const addBot = useCallback(() => send({ type: 'room:add_bot' }), [send]);

  const removePlayer = useCallback(
    (targetPlayerId: string) => send({ type: 'room:remove_player', targetPlayerId }),
    [send]
  );

  const toggleReady = useCallback(() => send({ type: 'room:toggle_ready' }), [send]);

  const updateSettings = useCallback(
    (settings: Partial<RoomSettings>) => send({ type: 'room:update_settings', settings }),
    [send]
  );

  const startGame = useCallback(() => send({ type: 'game:start' }), [send]);
  const nextRound = useCallback(() => send({ type: 'game:next_round' }), [send]);
  const playAgain = useCallback(() => send({ type: 'game:play_again' }), [send]);
  const reactNow = useCallback(() => send({ type: 'game:react' }), [send]);
  const triggerPowerUp = useCallback(
    (powerUp: PowerUpType) => send({ type: 'game:powerup', powerUp }),
    [send]
  );

  return {
    connected,
    playerId,
    room,
    lastError,
    createRoom,
    quickPlay,
    joinRoom,
    leaveRoom,
    addBot,
    removePlayer,
    toggleReady,
    updateSettings,
    startGame,
    nextRound,
    playAgain,
    reactNow,
    triggerPowerUp,
  };
}
