import { useEffect, useRef, useState } from 'react';
import {
  Flame,
  LogOut,
  Mic,
  MicOff,
  RotateCcw,
  Shield,
  Snowflake,
  Trophy,
  Volume2,
  Zap,
} from 'lucide-react';
import { getCharacter, POWER_UPS } from '../data/characters';
import type {
  AppSettings,
  PowerUpType,
  RoomState,
} from '../types/game';
import { soundEngine, startMicMonitor, type VoiceMonitorHandle } from '../utils/audio';
import { ConfettiCanvas } from './ConfettiCanvas';

interface GameArenaScreenProps {
  room: RoomState;
  playerId: string | null;
  settings: AppSettings;
  onReact: () => void;
  onPowerUp: (p: PowerUpType) => void;
  onNextRound: () => void;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
  onMatchFinished: (room: RoomState) => void;
}

const STAGE_BANNER = '/src/assets/images/party_stage_banner_1796743015135.jpg';

export function GameArenaScreen({
  room,
  playerId,
  settings,
  onReact,
  onPowerUp,
  onNextRound,
  onPlayAgain,
  onLeaveRoom,
  onMatchFinished,
}: GameArenaScreenProps) {
  const [ringProgress, setRingProgress] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [showDecoyFlash, setShowDecoyFlash] = useState(false);

  const micHandleRef = useRef<VoiceMonitorHandle | null>(null);
  const prevPhaseRef = useRef(room.phase);
  const prevDecoyAtRef = useRef<number | null>(null);
  const matchReportedRef = useRef(false);
  const voiceTriggeredRoundRef = useRef<number>(-1);
  const shoutTriggerCooldownRef = useRef<number>(0);

  const me = room.players.find((p) => p.id === playerId);
  const isHost = room.hostId === playerId;
  const voiceAllowed = settings.voiceEnabled && room.settings.mode === 'voice_or_tap';

  // Sound cues & phase transitions
  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = room.phase;

    if (room.phase === 'COUNTDOWN' && prev !== 'COUNTDOWN') {
      voiceTriggeredRoundRef.current = -1;
      soundEngine.playTick();
    } else if (room.phase === 'SHOUT' && prev !== 'SHOUT') {
      soundEngine.playShoutCue();
    } else if (room.phase === 'ROUND_RESULT' && prev !== 'ROUND_RESULT') {
      if (room.roundWinnerId === playerId) {
        soundEngine.playRoundWin();
        setConfettiKey((k) => k + 1);
      }
    } else if (room.phase === 'MATCH_OVER' && prev !== 'MATCH_OVER') {
      const sorted = [...room.players].sort((a, b) => b.score - a.score);
      if (sorted[0]?.id === playerId) {
        soundEngine.playRoundWin();
        setConfettiKey((k) => k + 1);
      }
      if (!matchReportedRef.current) {
        matchReportedRef.current = true;
        onMatchFinished(room);
      }
    }

    if (room.phase === 'WAITING') {
      matchReportedRef.current = false;
    }
  }, [room, playerId, onMatchFinished]);

  // Decoy flash listener
  useEffect(() => {
    if (
      room.decoyFlashAt &&
      room.decoyFlashAt !== prevDecoyAtRef.current &&
      room.decoyFlashForId !== playerId
    ) {
      prevDecoyAtRef.current = room.decoyFlashAt;
      setShowDecoyFlash(true);
      const t = window.setTimeout(() => setShowDecoyFlash(false), 900);
      return () => clearTimeout(t);
    }
  }, [room.decoyFlashAt, room.decoyFlashForId, playerId]);

  // Countdown ring smooth animation
  useEffect(() => {
    if (room.phase !== 'COUNTDOWN' || !room.countdownStartedAt) {
      setRingProgress(0);
      return;
    }
    let rafId = 0;
    const update = () => {
      const elapsed = Date.now() - (room.countdownStartedAt ?? Date.now());
      const pct = Math.min(0.96, elapsed / Math.max(1200, room.countdownDurationMs));
      setRingProgress(pct);
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [room.phase, room.countdownStartedAt, room.countdownDurationMs]);

  const triggerReactionRef = useRef<() => void>(() => {});

  // Spacebar shortcut for instant reaction
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        if (room.phase === 'COUNTDOWN' || room.phase === 'SHOUT') {
          e.preventDefault();
          triggerReactionRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room.phase]);

  // Cleanup mic on unmount
  useEffect(() => {
    return () => {
      micHandleRef.current?.stop();
    };
  }, []);

  const toggleMic = async () => {
    if (micActive) {
      micHandleRef.current?.stop();
      micHandleRef.current = null;
      setMicActive(false);
      setMicLevel(0);
      return;
    }

    setMicError(null);
    const handle = await startMicMonitor(
      (level) => {
        setMicLevel(level);
        const now = Date.now();
        if (
          level >= settings.micSensitivity &&
          now - shoutTriggerCooldownRef.current > 650
        ) {
          // Slight grace at start of countdown so residual noise doesn't trigger
          const countdownElapsed = room.countdownStartedAt
            ? now - room.countdownStartedAt
            : 9999;
          if (
            (room.phase === 'SHOUT' && voiceTriggeredRoundRef.current !== room.round) ||
            (room.phase === 'COUNTDOWN' && countdownElapsed > 550)
          ) {
            shoutTriggerCooldownRef.current = now;
            voiceTriggeredRoundRef.current = room.round;
            handleTriggerReaction();
          }
        }
      },
      (errMsg) => {
        setMicError(errMsg);
        setMicActive(false);
      }
    );

    if (handle) {
      micHandleRef.current = handle;
      setMicActive(true);
    }
  };

  const handleTriggerReaction = () => {
    if (!me || me.falseStart || me.roundTimeMs !== null) return;
    if (room.phase === 'COUNTDOWN') {
      soundEngine.playFalseStart();
      onReact();
    } else if (room.phase === 'SHOUT') {
      soundEngine.playTapAck();
      onReact();
    }
  };
  triggerReactionRef.current = handleTriggerReaction;

  const handleUsePowerUp = (type: PowerUpType) => {
    soundEngine.playPowerUp();
    onPowerUp(type);
  };

  const sortedStandings = [...room.players].sort((a, b) => b.score - a.score);
  const roundRanked = [...room.players].sort((a, b) => {
    if (a.falseStart && !b.falseStart) return 1;
    if (!a.falseStart && b.falseStart) return -1;
    if (a.roundTimeMs === null && b.roundTimeMs !== null) return 1;
    if (a.roundTimeMs !== null && b.roundTimeMs === null) return -1;
    return (a.roundTimeMs ?? 9999) - (b.roundTimeMs ?? 9999);
  });

  const ringCircumference = 2 * Math.PI * 86;
  const ringOffset = ringCircumference * (1 - ringProgress);

  const renderPowerUpIcon = (type: PowerUpType) => {
    if (type === 'shield') return <Shield className="h-5 w-5" />;
    if (type === 'freeze') return <Snowflake className="h-5 w-5" />;
    if (type === 'decoy') return <Flame className="h-5 w-5" />;
    return <Zap className="h-5 w-5" />;
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
      <ConfettiCanvas triggerKey={confettiKey} disabled={settings.reducedMotion} />

      {/* Top HUD Scoreboard Strip */}
      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-display text-2xl leading-none text-slate-900 dark:text-white">
              Round {room.round} / {room.maxRounds}
            </p>
            <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">
              Room {room.code} · {room.settings.chaosLevel.toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Quit</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:flex lg:flex-1 lg:justify-end">
          {room.players.map((p) => {
            const char = getCharacter(p.avatarId);
            const isMe = p.id === playerId;
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 ring-1 ${
                  isMe
                    ? 'bg-indigo-50 ring-indigo-300 dark:bg-indigo-950/50 dark:ring-indigo-700'
                    : 'bg-slate-50 ring-slate-200/80 dark:bg-slate-900/60 dark:ring-slate-800'
                }`}
              >
                <span className="text-xl leading-none">{char.emoji}</span>
                <div className="min-w-0">
                  <p className="max-w-[90px] truncate text-xs font-extrabold text-slate-900 dark:text-white">
                    {p.name}
                  </p>
                  <p className="font-mono-tabular text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    {p.score} pts
                    {p.falseStart
                      ? ' · Early!'
                      : p.roundTimeMs !== null
                        ? ` · ${p.roundTimeMs}ms`
                        : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Arena + Power-ups Grid */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Central Arena Stage */}
        <section className="relative flex min-h-[430px] flex-col items-center justify-between overflow-hidden rounded-3xl bg-slate-900 p-6 text-white shadow-sm ring-1 ring-slate-800 lg:col-span-8">
          {/* Backdrop Art with Dark Scrim */}
          <img
            src={STAGE_BANNER}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/65 to-slate-950/85"
          />

          {/* Decoy Flash Overlay */}
          {showDecoyFlash && room.phase === 'COUNTDOWN' && (
            <div className="animate-shout-pop absolute inset-0 z-20 flex flex-col items-center justify-center bg-amber-400/95 p-6 text-center text-slate-950">
              <span className="text-6xl">🍌</span>
              <p className="font-display mt-2 text-5xl">OH OH? NOPE!</p>
              <p className="mt-1 text-sm font-extrabold">
                Opponent Fake-Out! Do not tap!
              </p>
            </div>
          )}

          {/* Top Arena Status Line */}
          <div className="relative z-10 flex w-full items-center justify-between text-xs font-bold text-slate-300">
            <span>
              {room.phase === 'COUNTDOWN'
                ? 'Waiting for signal...'
                : room.phase === 'SHOUT'
                  ? 'SIGNAL LIVE — REACT NOW!'
                  : room.phase === 'ROUND_RESULT'
                    ? `Round ${room.round} Complete`
                    : 'Final Standings'}
            </span>
            <span>
              {me?.shieldActive ? 'Shield Armed' : me?.doubleActive ? '2x Active' : 'Press Space or Tap'}
            </span>
          </div>

          {/* Phase Core */}
          <div className="relative z-10 my-auto flex w-full flex-col items-center justify-center py-4 text-center">
            {room.phase === 'COUNTDOWN' && (
              <div className="flex flex-col items-center gap-5">
                {/* Distraction Stage */}
                <div className="flex h-20 items-center justify-center">
                  {room.distraction === 'chicken_dance' && (
                    <span className="animate-chicken-dance text-6xl" aria-hidden="true">
                      🐔
                    </span>
                  )}
                  {room.distraction === 'flying_banana' && (
                    <span className="animate-fly-banana text-5xl" aria-hidden="true">
                      🍌
                    </span>
                  )}
                  {room.distraction === 'silly_robot' && (
                    <span className="animate-robot-march text-6xl" aria-hidden="true">
                      🤖
                    </span>
                  )}
                  {room.distraction === 'decoy_prompt' && (
                    <p className="font-display text-3xl text-amber-300">
                      {room.distractionPrompt}
                    </p>
                  )}
                </div>

                {/* Countdown Ring */}
                <button
                  type="button"
                  onClick={handleTriggerReaction}
                  disabled={Boolean(me?.falseStart)}
                  className="group relative flex h-48 w-48 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
                >
                  <svg className="h-48 w-48 -rotate-90" viewBox="0 0 200 200">
                    <circle
                      cx="100"
                      cy="100"
                      r="86"
                      fill="rgba(15,23,42,0.75)"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="86"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                    <span className="font-display text-4xl text-white">
                      {me?.falseStart ? 'OUT!' : 'HOLD...'}
                    </span>
                    <span className="mt-1 text-xs font-bold text-amber-200">
                      {me?.falseStart
                        ? 'False start penalty'
                        : room.distractionPrompt ?? 'Wait for the squawk!'}
                    </span>
                  </div>
                </button>
              </div>
            )}

            {room.phase === 'SHOUT' && (
              <div className="animate-shout-pop flex flex-col items-center gap-5">
                <p className="font-display text-4xl text-amber-300 sm:text-5xl">
                  SHOUT &ldquo;OH OH!&rdquo;
                </p>

                <button
                  type="button"
                  onClick={handleTriggerReaction}
                  disabled={Boolean(me?.falseStart || typeof me?.roundTimeMs === 'number')}
                  className={`animate-pulse-ring flex h-48 w-48 flex-col items-center justify-center rounded-full border-4 border-white/80 shadow-xl transition active:scale-90 ${
                    me?.falseStart
                      ? 'cursor-not-allowed bg-slate-700 opacity-60'
                      : typeof me?.roundTimeMs === 'number'
                        ? 'bg-emerald-600'
                        : 'bg-[#E53E3E] hover:bg-[#DC2626]'
                  }`}
                >
                  <Volume2 className="h-10 w-10 text-white" />
                  <span className="font-display mt-1 text-4xl text-white">
                    {me?.falseStart
                      ? 'TOO EARLY'
                      : typeof me?.roundTimeMs === 'number'
                        ? `${me.roundTimeMs} ms`
                        : 'OH OH!'}
                  </span>
                  <span className="mt-0.5 text-xs font-bold text-white/90">
                    {typeof me?.roundTimeMs === 'number'
                      ? 'Locked in!'
                      : voiceAllowed
                        ? 'Shout or Tap!'
                        : 'Tap or Space!'}
                  </span>
                </button>
              </div>
            )}

            {room.phase === 'ROUND_RESULT' && (
              <div className="w-full max-w-md space-y-4">
                <div>
                  <h2 className="font-display text-4xl text-amber-300">
                    {room.roundWinnerId === playerId
                      ? 'You Won the Round!'
                      : room.roundWinnerId
                        ? `${room.players.find((p) => p.id === room.roundWinnerId)?.name} Takes It!`
                        : 'No Winner This Round'}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-slate-200">
                    {room.lastCommentary}
                  </p>
                </div>

                <div className="space-y-2 text-left">
                  {roundRanked.map((p, idx) => {
                    const char = getCharacter(p.avatarId);
                    const isWinner = p.id === room.roundWinnerId;
                    const isLoser = p.id === room.roundLoserId && !isWinner;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl px-4 py-2.5 ${
                          isWinner
                            ? 'bg-emerald-600/35 ring-1 ring-emerald-400'
                            : isLoser
                              ? 'bg-rose-600/30 ring-1 ring-rose-400'
                              : 'bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular w-5 text-sm font-bold text-slate-300">
                            {idx + 1}.
                          </span>
                          <span className="text-xl">{char.emoji}</span>
                          <div>
                            <p className="text-sm font-extrabold text-white">
                              {p.name}
                            </p>
                            {isLoser && (
                              <p className="text-[11px] font-bold text-rose-200">
                                Chicken of the Round
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono-tabular text-sm font-bold text-amber-300">
                          {p.falseStart
                            ? 'False Start'
                            : p.roundTimeMs !== null
                              ? `${p.roundTimeMs} ms`
                              : 'Timed Out'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {isHost ? (
                  <button
                    type="button"
                    onClick={onNextRound}
                    className="mt-2 inline-flex h-12 items-center justify-center whitespace-nowrap rounded-2xl bg-amber-400 px-8 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 active:scale-95"
                  >
                    Start Round {room.round + 1}
                  </button>
                ) : (
                  <p className="text-xs font-bold text-slate-300">
                    Waiting for host to start the next round...
                  </p>
                )}
              </div>
            )}

            {room.phase === 'MATCH_OVER' && (
              <div className="w-full max-w-md space-y-4">
                <Trophy className="mx-auto h-12 w-12 text-amber-400" />
                <div>
                  <h2 className="font-display text-4xl text-white">
                    {sortedStandings[0]?.id === playerId
                      ? 'Champion of the Coop!'
                      : `${sortedStandings[0]?.name} Wins!`}
                  </h2>
                  <p className="mt-1 text-sm font-bold text-slate-300">
                    Final Match Standings
                  </p>
                </div>

                <div className="space-y-2 text-left">
                  {sortedStandings.map((p, idx) => {
                    const char = getCharacter(p.avatarId);
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl px-4 py-3 ${
                          idx === 0
                            ? 'bg-amber-400/25 ring-1 ring-amber-300'
                            : 'bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono-tabular text-sm font-bold text-amber-300">
                            #{idx + 1}
                          </span>
                          <span className="text-2xl">{char.emoji}</span>
                          <span className="text-sm font-extrabold text-white">
                            {p.name}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-base font-extrabold text-white">
                          {p.score} pts
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {isHost && (
                    <button
                      type="button"
                      onClick={onPlayAgain}
                      className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-2xl bg-[#E53E3E] px-6 text-sm font-extrabold text-white transition hover:bg-[#C53030] active:scale-95"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Play Again</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onLeaveRoom}
                    className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-2xl bg-white/15 px-6 text-sm font-extrabold text-white transition hover:bg-white/25"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Exit to Home</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Live Voice Meter Footer */}
          <div className="relative z-10 flex w-full flex-col gap-2 rounded-2xl bg-slate-950/75 p-3 ring-1 ring-white/10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={!voiceAllowed}
                onClick={() => void toggleMic()}
                className={`flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                  !voiceAllowed
                    ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                    : micActive
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-white text-slate-900 hover:bg-slate-200'
                }`}
              >
                {micActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                <span>
                  {!voiceAllowed
                    ? 'Tap-Only Room'
                    : micActive
                      ? 'Voice Trigger On'
                      : 'Enable Voice Mic'}
                </span>
              </button>
              <span className="text-xs font-bold text-slate-300">
                {micError
                  ? micError
                  : micActive
                    ? `Threshold ${settings.micSensitivity}%`
                    : 'Spacebar or Tap also works'}
              </span>
            </div>

            <div className="flex items-center gap-2 sm:w-44">
              <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-75 ${
                    micLevel >= settings.micSensitivity ? 'bg-[#E53E3E]' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${micLevel}%` }}
                />
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-0.5 bg-white"
                  style={{ left: `${settings.micSensitivity}%` }}
                />
              </div>
              <span className="font-mono-tabular w-9 text-right text-[11px] font-bold text-slate-300">
                {micLevel}%
              </span>
            </div>
          </div>
        </section>

        {/* Right Column: Tactical Power-Ups & Round Log */}
        <aside className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 lg:col-span-4">
          <div>
            <h2 className="font-display text-2xl text-slate-900 dark:text-white">
              Party Power-Ups
            </h2>
            <p className="mt-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">
              One use each per match · Activate during Countdown or Shout
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {POWER_UPS.map((pu) => {
                const used = me?.usedPowerUps.includes(pu.type) ?? false;
                const canUse =
                  !used &&
                  (room.phase === 'COUNTDOWN' || room.phase === 'SHOUT') &&
                  !me?.falseStart;

                return (
                  <button
                    key={pu.type}
                    type="button"
                    disabled={!canUse}
                    onClick={() => handleUsePowerUp(pu.type)}
                    className={`flex min-h-[84px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition active:scale-95 ${
                      used
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-45 dark:border-slate-800 dark:bg-slate-900'
                        : canUse
                          ? 'border-indigo-200 bg-indigo-50/70 hover:border-indigo-400 hover:bg-indigo-100/80 dark:border-indigo-800 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50'
                          : 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-65 dark:border-slate-800 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between text-indigo-600 dark:text-indigo-400">
                      {renderPowerUpIcon(pu.type)}
                      <span className="text-[10px] font-extrabold uppercase text-slate-500 dark:text-slate-400">
                        {used ? 'Used' : 'Ready'}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {pu.name}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {pu.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:ring-slate-800">
            <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
              Latest Play-by-Play
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {room.lastCommentary}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
