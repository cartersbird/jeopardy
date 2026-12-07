import type { SoundCue } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.7;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
  }

  public unlock(): void {
    this.getContext();
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainScale = 0.3,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx || this.muted || this.volume <= 0) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    const peak = Math.max(0.001, this.volume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(cue: SoundCue): void {
    if (this.muted || this.volume <= 0) return;
    switch (cue) {
      case 'boardFill': {
        const notes = [392, 493.88, 587.33, 783.99, 987.77];
        notes.forEach((n, idx) => {
          this.playTone(n, idx * 0.065, 0.16, 'triangle', 0.24);
        });
        break;
      }
      case 'clueSelect': {
        this.playTone(523.25, 0, 0.1, 'sine', 0.22);
        this.playTone(783.99, 0.06, 0.14, 'sine', 0.22);
        break;
      }
      case 'correct': {
        this.playTone(523.25, 0, 0.14, 'triangle', 0.28);
        this.playTone(659.25, 0.08, 0.16, 'triangle', 0.28);
        this.playTone(783.99, 0.16, 0.28, 'triangle', 0.32);
        break;
      }
      case 'wrong': {
        this.playTone(145, 0, 0.36, 'sawtooth', 0.22, 118);
        this.playTone(109, 0, 0.36, 'square', 0.1, 90);
        break;
      }
      case 'timerTick': {
        this.playTone(880, 0, 0.045, 'sine', 0.14);
        break;
      }
      case 'timesUp': {
        this.playTone(440, 0, 0.12, 'square', 0.18);
        this.playTone(440, 0.18, 0.12, 'square', 0.18);
        this.playTone(440, 0.36, 0.14, 'square', 0.2);
        break;
      }
      case 'dailyDouble': {
        this.playTone(392, 0, 0.12, 'sawtooth', 0.2);
        this.playTone(523.25, 0.1, 0.12, 'sawtooth', 0.22);
        this.playTone(659.25, 0.2, 0.14, 'sawtooth', 0.24);
        this.playTone(783.99, 0.32, 0.35, 'triangle', 0.3, 1046.5);
        break;
      }
    }
  }
}

export const soundEngine = new SoundEngine();
