export type Screen =
  | 'home'
  | 'lobby'
  | 'game'
  | 'leaderboard'
  | 'profile'
  | 'settings'
  | 'admin';

export type CharacterId =
  | 'clucky'
  | 'foxy'
  | 'ribbit'
  | 'beepboop'
  | 'nanners'
  | 'sparkle'
  | 'inky'
  | 'chomper';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  emoji: string;
  tagline: string;
  unlockLevel: number;
  accentBg: string;
  accentText: string;
}

export type PowerUpType = 'shield' | 'freeze' | 'decoy' | 'double';

export type GamePhase =
  | 'WAITING'
  | 'COUNTDOWN'
  | 'SHOUT'
  | 'ROUND_RESULT'
  | 'MATCH_OVER';

export type DistractionType =
  | 'chicken_dance'
  | 'flying_banana'
  | 'silly_robot'
  | 'decoy_prompt';

export type ChaosLevel = 'chill' | 'spicy' | 'chaotic';

export type InputMode = 'voice_or_tap' | 'tap_only';

export interface RoomSettings {
  rounds: number;
  mode: InputMode;
  chaosLevel: ChaosLevel;
}

export interface Player {
  id: string;
  name: string;
  avatarId: CharacterId;
  isBot: boolean;
  isHost: boolean;
  ready: boolean;
  score: number;
  roundTimeMs: number | null;
  bestMatchReactionMs: number | null;
  hadAnyFalseStart: boolean;
  falseStart: boolean;
  shieldActive: boolean;
  doubleActive: boolean;
  frozenUntil: number;
  usedPowerUps: PowerUpType[];
  connected: boolean;
}

export interface RoomState {
  code: string;
  hostId: string;
  phase: GamePhase;
  round: number;
  maxRounds: number;
  settings: RoomSettings;
  players: Player[];
  countdownDurationMs: number;
  countdownStartedAt: number | null;
  shoutStartedAt: number | null;
  distraction: DistractionType | null;
  distractionPrompt: string | null;
  decoyFlashForId: string | null;
  decoyFlashAt: number | null;
  roundWinnerId: string | null;
  roundLoserId: string | null;
  lastCommentary: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatarId: CharacterId;
  wins: number;
  gamesPlayed: number;
  bestReactionMs: number | null;
  totalScore: number;
  streak: number;
  updatedAt: number;
}

export interface DailyChallenge {
  id: string;
  dateKey: string;
  title: string;
  description: string;
  type: 'fast_reaction' | 'win_matches' | 'clean_round' | 'play_matches';
  target: number;
  progress: number;
  rewardXp: number;
  completed: boolean;
}

export interface PlayerProfile {
  id: string;
  name: string;
  avatarId: CharacterId;
  xp: number;
  level: number;
  gamesPlayed: number;
  wins: number;
  bestReactionMs: number | null;
  currentStreak: number;
  bestStreak: number;
  unlockedCharacters: CharacterId[];
  personalBests: Array<{
    id: string;
    reactionMs: number;
    score: number;
    rounds: number;
    playedAt: number;
  }>;
  dailyChallenge: DailyChallenge;
}

export interface AppSettings {
  darkMode: boolean;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  micSensitivity: number;
  reducedMotion: boolean;
}

export interface AdminStats {
  activeRooms: number;
  connectedClients: number;
  totalMatchesPlayed: number;
  totalRoundsCompleted: number;
  uptimeSeconds: number;
  rooms: Array<{
    code: string;
    phase: GamePhase;
    round: number;
    maxRounds: number;
    playerCount: number;
    humanCount: number;
  }>;
  recentMatches: Array<{
    code: string;
    winnerName: string;
    winnerAvatar: CharacterId;
    topScore: number;
    rounds: number;
    finishedAt: number;
  }>;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'warning' | 'danger';
}
