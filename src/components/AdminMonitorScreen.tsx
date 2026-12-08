import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getCharacter } from '../data/characters';
import type { AdminStats } from '../types/game';

interface AdminMonitorScreenProps {
  onJoinCode: (code: string) => void;
}

export function AdminMonitorScreen({ onJoinCode }: AdminMonitorScreenProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to load room stats');
      const data = (await res.json()) as AdminStats;
      setStats(data);
    } catch {
      setError('Could not load live server stats.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
        <div>
          <h1 className="font-display text-3xl text-slate-900 dark:text-white">
            Live Rooms &amp; Server Activity
          </h1>
          <p className="mt-0.5 text-sm font-semibold text-slate-600 dark:text-slate-400">
            Real-time room roster and recently completed matches
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchStats()}
          className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-800 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl bg-rose-50 p-6 text-center text-sm font-bold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      ) : !stats ? (
        <div className="py-12 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
          Loading server stats...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {stats.activeRooms}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                Active Rooms
              </p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {stats.connectedClients}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                Connected Players
              </p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-3xl font-extrabold text-slate-900 dark:text-white">
                {stats.totalMatchesPlayed}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                Matches Finished
              </p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <p className="font-mono-tabular text-3xl font-extrabold text-amber-600 dark:text-amber-400">
                {stats.totalRoundsCompleted}
              </p>
              <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                Rounds Played
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Active Rooms Table */}
            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <h2 className="font-display text-2xl text-slate-900 dark:text-white">
                Open Rooms
              </h2>
              {stats.rooms.length === 0 ? (
                <p className="mt-4 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  No rooms active right now. Create one from the Play tab!
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Phase</th>
                        <th className="py-2 pr-3 text-right">Players</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {stats.rooms.map((r) => (
                        <tr key={r.code}>
                          <td className="font-mono-tabular py-3 pr-3 font-extrabold text-slate-900 dark:text-white">
                            {r.code}
                          </td>
                          <td className="py-3 pr-3 text-xs font-bold text-slate-600 dark:text-slate-300">
                            {r.phase} · R{r.round}/{r.maxRounds}
                          </td>
                          <td className="font-mono-tabular py-3 pr-3 text-right font-bold text-slate-700 dark:text-slate-300">
                            {r.playerCount}/4
                          </td>
                          <td className="py-3 text-right">
                            {r.phase === 'WAITING' && r.playerCount < 4 ? (
                              <button
                                type="button"
                                onClick={() => onJoinCode(r.code)}
                                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-indigo-700"
                              >
                                Join
                              </button>
                            ) : (
                              <span className="text-xs font-bold text-slate-400">
                                {r.playerCount >= 4 ? 'Full' : 'In Play'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Recent Match Winners */}
            <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800">
              <h2 className="font-display text-2xl text-slate-900 dark:text-white">
                Recent Match Winners
              </h2>
              {stats.recentMatches.length === 0 ? (
                <p className="mt-4 text-sm font-semibold text-slate-500 dark:text-slate-400">
                  Completed matches will appear here automatically.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {stats.recentMatches.map((m, idx) => {
                    const char = getCharacter(m.winnerAvatar);
                    return (
                      <div
                        key={`${m.code}_${m.finishedAt}_${idx}`}
                        className="flex items-center justify-between py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{char.emoji}</span>
                          <div>
                            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {m.winnerName}
                            </p>
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              Room {m.code} · {m.rounds} rounds
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-tabular text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                          {m.topScore} pts
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
