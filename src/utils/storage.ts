import { CHARACTERS } from '../data/characters';
import type {
  AppSettings,
  CharacterId,
  DailyChallenge,
  PlayerProfile,
} from '../types/game';

const PROFILE_KEY = 'ohoh_profile_v1';
const SETTINGS_KEY = 'ohoh_settings_v1';

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function buildDailyChallenge(dateKey: string): DailyChallenge {
  const templates: Array<Omit<DailyChallenge, 'dateKey' | 'progress' | 'completed'>> = [
    {
      id: 'dc_fast',
      title: 'Lightning Squawk',
      description: 'React in under 320ms in any round',
      type: 'fast_reaction',
      target: 1,
      rewardXp: 150,
    },
    {
      id: 'dc_wins',
      title: 'Coop Champion',
      description: 'Win 2 full matches against friends or bots',
      type: 'win_matches',
      target: 2,
      rewardXp: 200,
    },
    {
      id: 'dc_clean',
      title: 'Nerves of Steel',
      description: 'Finish a match with zero false starts',
      type: 'clean_round',
      target: 1,
      rewardXp: 175,
    },
    {
      id: 'dc_play',
      title: 'Party Warm-Up',
      description: 'Complete 3 matches today',
      type: 'play_matches',
      target: 3,
      rewardXp: 160,
    },
  ];

  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 997;
  }
  const picked = templates[hash % templates.length];

  return {
    ...picked,
    dateKey,
    progress: 0,
    completed: false,
  };
}

export function xpForLevel(level: number): number {
  return level * 200;
}

export function computeLevelFromXp(xp: number): number {
  let level = 1;
  let remaining = xp;
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  return level;
}

export function getUnlockedCharacters(level: number): CharacterId[] {
  return CHARACTERS.filter((c) => c.unlockLevel <= level).map((c) => c.id);
}

export function createDefaultProfile(): PlayerProfile {
  const dateKey = getTodayKey();
  return {
    id: `local_${Math.random().toString(36).slice(2, 9)}`,
    name: 'Player One',
    avatarId: 'clucky',
    xp: 0,
    level: 1,
    gamesPlayed: 0,
    wins: 0,
    bestReactionMs: null,
    currentStreak: 0,
    bestStreak: 0,
    unlockedCharacters: getUnlockedCharacters(1),
    personalBests: [],
    dailyChallenge: buildDailyChallenge(dateKey),
  };
}

export function loadProfile(): PlayerProfile {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const base = createDefaultProfile();
    const xp = typeof parsed.xp === 'number' ? parsed.xp : 0;
    const level = computeLevelFromXp(xp);
    const challenge =
      parsed.dailyChallenge && parsed.dailyChallenge.dateKey === today
        ? parsed.dailyChallenge
        : buildDailyChallenge(today);

    return {
      ...base,
      ...parsed,
      xp,
      level,
      unlockedCharacters: getUnlockedCharacters(level),
      personalBests: Array.isArray(parsed.personalBests) ? parsed.personalBests : [],
      dailyChallenge: challenge,
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function createDefaultSettings(): AppSettings {
  return {
    darkMode: false,
    soundEnabled: true,
    voiceEnabled: true,
    micSensitivity: 38,
    reducedMotion: false,
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return createDefaultSettings();
    return { ...createDefaultSettings(), ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAllLocalData(): { profile: PlayerProfile; settings: AppSettings } {
  const profile = createDefaultProfile();
  const settings = createDefaultSettings();
  saveProfile(profile);
  saveSettings(settings);
  return { profile, settings };
}
