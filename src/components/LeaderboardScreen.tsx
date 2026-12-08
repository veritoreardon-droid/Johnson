import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { getCharacter } from '../data/characters';
import type { LeaderboardEntry, PlayerProfile } from '../types/game';

interface LeaderboardScreenProps {
  profile: PlayerProfile;
  onStartQuickPlay: () => void;
}

export function LeaderboardScreen({
  profile,
  onStartQuickPlay,
}: LeaderboardScreenProps) {
  const [tab, setTab] = useState<'global' | 'personal'>('global');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/leaderboard');
      if (!res.ok) throw new Error('Failed to load leaderboard');
      const data = (await res.json()) as { entries: LeaderboardEntry[] };
      setEntries(data.entries ?? []);
    } catch {
      setError('Could not load global rankings right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-3xl text-slate-900 dark:text-white">
              Hall of Fame
            </h1>
            <p className="mt-0.5 text-sm font-semibold text-slate-600 dark:text-slate-400">
              Fastest shout reactions and match winners across rooms
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setTab('global')}
                className={`min-h-[38px] whitespace-nowrap rounded-lg px-3.5 text-xs font-extrabold transition ${
                  tab === 'global'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Global Rankings
              </button>
              <button
                type="button"
                onClick={() => setTab('personal')}
                className={`min-h-[38px] whitespace-nowrap rounded-lg px-3.5 text-xs font-extrabold transition ${
                  tab === 'personal'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Personal Bests
              </button>
            </div>

            {tab === 'global' && (
              <button
                type="button"
                onClick={() => void fetchLeaderboard()}
                aria-label="Refresh leaderboard"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-6">
          {tab === 'global' ? (
            loading ? (
              <div className="py-12 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
                Loading rankings...
              </div>
            ) : error ? (
              <div className="rounded-2xl bg-rose-50 p-6 text-center dark:bg-rose-950/30">
                <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchLeaderboard()}
                  className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white"
                >
                  Try Again
                </button>
              </div>
            ) : entries.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-10 text-center dark:bg-slate-900/50">
                <Trophy className="mx-auto h-10 w-10 text-amber-500" />
                <p className="font-display mt-3 text-2xl text-slate-900 dark:text-white">
                  No Scores Recorded Yet
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-400">
                  Finish a match against bots or friends to claim the top spot.
                </p>
                <button
                  type="button"
                  onClick={onStartQuickPlay}
                  className="mt-5 inline-flex h-11 items-center whitespace-nowrap rounded-xl bg-[#E53E3E] px-6 text-sm font-extrabold text-white transition hover:bg-[#C53030]"
                >
                  Play First Match
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-3 pr-4">Rank</th>
                      <th className="py-3 pr-4">Player</th>
                      <th className="py-3 pr-4 text-right">Wins</th>
                      <th className="py-3 pr-4 text-right">Best Reaction</th>
                      <th className="py-3 text-right">Total Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {entries.map((entry, idx) => {
                      const char = getCharacter(entry.avatarId);
                      const rankColor =
                        idx === 0
                          ? 'text-amber-500'
                          : idx === 1
                            ? 'text-slate-400'
                            : idx === 2
                              ? 'text-amber-700 dark:text-amber-600'
                              : 'text-slate-500 dark:text-slate-400';
                      return (
                        <tr key={entry.id}>
                          <td className={`font-mono-tabular py-3.5 pr-4 font-extrabold ${rankColor}`}>
                            #{idx + 1}
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{char.emoji}</span>
                              <div>
                                <p className="font-extrabold text-slate-900 dark:text-white">
                                  {entry.name}
                                </p>
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  {entry.gamesPlayed} matches · {entry.streak} win streak
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="font-mono-tabular py-3.5 pr-4 text-right font-bold text-slate-900 dark:text-white">
                            {entry.wins}
                          </td>
                          <td className="font-mono-tabular py-3.5 pr-4 text-right font-bold text-indigo-600 dark:text-indigo-400">
                            {entry.bestReactionMs !== null ? `${entry.bestReactionMs} ms` : '—'}
                          </td>
                          <td className="font-mono-tabular py-3.5 text-right font-extrabold text-slate-900 dark:text-white">
                            {entry.totalScore}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : profile.personalBests.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-10 text-center dark:bg-slate-900/50">
              <p className="font-display text-2xl text-slate-900 dark:text-white">
                No Personal Runs Yet
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-400">
                Complete a match to log your fastest reaction times here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {profile.personalBests.map((run, idx) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between py-3.5"
                >
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Run #{idx + 1} · {run.rounds} Rounds
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {new Date(run.playedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-tabular text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                      {run.reactionMs > 0 ? `${run.reactionMs} ms best` : 'No valid shout'}
                    </p>
                    <p className="font-mono-tabular text-xs font-bold text-slate-600 dark:text-slate-400">
                      {run.score} pts
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
