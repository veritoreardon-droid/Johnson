import type { CharacterDef, CharacterId, PowerUpType } from '../types/game';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'clucky',
    name: 'Clucky',
    emoji: '🐔',
    tagline: 'Original Panic Rooster',
    unlockLevel: 1,
    accentBg: 'bg-amber-100 dark:bg-amber-900/40',
    accentText: 'text-amber-800 dark:text-amber-200',
  },
  {
    id: 'foxy',
    name: 'Foxy',
    emoji: '🦊',
    tagline: 'Hair-Trigger Reflexes',
    unlockLevel: 1,
    accentBg: 'bg-orange-100 dark:bg-orange-900/40',
    accentText: 'text-orange-800 dark:text-orange-200',
  },
  {
    id: 'ribbit',
    name: 'Ribbit',
    emoji: '🐸',
    tagline: 'Springs First, Thinks Later',
    unlockLevel: 1,
    accentBg: 'bg-emerald-100 dark:bg-emerald-900/40',
    accentText: 'text-emerald-800 dark:text-emerald-200',
  },
  {
    id: 'beepboop',
    name: 'Beep-3000',
    emoji: '🤖',
    tagline: 'Calibrated Decibel Bot',
    unlockLevel: 2,
    accentBg: 'bg-sky-100 dark:bg-sky-900/40',
    accentText: 'text-sky-800 dark:text-sky-200',
  },
  {
    id: 'nanners',
    name: 'Nanners',
    emoji: '🍌',
    tagline: 'Slippery Decoy Specialist',
    unlockLevel: 3,
    accentBg: 'bg-yellow-100 dark:bg-yellow-900/40',
    accentText: 'text-yellow-800 dark:text-yellow-200',
  },
  {
    id: 'sparkle',
    name: 'Starlight',
    emoji: '🦄',
    tagline: 'High-Decibel Showstopper',
    unlockLevel: 4,
    accentBg: 'bg-pink-100 dark:bg-pink-900/40',
    accentText: 'text-pink-800 dark:text-pink-200',
  },
  {
    id: 'inky',
    name: 'Inky',
    emoji: '🐙',
    tagline: 'Eight-Arm Tap Master',
    unlockLevel: 5,
    accentBg: 'bg-indigo-100 dark:bg-indigo-900/40',
    accentText: 'text-indigo-800 dark:text-indigo-200',
  },
  {
    id: 'chomper',
    name: 'Chomper',
    emoji: '🦖',
    tagline: 'Prehistoric Lung Capacity',
    unlockLevel: 6,
    accentBg: 'bg-rose-100 dark:bg-rose-900/40',
    accentText: 'text-rose-800 dark:text-rose-200',
  },
];

export function getCharacter(id: CharacterId): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

export interface PowerUpMeta {
  type: PowerUpType;
  name: string;
  shortDesc: string;
}

export const POWER_UPS: PowerUpMeta[] = [
  {
    type: 'shield',
    name: 'Shield',
    shortDesc: 'Blocks 1 false start',
  },
  {
    type: 'freeze',
    name: 'Freeze',
    shortDesc: 'Slows rivals +280ms',
  },
  {
    type: 'decoy',
    name: 'Fake-Out',
    shortDesc: 'Bluffs opponents',
  },
  {
    type: 'double',
    name: '2x Points',
    shortDesc: 'Double round score',
  },
];

export const BOT_ROSTER: Array<{ name: string; avatarId: CharacterId }> = [
  { name: 'Cluck Norris', avatarId: 'clucky' },
  { name: 'Sir Bananas', avatarId: 'nanners' },
  { name: 'Beep-3000', avatarId: 'beepboop' },
  { name: 'Disco Frog', avatarId: 'ribbit' },
  { name: 'Chomper Rex', avatarId: 'chomper' },
];
