import { useCallback, useEffect, useState } from 'react';
import { Activity, Home, Settings as SettingsIcon, Trophy, User } from 'lucide-react';
import { AdminMonitorScreen } from './components/AdminMonitorScreen';
import { GameArenaScreen } from './components/GameArenaScreen';
import { HomeScreen } from './components/HomeScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { useGameSocket } from './hooks/useGameSocket';
import type {
  AppSettings,
  CharacterId,
  PlayerProfile,
  RoomState,
  Screen,
  ToastMessage,
} from './types/game';
import { soundEngine } from './utils/audio';
import {
  computeLevelFromXp,
  getUnlockedCharacters,
  loadProfile,
  loadSettings,
  resetAllLocalData,
  saveProfile,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [initialRoomCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? '';
  });

  const pushToast = useCallback(
    (t: { text: string; tone?: 'info' | 'success' | 'warning' | 'danger' }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text: t.text, tone: t.tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3000);
    },
    []
  );

  const socket = useGameSocket(pushToast);

  // Sync dark mode class and sound engine
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
    soundEngine.setEnabled(settings.soundEnabled);
    saveSettings(settings);
  }, [settings]);

  // Persist profile changes
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  // Automatically navigate based on server room phase
  useEffect(() => {
    if (!socket.room) {
      if (screen === 'lobby' || screen === 'game') {
        setScreen('home');
      }
      return;
    }
    if (socket.room.phase === 'WAITING') {
      setScreen('lobby');
    } else {
      setScreen('game');
    }
  }, [socket.room?.code, socket.room?.phase]);

  const handleUpdateProfileBasics = (name: string, avatarId: CharacterId) => {
    setProfile((prev) => ({ ...prev, name, avatarId }));
  };

  const handleMatchFinished = useCallback(
    (finishedRoom: RoomState) => {
      const me = finishedRoom.players.find((p) => p.id === socket.playerId);
      if (!me) return;

      const sorted = [...finishedRoom.players].sort((a, b) => b.score - a.score);
      const didWin = sorted[0]?.id === me.id;
      const earnedXp = didWin ? 120 : 60;

      setProfile((prev) => {
        const nextStreak = didWin ? prev.currentStreak + 1 : 0;
        const bestStreak = Math.max(prev.bestStreak, nextStreak);
        const matchBest = me.bestMatchReactionMs ?? me.roundTimeMs;
        const bestReactionMs =
          matchBest !== null
            ? prev.bestReactionMs === null
              ? matchBest
              : Math.min(prev.bestReactionMs, matchBest)
            : prev.bestReactionMs;

        // Update daily challenge
        const dc = { ...prev.dailyChallenge };
        let bonusXp = 0;
        if (!dc.completed) {
          if (dc.type === 'play_matches') {
            dc.progress = Math.min(dc.target, dc.progress + 1);
          } else if (dc.type === 'win_matches' && didWin) {
            dc.progress = Math.min(dc.target, dc.progress + 1);
          } else if (
            dc.type === 'fast_reaction' &&
            matchBest !== null &&
            matchBest < 320
          ) {
            dc.progress = dc.target;
          } else if (dc.type === 'clean_round' && !me.hadAnyFalseStart) {
            dc.progress = dc.target;
          }
          if (dc.progress >= dc.target) {
            dc.completed = true;
            bonusXp = dc.rewardXp;
          }
        }

        const totalXp = prev.xp + earnedXp + bonusXp;
        const nextLevel = computeLevelFromXp(totalXp);
        const unlockedCharacters = getUnlockedCharacters(nextLevel);

        if (nextLevel > prev.level) {
          pushToast({
            text: `Level Up! You reached Level ${nextLevel}!`,
            tone: 'success',
          });
        }
        if (bonusXp > 0) {
          pushToast({
            text: `Daily Challenge complete! +${bonusXp} XP`,
            tone: 'success',
          });
        }

        const personalBests = [
          {
            id: `run_${Date.now()}`,
            reactionMs: matchBest ?? 0,
            score: me.score,
            rounds: finishedRoom.maxRounds,
            playedAt: Date.now(),
          },
          ...prev.personalBests,
        ].slice(0, 15);

        return {
          ...prev,
          xp: totalXp,
          level: nextLevel,
          gamesPlayed: prev.gamesPlayed + 1,
          wins: prev.wins + (didWin ? 1 : 0),
          currentStreak: nextStreak,
          bestStreak,
          bestReactionMs,
          unlockedCharacters,
          personalBests,
          dailyChallenge: dc,
        };
      });
    },
    [socket.playerId, pushToast]
  );

  const handleResetAll = () => {
    const fresh = resetAllLocalData();
    setProfile(fresh.profile);
    setSettings(fresh.settings);
    pushToast({ text: 'Local profile and settings reset.', tone: 'info' });
  };

  const inRoom = Boolean(socket.room);

  const navItems: Array<{ id: Screen; label: string }> = [
    { id: 'home', label: 'Play' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'profile', label: 'Profile' },
    { id: 'settings', label: 'Settings' },
    { id: 'admin', label: 'Live Rooms' },
  ];

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#141625]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              if (!inRoom) setScreen('home');
            }}
            className="font-display shrink-0 whitespace-nowrap text-3xl text-[#E53E3E] dark:text-rose-400"
          >
            Oh Oh!
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={inRoom}
                  onClick={() => setScreen(item.id)}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-bold transition ${
                    active
                      ? 'border-[#E53E3E] text-slate-900 dark:border-rose-400 dark:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {inRoom ? (
              <button
                type="button"
                onClick={() => {
                  socket.leaveRoom();
                  setScreen('home');
                }}
                className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                Leave Match
              </button>
            ) : (
              <button
                type="button"
                disabled={!socket.connected}
                onClick={() => socket.quickPlay(profile.name, profile.avatarId)}
                className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-[#E53E3E] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#C53030] disabled:opacity-50"
              >
                Quick Play
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed top-20 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-lg ${
                t.tone === 'danger'
                  ? 'bg-rose-600'
                  : t.tone === 'success'
                    ? 'bg-emerald-600'
                    : t.tone === 'warning'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-900 dark:bg-slate-800'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'home' && (
          <HomeScreen
            profile={profile}
            connected={socket.connected}
            initialRoomCode={initialRoomCode}
            onUpdateProfileBasics={handleUpdateProfileBasics}
            onQuickPlay={(name, avatarId) => socket.quickPlay(name, avatarId)}
            onCreateRoom={(name, avatarId) => socket.createRoom(name, avatarId)}
            onJoinRoom={(code, name, avatarId) => socket.joinRoom(code, name, avatarId)}
            onOpenProfile={() => setScreen('profile')}
          />
        )}

        {screen === 'lobby' && socket.room && (
          <LobbyScreen
            room={socket.room}
            playerId={socket.playerId}
            onAddBot={socket.addBot}
            onRemovePlayer={socket.removePlayer}
            onToggleReady={socket.toggleReady}
            onUpdateSettings={socket.updateSettings}
            onStartGame={socket.startGame}
            onLeaveRoom={() => {
              socket.leaveRoom();
              setScreen('home');
            }}
          />
        )}

        {screen === 'game' && socket.room && (
          <GameArenaScreen
            room={socket.room}
            playerId={socket.playerId}
            settings={settings}
            onReact={socket.reactNow}
            onPowerUp={socket.triggerPowerUp}
            onNextRound={socket.nextRound}
            onPlayAgain={socket.playAgain}
            onLeaveRoom={() => {
              socket.leaveRoom();
              setScreen('home');
            }}
            onMatchFinished={handleMatchFinished}
          />
        )}

        {screen === 'leaderboard' && (
          <LeaderboardScreen
            profile={profile}
            onStartQuickPlay={() => socket.quickPlay(profile.name, profile.avatarId)}
          />
        )}

        {screen === 'profile' && (
          <ProfileScreen
            profile={profile}
            onUpdateBasics={handleUpdateProfileBasics}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onChangeSettings={setSettings}
            onResetAllData={handleResetAll}
          />
        )}

        {screen === 'admin' && (
          <AdminMonitorScreen
            onJoinCode={(code) => {
              socket.joinRoom(code, profile.name, profile.avatarId);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Navigation (hidden inside active room) */}
      {!inRoom && (
        <nav
          aria-label="Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#141625]/95 md:hidden"
        >
          <button
            type="button"
            onClick={() => setScreen('home')}
            className={`flex flex-col items-center justify-center text-[10px] font-bold ${
              screen === 'home'
                ? 'text-[#E53E3E] dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Home className="h-4 w-4" />
            <span className="mt-0.5">Play</span>
          </button>
          <button
            type="button"
            onClick={() => setScreen('leaderboard')}
            className={`flex flex-col items-center justify-center text-[10px] font-bold ${
              screen === 'leaderboard'
                ? 'text-[#E53E3E] dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span className="mt-0.5">Ranks</span>
          </button>
          <button
            type="button"
            onClick={() => setScreen('profile')}
            className={`flex flex-col items-center justify-center text-[10px] font-bold ${
              screen === 'profile'
                ? 'text-[#E53E3E] dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <User className="h-4 w-4" />
            <span className="mt-0.5">Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setScreen('settings')}
            className={`flex flex-col items-center justify-center text-[10px] font-bold ${
              screen === 'settings'
                ? 'text-[#E53E3E] dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <SettingsIcon className="h-4 w-4" />
            <span className="mt-0.5">Settings</span>
          </button>
          <button
            type="button"
            onClick={() => setScreen('admin')}
            className={`flex flex-col items-center justify-center text-[10px] font-bold ${
              screen === 'admin'
                ? 'text-[#E53E3E] dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span className="mt-0.5">Rooms</span>
          </button>
        </nav>
      )}
    </div>
  );
}
