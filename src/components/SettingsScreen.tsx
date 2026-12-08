import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Moon, RotateCcw, Sun, Volume2 } from 'lucide-react';
import type { AppSettings } from '../types/game';
import { startMicMonitor, type VoiceMonitorHandle } from '../utils/audio';

interface SettingsScreenProps {
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  onResetAllData: () => void;
}

export function SettingsScreen({
  settings,
  onChangeSettings,
  onResetAllData,
}: SettingsScreenProps) {
  const [testingMic, setTestingMic] = useState(false);
  const [testLevel, setTestLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const micRef = useRef<VoiceMonitorHandle | null>(null);

  useEffect(() => {
    return () => {
      micRef.current?.stop();
    };
  }, []);

  const toggleMicTest = async () => {
    if (testingMic) {
      micRef.current?.stop();
      micRef.current = null;
      setTestingMic(false);
      setTestLevel(0);
      return;
    }

    setMicError(null);
    const handle = await startMicMonitor(
      (lvl) => setTestLevel(lvl),
      (err) => {
        setMicError(err);
        setTestingMic(false);
      }
    );
    if (handle) {
      micRef.current = handle;
      setTestingMic(true);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <div className="space-y-6 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80 dark:bg-[#1E2238] dark:ring-slate-800 sm:p-8">
        <div>
          <h1 className="font-display text-3xl text-slate-900 dark:text-white">
            Settings &amp; Calibration
          </h1>
          <p className="mt-0.5 text-sm font-semibold text-slate-600 dark:text-slate-400">
            Tune audio, theme, and voice shout sensitivity
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {/* Dark Mode */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-amber-300">
                {settings.darkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Dark Theme
                </p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Switch between bright party daylight and midnight lounge
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.darkMode}
              onClick={() =>
                onChangeSettings({ ...settings, darkMode: !settings.darkMode })
              }
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                settings.darkMode ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.darkMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Sound Effects */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Volume2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Sound Effects
                </p>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Synthesized countdown ticks, party horns, and win chimes
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() =>
                onChangeSettings({ ...settings, soundEnabled: !settings.soundEnabled })
              }
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                settings.soundEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Voice Detection */}
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  <Mic className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Voice Shout Detection
                  </p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Shout &ldquo;OH OH!&rdquo; into your mic to trigger reactions hands-free
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.voiceEnabled}
                onClick={() =>
                  onChangeSettings({ ...settings, voiceEnabled: !settings.voiceEnabled })
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  settings.voiceEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.voiceEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Mic Sensitivity Calibration */}
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:ring-slate-800">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>Shout Trigger Threshold</span>
                <span className="font-mono-tabular">{settings.micSensitivity}%</span>
              </div>
              <input
                type="range"
                min={15}
                max={85}
                value={settings.micSensitivity}
                onChange={(e) =>
                  onChangeSettings({
                    ...settings,
                    micSensitivity: Number(e.target.value),
                  })
                }
                className="mt-2 w-full accent-indigo-600"
              />

              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => void toggleMicTest()}
                  className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    testingMic
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900'
                  }`}
                >
                  {testingMic ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  <span>{testingMic ? 'Stop Mic Test' : 'Test Microphone'}</span>
                </button>

                <div className="flex flex-1 items-center gap-2">
                  <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full transition-all duration-75 ${
                        testLevel >= settings.micSensitivity
                          ? 'bg-[#E53E3E]'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${testLevel}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white"
                      style={{ left: `${settings.micSensitivity}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular w-10 text-right text-xs font-bold text-slate-600 dark:text-slate-400">
                    {testLevel}%
                  </span>
                </div>
              </div>

              {micError && (
                <p className="mt-2 text-xs font-bold text-rose-600 dark:text-rose-400">
                  {micError}
                </p>
              )}
            </div>
          </div>

          {/* Reduced Motion */}
          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Reduced Motion
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Disable confetti bursts and bouncing mascot animations
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reducedMotion}
              onClick={() =>
                onChangeSettings({ ...settings, reducedMotion: !settings.reducedMotion })
              }
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                settings.reducedMotion ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.reducedMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Reset Local Progress */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 dark:bg-slate-900/60 dark:ring-slate-800 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              Reset Local Profile &amp; Unlocks
            </p>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Clears XP, personal bests, and equipped mascot on this browser
            </p>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-50 dark:bg-slate-800 dark:text-rose-400 dark:ring-rose-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] whitespace-nowrap rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] whitespace-nowrap rounded-xl bg-slate-200 px-3 py-2 text-xs font-bold text-slate-800 dark:bg-slate-700 dark:text-slate-100"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
