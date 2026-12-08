class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean): void {
    this.enabled = val;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainVal = 0.14,
    endFreq?: number
  ): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  public playTick(): void {
    this.playTone(540, 0.06, 'triangle', 0.08, 420);
  }

  public playShoutCue(): void {
    if (!this.enabled) return;
    // Playful two-note party horn / chicken squawk
    this.playTone(460, 0.12, 'sawtooth', 0.14, 680);
    setTimeout(() => this.playTone(720, 0.22, 'triangle', 0.16, 880), 90);
  }

  public playTapAck(): void {
    this.playTone(620, 0.09, 'sine', 0.14, 920);
  }

  public playFalseStart(): void {
    this.playTone(260, 0.18, 'sawtooth', 0.14, 150);
    setTimeout(() => this.playTone(170, 0.25, 'sawtooth', 0.12, 110), 140);
  }

  public playRoundWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.16, 'triangle', 0.14), idx * 75);
    });
  }

  public playPowerUp(): void {
    this.playTone(480, 0.08, 'sine', 0.12, 760);
    setTimeout(() => this.playTone(780, 0.12, 'sine', 0.12, 1080), 70);
  }
}

export const soundEngine = new SoundEngine();

export interface VoiceMonitorHandle {
  stop: () => void;
}

export async function startMicMonitor(
  onLevel: (level: number) => void,
  onError: (message: string) => void
): Promise<VoiceMonitorHandle | null> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    onError('Microphone capture is not supported in this browser. Use Tap or Spacebar!');
    return null;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.35;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let rafId = 0;
    let active = true;

    const tick = () => {
      if (!active) return;
      analyser.getByteTimeDomainData(dataArray);
      let sumSquares = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / dataArray.length);
      const scaled = Math.min(100, Math.round(rms * 280));
      onLevel(scaled);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return {
      stop: () => {
        active = false;
        cancelAnimationFrame(rafId);
        stream.getTracks().forEach((t) => t.stop());
        void audioCtx.close();
      },
    };
  } catch {
    onError('Mic permission declined or unavailable. Tap or press Spacebar to play!');
    return null;
  }
}
