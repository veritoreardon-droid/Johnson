import { useState } from 'react';
import { ArrowRight, Mic, Plus, Trophy, Users, Zap } from 'lucide-react';
import { CHARACTERS, getCharacter } from '../data/characters';
import type { CharacterId, PlayerProfile } from '../types/game';

interface HomeScreenProps {
  profile: PlayerProfile;
  connected: boolean;
  initialRoomCode: string;
  onUpdateProfileBasics: (name: string, avatarId: CharacterId) => void;
  onQuickPlay: (name: string, avatarId: CharacterId) => void;
  onCreateRoom: (name: string, avatarId: CharacterId) => void;
  onJoinRoom: (code: string, name: string, avatarId: CharacterId) => void;
  onOpenProfile: () => void;
}

const MASCOT_IMG = '/src/assets/images/mascot_chicken_hero_1796743015035.jpg';

export function HomeScreen({
  profile,
  connected,
  initialRoomCode,
  onUpdateProfileBasics,
  onQuickPlay,
  onCreateRoom,
  onJoinRoom,
  onOpenProfile,
}: HomeScreenProps) {
  const [name, setName] = useState(profile.name);
  const [avatarId, setAvatarId] = useState<CharacterId>(profile.avatarId);
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [imgFailed, setImgFailed] = useState(false);

  const selectedChar = getCharacter(avatarId);
  const cleanName = name.trim() || 'Player One';

  const handleNameChange = (nextName: string) => {
    setName(nextName);
    onUpdateProfileBasics(nextName.trim() || 'Player One', avatarId);
  };

  const handleSelectAvatar = (id: CharacterId) => {
    setAvatarId(id);
    onUpdateProfileBasics(cleanName, id);
  };

  const challengePct = Math.min(
    100,
    Math.round((profile.dailyChallenge.progress / profile.dailyChallenge.target) * 100)
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Hero Column */}
        <section className="flex flex-col justify-between rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 sm:p-8 lg:col-span-7">
          <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <div className="relative mx-auto aspect-square w-44 overflow-hidden rounded-2xl bg-[#FFF9F0] ring-1 ring-amber-200/70 dark:bg-slate-900 dark:ring-slate-700 sm:w-full">
                {!imgFailed ? (
                  <img
                    src={MASCOT_IMG}
                    alt="Clucky the Oh Oh Game chicken mascot"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="animate-mascot h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-amber-100 to-rose-100 dark:from-slate-800 dark:to-slate-900">
                    <span className="text-7xl" role="img" aria-label="Chicken mascot">
                      🐔
                    </span>
                    <span className="font-display mt-2 text-xl text-rose-600 dark:text-rose-400">
                      OH OH!
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:col-span-7">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-rose-600 dark:text-rose-400">
                <Mic className="h-4 w-4 shrink-0" />
                <span>Voice &amp; Tap Party Game</span>
                <span aria-hidden="true">·</span>
                <span>Up to 4 Players</span>
              </div>

              <h1 className="font-display text-balance text-4xl leading-tight text-slate-900 dark:text-white sm:text-5xl">
                Hold your nerve. Shout Oh Oh! first.
              </h1>

              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                Wait through dancing chickens, flying bananas, and cheeky fake-outs. The moment the
                ring turns crimson, yell into your mic or slam the button faster than anyone else.
              </p>
            </div>
          </div>

          {/* 3-Step Rules Strip */}
          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 dark:border-slate-800 sm:grid-cols-3">
            <div>
              <p className="font-display text-lg text-slate-900 dark:text-white">
                01. Stay Cool
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Shouting or tapping during the countdown gives you an instant false start.
              </p>
            </div>
            <div>
              <p className="font-display text-lg text-slate-900 dark:text-white">
                02. Beat the Clock
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                React in milliseconds via microphone voice trigger, tap, or Spacebar.
              </p>
            </div>
            <div>
              <p className="font-display text-lg text-slate-900 dark:text-white">
                03. Play Dirty
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Use Shield, Freeze, Fake-Out, and 2x Points once per match to steal rounds.
              </p>
            </div>
          </div>

          {/* Daily Challenge Footer Card */}
          <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:ring-slate-800 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                <Trophy className="h-3.5 w-3.5 shrink-0" />
                <span>Daily Challenge</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">+{profile.dailyChallenge.rewardXp} XP</span>
              </div>
              <p className="mt-1 truncate text-sm font-extrabold text-slate-900 dark:text-white">
                {profile.dailyChallenge.title} — {profile.dailyChallenge.description}
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-400"
                  style={{ width: `${challengePct}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenProfile}
              className="shrink-0 whitespace-nowrap rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700 dark:hover:bg-slate-700"
            >
              Lv {profile.level} · Profile
            </button>
          </div>
        </section>

        {/* Right Play Hub Column */}
        <section className="flex flex-col justify-between rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 sm:p-8 lg:col-span-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl text-slate-900 dark:text-white">
                Jump Into a Match
              </h2>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {connected ? 'Server Ready' : 'Connecting...'}
              </span>
            </div>

            {/* Player Name */}
            <div>
              <label
                htmlFor="player-name-input"
                className="block text-xs font-bold tracking-wide text-slate-600 dark:text-slate-400"
              >
                Your Nickname
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl ${selectedChar.accentBg}`}
                  aria-hidden="true"
                >
                  {selectedChar.emoji}
                </span>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Enter nickname"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-bold text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-indigo-400"
                />
              </div>
            </div>

            {/* Quick Mascot Picker */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                <span>Pick Mascot</span>
                <span>{selectedChar.name}</span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {CHARACTERS.map((char) => {
                  const unlocked = profile.unlockedCharacters.includes(char.id);
                  const active = avatarId === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      disabled={!unlocked}
                      title={
                        unlocked
                          ? `${char.name}: ${char.tagline}`
                          : `Unlocks at Level ${char.unlockLevel}`
                      }
                      onClick={() => handleSelectAvatar(char.id)}
                      className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border p-1.5 transition active:scale-95 ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/60'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:bg-slate-800'
                      } ${!unlocked ? 'cursor-not-allowed opacity-40' : ''}`}
                    >
                      <span className="text-xl leading-none">{char.emoji}</span>
                      <span className="mt-1 max-w-full truncate text-[10px] font-bold text-slate-700 dark:text-slate-300">
                        {unlocked ? char.name : `Lv ${char.unlockLevel}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Actions */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                disabled={!connected}
                onClick={() => onQuickPlay(cleanName, avatarId)}
                className="flex h-13 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#E53E3E] px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-[#C53030] active:scale-[0.98] disabled:opacity-50"
              >
                <Zap className="h-5 w-5 shrink-0" />
                <span>Quick Play vs Bots</span>
              </button>

              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateRoom(cleanName, avatarId)}
                className="flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-indigo-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-50"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Create Multiplayer Room</span>
              </button>
            </div>
          </div>

          {/* Join by Code */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim().length >= 3) {
                onJoinRoom(joinCode.trim().toUpperCase(), cleanName, avatarId);
              }
            }}
            className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800"
          >
            <label
              htmlFor="join-code-input"
              className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 dark:text-slate-400"
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Join Friend&apos;s Room</span>
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="join-code-input"
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="CODE"
                className="font-mono-tabular h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-center text-base font-bold uppercase tracking-[0.2em] text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!connected || joinCode.trim().length < 3}
                className="flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-5 text-sm font-extrabold text-white transition hover:bg-slate-800 active:scale-95 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <span>Join</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
