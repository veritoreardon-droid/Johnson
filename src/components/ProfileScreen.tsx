import { Lock, Trophy } from 'lucide-react';
import { CHARACTERS, getCharacter } from '../data/characters';
import type { CharacterId, PlayerProfile } from '../types/game';
import { xpForLevel } from '../utils/storage';

interface ProfileScreenProps {
  profile: PlayerProfile;
  onUpdateBasics: (name: string, avatarId: CharacterId) => void;
}

export function ProfileScreen({ profile, onUpdateBasics }: ProfileScreenProps) {
  const activeChar = getCharacter(profile.avatarId);
  const nextLevelXp = xpForLevel(profile.level);

  // Compute XP within current level
  let consumed = 0;
  for (let lv = 1; lv < profile.level; lv++) {
    consumed += xpForLevel(lv);
  }
  const currentLevelXp = Math.max(0, profile.xp - consumed);
  const xpPct = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));
  const challengePct = Math.min(
    100,
    Math.round((profile.dailyChallenge.progress / profile.dailyChallenge.target) * 100)
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Profile Card & Stats */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-rose-500 p-6 text-white shadow-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-5xl">
                {activeChar.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold tracking-wider text-white/80">
                  LEVEL {profile.level} · {activeChar.name.toUpperCase()}
                </p>
                <input
                  type="text"
                  maxLength={18}
                  aria-label="Edit player name"
                  value={profile.name}
                  onChange={(e) =>
                    onUpdateBasics(e.target.value || 'Player One', profile.avatarId)
                  }
                  className="font-display mt-0.5 w-full bg-transparent text-3xl text-white outline-none placeholder:text-white/60 focus:underline"
                />
                <p className="text-xs font-bold text-white/85">
                  {activeChar.tagline}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs font-bold text-white/90">
                <span>Level Progress</span>
                <span className="font-mono-tabular">
                  {currentLevelXp} / {nextLevelXp} XP
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-300"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* 4-Stat Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-2xl font-extrabold text-slate-900 dark:text-white">
                {profile.gamesPlayed}
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                Matches Played
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {profile.wins}
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                Total Wins
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {profile.bestReactionMs !== null ? `${profile.bestReactionMs}ms` : '—'}
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                Fastest Shout
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-2xl font-extrabold text-amber-600 dark:text-amber-400">
                {profile.bestStreak}
              </p>
              <p className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                Best Win Streak
              </p>
            </div>
          </div>

          {/* Daily Challenge Card */}
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                <Trophy className="h-4 w-4" />
                <span>Today&apos;s Challenge</span>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-slate-500 dark:text-slate-400">
                {profile.dailyChallenge.completed
                  ? 'Completed'
                  : `+${profile.dailyChallenge.rewardXp} XP`}
              </span>
            </div>
            <p className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
              {profile.dailyChallenge.title}
            </p>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {profile.dailyChallenge.description}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${challengePct}%` }}
                />
              </div>
              <span className="font-mono-tabular text-xs font-bold text-slate-600 dark:text-slate-400">
                {profile.dailyChallenge.progress}/{profile.dailyChallenge.target}
              </span>
            </div>
          </div>
        </section>

        {/* Right Mascot Roster */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-3xl text-slate-900 dark:text-white">
                Mascot Locker
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-slate-600 dark:text-slate-400">
                Earn XP in matches to unlock all 8 party mascots
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-extrabold text-slate-600 dark:text-slate-400">
              {profile.unlockedCharacters.length} / {CHARACTERS.length} Unlocked
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {CHARACTERS.map((char) => {
              const unlocked = profile.unlockedCharacters.includes(char.id);
              const selected = profile.avatarId === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onUpdateBasics(profile.name, char.id)}
                  className={`flex min-h-[132px] flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition active:scale-95 ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/50'
                      : unlocked
                        ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-800'
                        : 'cursor-not-allowed border-slate-200 bg-slate-50/50 opacity-55 dark:border-slate-800 dark:bg-slate-900/30'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl text-3xl ${char.accentBg}`}
                  >
                    {char.emoji}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {char.name}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {unlocked ? (
                        selected ? 'Equipped' : char.tagline
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Lock className="h-3 w-3" /> Level {char.unlockLevel}
                        </span>
                      )}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
