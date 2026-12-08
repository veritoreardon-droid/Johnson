import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  AdminStats,
  CharacterId,
  DistractionType,
  LeaderboardEntry,
  Player,
  PowerUpType,
  RoomSettings,
  RoomState,
} from './src/types/game';

const PORT = 3000;
const DATA_FILE = path.resolve(process.cwd(), '.ohoh-data.json');
const serverStartedAt = Date.now();

interface PersistedData {
  leaderboard: LeaderboardEntry[];
  totalMatchesPlayed: number;
  totalRoundsCompleted: number;
  recentMatches: AdminStats['recentMatches'];
}

function loadPersistedData(): PersistedData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      return {
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
        totalMatchesPlayed: typeof parsed.totalMatchesPlayed === 'number' ? parsed.totalMatchesPlayed : 0,
        totalRoundsCompleted: typeof parsed.totalRoundsCompleted === 'number' ? parsed.totalRoundsCompleted : 0,
        recentMatches: Array.isArray(parsed.recentMatches) ? parsed.recentMatches : [],
      };
    }
  } catch {
    // Ignore corrupt snapshot and start fresh
  }
  return {
    leaderboard: [],
    totalMatchesPlayed: 0,
    totalRoundsCompleted: 0,
    recentMatches: [],
  };
}

let persistedData = loadPersistedData();

function savePersistedData(): void {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(persistedData, null, 2), 'utf-8');
  } catch {
    // Non-fatal if disk is read-only
  }
}

interface InternalRoom extends RoomState {
  timers: NodeJS.Timeout[];
}

const rooms = new Map<string, InternalRoom>();
const clientMap = new Map<WebSocket, { playerId: string; roomCode: string | null }>();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `R${Math.floor(100 + Math.random() * 899)}`;
}

function generateId(prefix = 'p'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function clearRoomTimers(room: InternalRoom): void {
  for (const t of room.timers) {
    clearTimeout(t);
    clearInterval(t);
  }
  room.timers = [];
}

function toPublicRoom(room: InternalRoom): RoomState {
  const { timers: _timers, ...rest } = room;
  return rest;
}

function broadcastRoom(room: InternalRoom): void {
  const payload = JSON.stringify({
    type: 'room:state',
    room: toPublicRoom(room),
  });
  for (const [ws, meta] of clientMap.entries()) {
    if (meta.roomCode === room.code && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function sendToastToRoom(
  room: InternalRoom,
  text: string,
  tone: 'info' | 'success' | 'warning' | 'danger' = 'info',
  excludePlayerId?: string
): void {
  const payload = JSON.stringify({ type: 'toast', text, tone });
  for (const [ws, meta] of clientMap.entries()) {
    if (
      meta.roomCode === room.code &&
      meta.playerId !== excludePlayerId &&
      ws.readyState === WebSocket.OPEN
    ) {
      ws.send(payload);
    }
  }
}

function sendToastToPlayer(
  playerId: string,
  text: string,
  tone: 'info' | 'success' | 'warning' | 'danger' = 'info'
): void {
  const payload = JSON.stringify({ type: 'toast', text, tone });
  for (const [ws, meta] of clientMap.entries()) {
    if (meta.playerId === playerId && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

const BOT_NAMES: Array<{ name: string; avatarId: CharacterId }> = [
  { name: 'Cluck Norris', avatarId: 'clucky' },
  { name: 'Sir Bananas', avatarId: 'nanners' },
  { name: 'Beep-3000', avatarId: 'beepboop' },
  { name: 'Disco Frog', avatarId: 'ribbit' },
  { name: 'Chomper Rex', avatarId: 'chomper' },
];

const DISTRACTIONS: Array<{ type: DistractionType; prompts: string[] }> = [
  {
    type: 'chicken_dance',
    prompts: ['Look at that chicken go...', 'Hold your nerve!', 'Not yet... wait for it!'],
  },
  {
    type: 'flying_banana',
    prompts: ['Watch out for flying fruit!', 'Hands steady...', 'Stay sharp!'],
  },
  {
    type: 'silly_robot',
    prompts: ['Beep boop... false alarm!', 'Almost there...', 'Eyes on the ring!'],
  },
  {
    type: 'decoy_prompt',
    prompts: ['WAIT FOR IT...', 'DON\'T BLINK...', 'SOON... MAYBE!'],
  },
];

function upsertLeaderboard(player: Player, didWin: boolean): void {
  if (player.isBot) return;
  const key = `${player.name.toLowerCase()}::${player.avatarId}`;
  const existing = persistedData.leaderboard.find(
    (entry) => `${entry.name.toLowerCase()}::${entry.avatarId}` === key
  );

  if (existing) {
    existing.gamesPlayed += 1;
    if (didWin) {
      existing.wins += 1;
      existing.streak += 1;
    } else {
      existing.streak = 0;
    }
    existing.totalScore += player.score;
    const matchBest = player.bestMatchReactionMs ?? player.roundTimeMs;
    if (
      matchBest !== null &&
      (existing.bestReactionMs === null || matchBest < existing.bestReactionMs)
    ) {
      existing.bestReactionMs = matchBest;
    }
    existing.updatedAt = Date.now();
  } else {
    persistedData.leaderboard.push({
      id: generateId('lb'),
      name: player.name,
      avatarId: player.avatarId,
      wins: didWin ? 1 : 0,
      gamesPlayed: 1,
      bestReactionMs: player.bestMatchReactionMs ?? player.roundTimeMs,
      totalScore: player.score,
      streak: didWin ? 1 : 0,
      updatedAt: Date.now(),
    });
  }

  persistedData.leaderboard.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.totalScore - a.totalScore;
  });
  persistedData.leaderboard = persistedData.leaderboard.slice(0, 50);
  savePersistedData();
}

function finalizeRound(room: InternalRoom): void {
  if (room.phase !== 'SHOUT' && room.phase !== 'COUNTDOWN') return;
  clearRoomTimers(room);

  const validReactors = room.players
    .filter((p) => !p.falseStart && p.roundTimeMs !== null)
    .sort((a, b) => (a.roundTimeMs ?? 9999) - (b.roundTimeMs ?? 9999));

  const nonReactors = room.players.filter((p) => !p.falseStart && p.roundTimeMs === null);
  const falseStarters = room.players.filter((p) => p.falseStart);

  let winner: Player | null = validReactors[0] ?? null;
  let loser: Player | null = null;

  if (falseStarters.length > 0) {
    loser = falseStarters[0];
  } else if (nonReactors.length > 0) {
    loser = nonReactors[0];
  } else if (validReactors.length > 1) {
    loser = validReactors[validReactors.length - 1];
  }

  if (winner) {
    const speedBonus = Math.max(10, Math.round((1200 - Math.min(1150, winner.roundTimeMs ?? 600)) / 10));
    const basePoints = 100 + speedBonus;
    const awarded = winner.doubleActive ? basePoints * 2 : basePoints;
    winner.score += awarded;

    // Second place gets runner-up points
    if (validReactors[1]) {
      const p2 = validReactors[1];
      p2.score += p2.doubleActive ? 90 : 45;
    }

    room.lastCommentary = `${winner.name} shouted in ${winner.roundTimeMs}ms (+${awarded} pts)!`;
  } else if (falseStarters.length === room.players.length) {
    room.lastCommentary = 'Everyone jumped the gun! Nobody scores this round.';
  } else {
    room.lastCommentary = 'Time expired! Everyone froze at the mic.';
  }

  for (const p of room.players) {
    p.doubleActive = false;
  }

  room.roundWinnerId = winner?.id ?? null;
  room.roundLoserId = loser?.id ?? null;
  persistedData.totalRoundsCompleted += 1;

  if (room.round >= room.maxRounds) {
    room.phase = 'MATCH_OVER';
    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const matchWinner = sorted[0];
    persistedData.totalMatchesPlayed += 1;
    if (matchWinner) {
      persistedData.recentMatches.unshift({
        code: room.code,
        winnerName: matchWinner.name,
        winnerAvatar: matchWinner.avatarId,
        topScore: matchWinner.score,
        rounds: room.maxRounds,
        finishedAt: Date.now(),
      });
      persistedData.recentMatches = persistedData.recentMatches.slice(0, 12);
    }
    for (const p of room.players) {
      upsertLeaderboard(p, matchWinner ? p.id === matchWinner.id : false);
    }
    savePersistedData();
  } else {
    room.phase = 'ROUND_RESULT';
    savePersistedData();
  }

  broadcastRoom(room);
}

function startRound(room: InternalRoom): void {
  clearRoomTimers(room);

  for (const p of room.players) {
    p.roundTimeMs = null;
    p.falseStart = false;
    p.doubleActive = false;
    p.frozenUntil = 0;
  }

  const minMs =
    room.settings.chaosLevel === 'chill'
      ? 2600
      : room.settings.chaosLevel === 'spicy'
        ? 2400
        : 2200;
  const maxMs =
    room.settings.chaosLevel === 'chill'
      ? 4500
      : room.settings.chaosLevel === 'spicy'
        ? 5500
        : 6500;

  const countdownDurationMs = Math.floor(minMs + Math.random() * (maxMs - minMs));
  const initialDistraction = DISTRACTIONS[Math.floor(Math.random() * DISTRACTIONS.length)];

  room.phase = 'COUNTDOWN';
  room.countdownDurationMs = countdownDurationMs;
  room.countdownStartedAt = Date.now();
  room.shoutStartedAt = null;
  room.distraction = initialDistraction.type;
  room.distractionPrompt =
    initialDistraction.prompts[Math.floor(Math.random() * initialDistraction.prompts.length)];
  room.decoyFlashForId = null;
  room.decoyFlashAt = null;
  room.roundWinnerId = null;
  room.roundLoserId = null;
  room.lastCommentary = 'Wait for the squawk! Do not shout early!';
  broadcastRoom(room);

  // Rotate distractions mid-countdown in spicy/chaotic mode
  if (room.settings.chaosLevel !== 'chill') {
    const swapTimer = setTimeout(() => {
      if (room.phase !== 'COUNTDOWN') return;
      const next = DISTRACTIONS[Math.floor(Math.random() * DISTRACTIONS.length)];
      room.distraction = next.type;
      room.distractionPrompt = next.prompts[Math.floor(Math.random() * next.prompts.length)];
      broadcastRoom(room);
    }, Math.floor(countdownDurationMs * 0.5));
    room.timers.push(swapTimer);
  }

  // Transition to SHOUT phase
  const shoutTimer = setTimeout(() => {
    if (room.phase !== 'COUNTDOWN') return;
    room.phase = 'SHOUT';
    room.shoutStartedAt = Date.now();
    room.distraction = null;
    room.distractionPrompt = 'OH OH! SHOUT OR TAP NOW!';
    broadcastRoom(room);

    // Schedule bot reactions
    const now = Date.now();
    for (const player of room.players) {
      if (!player.isBot || player.falseStart) continue;
      // Small chance of bot false start in chaotic mode (already passed countdown, so normal reaction)
      const baseDelay =
        room.settings.chaosLevel === 'chill'
          ? 420 + Math.random() * 480
          : room.settings.chaosLevel === 'spicy'
            ? 300 + Math.random() * 400
            : 230 + Math.random() * 340;
      const freezeExtra = player.frozenUntil > now ? 300 : 0;
      const reactionDelay = Math.round(baseDelay + freezeExtra);

      const botTimer = setTimeout(() => {
        if (room.phase !== 'SHOUT') return;
        if (player.roundTimeMs !== null || player.falseStart) return;
        player.roundTimeMs = reactionDelay;
        if (
          player.bestMatchReactionMs === null ||
          reactionDelay < player.bestMatchReactionMs
        ) {
          player.bestMatchReactionMs = reactionDelay;
        }
        broadcastRoom(room);

        const allDone = room.players.every((p) => p.falseStart || p.roundTimeMs !== null);
        if (allDone) {
          finalizeRound(room);
        }
      }, reactionDelay);
      room.timers.push(botTimer);
    }

    // Hard timeout for round end (4s after SHOUT starts)
    const endTimer = setTimeout(() => {
      finalizeRound(room);
    }, 4000);
    room.timers.push(endTimer);
  }, countdownDurationMs);

  room.timers.push(shoutTimer);
}

function addBotToRoom(room: InternalRoom): boolean {
  if (room.players.length >= 4) return false;
  const usedNames = new Set(room.players.map((p) => p.name));
  const candidate =
    BOT_NAMES.find((b) => !usedNames.has(b.name)) ??
    BOT_NAMES[room.players.length % BOT_NAMES.length];

  room.players.push({
    id: generateId('bot'),
    name: candidate.name,
    avatarId: candidate.avatarId,
    isBot: true,
    isHost: false,
    ready: true,
    score: 0,
    roundTimeMs: null,
    bestMatchReactionMs: null,
    hadAnyFalseStart: false,
    falseStart: false,
    shieldActive: false,
    doubleActive: false,
    frozenUntil: 0,
    usedPowerUps: [],
    connected: true,
  });
  return true;
}

function handlePlayerLeave(ws: WebSocket): void {
  const meta = clientMap.get(ws);
  if (!meta || !meta.roomCode) return;
  const room = rooms.get(meta.roomCode);
  meta.roomCode = null;
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== meta.playerId);
  const humanPlayers = room.players.filter((p) => !p.isBot);
  if (humanPlayers.length === 0) {
    clearRoomTimers(room);
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === meta.playerId) {
    humanPlayers[0].isHost = true;
    humanPlayers[0].ready = true;
    room.hostId = humanPlayers[0].id;
  }

  broadcastRoom(room);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/leaderboard', (_req, res) => {
    res.json({ entries: persistedData.leaderboard });
  });

  app.post('/api/leaderboard/submit', (req, res) => {
    const body = req.body as {
      name?: string;
      avatarId?: CharacterId;
      score?: number;
      reactionMs?: number | null;
      didWin?: boolean;
    };
    if (!body?.name || typeof body.name !== 'string') {
      res.status(400).json({ error: 'Name is required' });
      return;
    }
    const cleanName = body.name.trim().slice(0, 18);
    if (!cleanName) {
      res.status(400).json({ error: 'Name is required' });
      return;
    }
    upsertLeaderboard(
      {
        id: 'local',
        name: cleanName,
        avatarId: body.avatarId ?? 'clucky',
        isBot: false,
        isHost: false,
        ready: true,
        score: typeof body.score === 'number' ? body.score : 0,
        roundTimeMs: typeof body.reactionMs === 'number' ? body.reactionMs : null,
        bestMatchReactionMs: typeof body.reactionMs === 'number' ? body.reactionMs : null,
        hadAnyFalseStart: false,
        falseStart: false,
        shieldActive: false,
        doubleActive: false,
        frozenUntil: 0,
        usedPowerUps: [],
        connected: true,
      },
      Boolean(body.didWin)
    );
    res.json({ entries: persistedData.leaderboard });
  });

  app.get('/api/admin/stats', (_req, res) => {
    const stats: AdminStats = {
      activeRooms: rooms.size,
      connectedClients: clientMap.size,
      totalMatchesPlayed: persistedData.totalMatchesPlayed,
      totalRoundsCompleted: persistedData.totalRoundsCompleted,
      uptimeSeconds: Math.floor((Date.now() - serverStartedAt) / 1000),
      rooms: Array.from(rooms.values()).map((r) => ({
        code: r.code,
        phase: r.phase,
        round: r.round,
        maxRounds: r.maxRounds,
        playerCount: r.players.length,
        humanCount: r.players.filter((p) => !p.isBot).length,
      })),
      recentMatches: persistedData.recentMatches,
    };
    res.json(stats);
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerId = generateId('p');
    clientMap.set(ws, { playerId, roomCode: null });
    ws.send(JSON.stringify({ type: 'session:init', playerId }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type: string;
          name?: string;
          avatarId?: CharacterId;
          code?: string;
          settings?: Partial<RoomSettings>;
          targetPlayerId?: string;
          powerUp?: PowerUpType;
        };

        const meta = clientMap.get(ws);
        if (!meta) return;

        if (msg.type === 'room:create' || msg.type === 'room:quickplay') {
          handlePlayerLeave(ws);
          const code = generateRoomCode();
          const settings: RoomSettings = {
            rounds: msg.settings?.rounds ?? 5,
            mode: msg.settings?.mode ?? 'voice_or_tap',
            chaosLevel: msg.settings?.chaosLevel ?? 'spicy',
          };
          const hostPlayer: Player = {
            id: meta.playerId,
            name: (msg.name || 'Player').trim().slice(0, 18) || 'Player',
            avatarId: msg.avatarId ?? 'clucky',
            isBot: false,
            isHost: true,
            ready: true,
            score: 0,
            roundTimeMs: null,
            bestMatchReactionMs: null,
            hadAnyFalseStart: false,
            falseStart: false,
            shieldActive: false,
            doubleActive: false,
            frozenUntil: 0,
            usedPowerUps: [],
            connected: true,
          };

          const room: InternalRoom = {
            code,
            hostId: meta.playerId,
            phase: 'WAITING',
            round: 1,
            maxRounds: settings.rounds,
            settings,
            players: [hostPlayer],
            countdownDurationMs: 3000,
            countdownStartedAt: null,
            shoutStartedAt: null,
            distraction: null,
            distractionPrompt: null,
            decoyFlashForId: null,
            decoyFlashAt: null,
            roundWinnerId: null,
            roundLoserId: null,
            lastCommentary: 'Waiting for players to ready up!',
            timers: [],
          };

          if (msg.type === 'room:quickplay') {
            addBotToRoom(room);
            addBotToRoom(room);
            addBotToRoom(room);
          }

          rooms.set(code, room);
          meta.roomCode = code;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'room:join') {
          const code = (msg.code || '').trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: `Room "${code}" not found.` }));
            return;
          }
          if (room.players.length >= 4) {
            ws.send(JSON.stringify({ type: 'error', message: 'Room is already full (4/4 players).' }));
            return;
          }
          if (room.phase !== 'WAITING') {
            ws.send(JSON.stringify({ type: 'error', message: 'Match already in progress.' }));
            return;
          }

          handlePlayerLeave(ws);
          meta.roomCode = code;
          room.players.push({
            id: meta.playerId,
            name: (msg.name || 'Player').trim().slice(0, 18) || 'Player',
            avatarId: msg.avatarId ?? 'foxy',
            isBot: false,
            isHost: false,
            ready: true,
            score: 0,
            roundTimeMs: null,
            bestMatchReactionMs: null,
            hadAnyFalseStart: false,
            falseStart: false,
            shieldActive: false,
            doubleActive: false,
            frozenUntil: 0,
            usedPowerUps: [],
            connected: true,
          });
          broadcastRoom(room);
          sendToastToRoom(room, `${(msg.name || 'Player').trim()} joined the room!`, 'success', meta.playerId);
          return;
        }

        if (msg.type === 'room:leave') {
          handlePlayerLeave(ws);
          return;
        }

        const room = meta.roomCode ? rooms.get(meta.roomCode) : undefined;
        if (!room) return;

        if (msg.type === 'room:add_bot') {
          if (room.hostId !== meta.playerId || room.phase !== 'WAITING') return;
          if (addBotToRoom(room)) {
            broadcastRoom(room);
          }
          return;
        }

        if (msg.type === 'room:remove_player') {
          if (room.hostId !== meta.playerId || room.phase !== 'WAITING') return;
          if (!msg.targetPlayerId || msg.targetPlayerId === meta.playerId) return;
          room.players = room.players.filter((p) => p.id !== msg.targetPlayerId);
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'room:toggle_ready') {
          if (room.phase !== 'WAITING') return;
          const player = room.players.find((p) => p.id === meta.playerId);
          if (player) {
            player.ready = !player.ready;
            broadcastRoom(room);
          }
          return;
        }

        if (msg.type === 'room:update_settings') {
          if (room.hostId !== meta.playerId || room.phase !== 'WAITING') return;
          if (msg.settings?.rounds) {
            room.settings.rounds = Math.min(9, Math.max(3, msg.settings.rounds));
            room.maxRounds = room.settings.rounds;
          }
          if (msg.settings?.mode) {
            room.settings.mode = msg.settings.mode;
          }
          if (msg.settings?.chaosLevel) {
            room.settings.chaosLevel = msg.settings.chaosLevel;
          }
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'game:start') {
          if (room.hostId !== meta.playerId) return;
          if (room.players.length < 2) {
            addBotToRoom(room);
          }
          room.round = 1;
          room.maxRounds = room.settings.rounds;
          for (const p of room.players) {
            p.score = 0;
            p.bestMatchReactionMs = null;
            p.hadAnyFalseStart = false;
            p.usedPowerUps = [];
            p.shieldActive = false;
            p.doubleActive = false;
          }
          startRound(room);
          return;
        }

        if (msg.type === 'game:next_round') {
          if (room.hostId !== meta.playerId || room.phase !== 'ROUND_RESULT') return;
          room.round += 1;
          startRound(room);
          return;
        }

        if (msg.type === 'game:play_again') {
          if (room.hostId !== meta.playerId) return;
          clearRoomTimers(room);
          room.phase = 'WAITING';
          room.round = 1;
          for (const p of room.players) {
            p.score = 0;
            p.roundTimeMs = null;
            p.bestMatchReactionMs = null;
            p.hadAnyFalseStart = false;
            p.falseStart = false;
            p.shieldActive = false;
            p.doubleActive = false;
            p.usedPowerUps = [];
          }
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'game:react') {
          const player = room.players.find((p) => p.id === meta.playerId);
          if (!player) return;

          if (room.phase === 'COUNTDOWN') {
            if (player.falseStart) return;
            if (player.shieldActive) {
              player.shieldActive = false;
              sendToastToPlayer(player.id, 'Shield absorbed your false start!', 'warning');
              broadcastRoom(room);
              return;
            }
            player.falseStart = true;
            player.hadAnyFalseStart = true;
            sendToastToPlayer(player.id, 'False start! Too early!', 'danger');
            broadcastRoom(room);

            const allEliminated = room.players.every((p) => p.falseStart);
            if (allEliminated) {
              finalizeRound(room);
            }
            return;
          }

          if (room.phase === 'SHOUT' && room.shoutStartedAt) {
            if (player.falseStart || player.roundTimeMs !== null) return;
            const now = Date.now();
            const frozenPenalty = player.frozenUntil > now ? 280 : 0;
            const reaction = Math.max(45, now - room.shoutStartedAt + frozenPenalty);
            player.roundTimeMs = reaction;
            if (
              player.bestMatchReactionMs === null ||
              reaction < player.bestMatchReactionMs
            ) {
              player.bestMatchReactionMs = reaction;
            }
            broadcastRoom(room);

            const allDone = room.players.every((p) => p.falseStart || p.roundTimeMs !== null);
            if (allDone) {
              finalizeRound(room);
            }
          }
          return;
        }

        if (msg.type === 'game:powerup' && msg.powerUp) {
          const player = room.players.find((p) => p.id === meta.playerId);
          if (!player || player.usedPowerUps.includes(msg.powerUp)) return;
          if (room.phase !== 'COUNTDOWN' && room.phase !== 'SHOUT') return;

          player.usedPowerUps.push(msg.powerUp);

          if (msg.powerUp === 'shield') {
            player.shieldActive = true;
            sendToastToPlayer(player.id, 'Shield armed for this round!', 'success');
          } else if (msg.powerUp === 'double') {
            player.doubleActive = true;
            sendToastToPlayer(player.id, '2x Points active for this round!', 'success');
          } else if (msg.powerUp === 'freeze') {
            const until = Date.now() + 5000;
            for (const other of room.players) {
              if (other.id !== player.id) {
                other.frozenUntil = until;
              }
            }
            sendToastToRoom(room, `${player.name} froze everyone (+280ms)!`, 'info', player.id);
          } else if (msg.powerUp === 'decoy') {
            room.decoyFlashForId = player.id;
            room.decoyFlashAt = Date.now();
            sendToastToRoom(room, `${player.name} launched a Fake-Out!`, 'warning', player.id);
          }

          broadcastRoom(room);
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      handlePlayerLeave(ws);
      clientMap.delete(ws);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Oh Oh! Game server listening on http://localhost:${PORT}`);
  });
}

startServer();
