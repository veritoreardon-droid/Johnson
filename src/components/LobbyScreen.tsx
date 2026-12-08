import { useState } from 'react';
import { Bot, Check, Copy, LogOut, Play, Trash2, UserPlus } from 'lucide-react';
import { getCharacter } from '../data/characters';
import type { ChaosLevel, InputMode, RoomSettings, RoomState } from '../types/game';

interface LobbyScreenProps {
  room: RoomState;
  playerId: string | null;
  onAddBot: () => void;
  onRemovePlayer: (targetId: string) => void;
  onToggleReady: () => void;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export function LobbyScreen({
  room,
  playerId,
  onAddBot,
  onRemovePlayer,
  onToggleReady,
  onUpdateSettings,
  onStartGame,
  onLeaveRoom,
}: LobbyScreenProps) {
  const [copied, setCopied] = useState(false);
  const isHost = room.hostId === playerId;
  const me = room.players.find((p) => p.id === playerId);
  const slots = [0, 1, 2, 3];

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Room Code & Match Rules */}
        <section className="space-y-5 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 lg:col-span-5">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-rose-500 p-5 text-center text-white">
            <p className="text-xs font-bold tracking-widest text-white/80">
              SHARE ROOM CODE
            </p>
            <p className="font-mono-tabular mt-1 text-5xl font-bold tracking-[0.22em]">
              {room.code}
            </p>
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl bg-white/20 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-white/30"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Invite Link Copied' : 'Copy Invite Link'}</span>
            </button>
          </div>

          {/* Match Rules */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl text-slate-900 dark:text-white">
              Match Settings
            </h2>

            {/* Rounds */}
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Rounds
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {[3, 5, 7].map((count) => (
                  <button
                    key={count}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateSettings({ rounds: count })}
                    className={`min-h-[40px] whitespace-nowrap rounded-lg text-xs font-extrabold transition ${
                      room.settings.rounds === count
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    } disabled:cursor-default`}
                  >
                    {count} Rounds
                  </button>
                ))}
              </div>
            </div>

            {/* Input Mode */}
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Input Mode
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {(
                  [
                    { id: 'voice_or_tap', label: 'Voice + Tap' },
                    { id: 'tap_only', label: 'Tap Only' },
                  ] as Array<{ id: InputMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateSettings({ mode: mode.id })}
                    className={`min-h-[40px] whitespace-nowrap rounded-lg text-xs font-extrabold transition ${
                      room.settings.mode === mode.id
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    } disabled:cursor-default`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Chaos Level */}
            <div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                Distraction Chaos
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {(
                  [
                    { id: 'chill', label: 'Chill' },
                    { id: 'spicy', label: 'Spicy' },
                    { id: 'chaotic', label: 'Chaotic' },
                  ] as Array<{ id: ChaosLevel; label: string }>
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateSettings({ chaosLevel: lvl.id })}
                    className={`min-h-[40px] whitespace-nowrap rounded-lg text-xs font-extrabold transition ${
                      room.settings.chaosLevel === lvl.id
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    } disabled:cursor-default`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            {isHost ? (
              <button
                type="button"
                onClick={onStartGame}
                className="flex h-13 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#E53E3E] px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-[#C53030] active:scale-[0.98]"
              >
                <Play className="h-5 w-5 shrink-0 fill-current" />
                <span>
                  {room.players.length < 2 ? 'Start Match (+1 Bot)' : 'Start Match'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleReady}
                className={`flex h-13 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 text-base font-extrabold transition active:scale-[0.98] ${
                  me?.ready
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700'
                }`}
              >
                <Check className="h-5 w-5 shrink-0" />
                <span>{me?.ready ? 'Ready! (Tap to Unready)' : 'Mark Ready'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLeaveRoom}
              className="flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-slate-100 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Leave Room</span>
            </button>
          </div>
        </section>

        {/* Right: 4-Player Roster */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl text-slate-900 dark:text-white">
                Player Lineup
              </h2>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {room.players.length} of 4 slots filled · Invite friends or add bots
              </p>
            </div>
            {isHost && room.players.length < 4 && (
              <button
                type="button"
                onClick={onAddBot}
                className="flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-900 transition hover:bg-amber-300 active:scale-95"
              >
                <Bot className="h-4 w-4 shrink-0" />
                <span>Add Bot</span>
              </button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {slots.map((slotIndex) => {
              const p = room.players[slotIndex];
              if (!p) {
                return (
                  <div
                    key={slotIndex}
                    className="flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center dark:border-slate-700 dark:bg-slate-900/40"
                  >
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      Open Seat
                    </span>
                    {isHost && (
                      <button
                        type="button"
                        onClick={onAddBot}
                        className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Fill with Bot</span>
                      </button>
                    )}
                  </div>
                );
              }

              const char = getCharacter(p.avatarId);
              const isMe = p.id === playerId;
              return (
                <div
                  key={p.id}
                  className={`flex min-h-[104px] items-center gap-3.5 rounded-2xl p-4 ring-1 transition ${
                    isMe
                      ? 'bg-indigo-50/80 ring-indigo-300 dark:bg-indigo-950/40 dark:ring-indigo-700'
                      : 'bg-slate-50 ring-slate-200/80 dark:bg-slate-900/60 dark:ring-slate-800'
                  }`}
                >
                  <div
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl ${char.accentBg}`}
                  >
                    {char.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                      {p.name}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                      {p.isHost ? 'Host' : p.isBot ? 'AI Bot' : 'Player'}
                      {isMe ? ' · You' : ''}
                      {' · '}
                      <span
                        className={
                          p.ready
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {p.ready ? 'Ready' : 'Not Ready'}
                      </span>
                    </p>
                  </div>
                  {isHost && !p.isHost && (
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(p.id)}
                      title={`Remove ${p.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
