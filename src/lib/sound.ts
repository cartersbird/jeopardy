import type { LiveSessionState, SoundCue } from '../types/game';

interface MusicNote {
  freq: number;
  beats: number;
  bassFreq?: number;
}

const BEAT_SECONDS = 0.48; // ~125 BPM classic Jeopardy Think! cadence

// 8-bar F-major Think! theme melody (32 beats total, looping cleanly)
const THINK_MELODY: MusicNote[] = [
  // Bar 1
  { freq: 523.25, beats: 1, bassFreq: 174.61 }, // C5 + F3
  { freq: 698.46, beats: 1 }, // F5
  { freq: 523.25, beats: 1, bassFreq: 130.81 }, // C5 + C3
  { freq: 349.23, beats: 1 }, // F4
  // Bar 2
  { freq: 523.25, beats: 1, bassFreq: 174.61 }, // C5 + F3
  { freq: 698.46, beats: 1 }, // F5
  { freq: 523.25, beats: 2, bassFreq: 130.81 }, // C5 + C3
  // Bar 3
  { freq: 523.25, beats: 1, bassFreq: 174.61 }, // C5 + F3
  { freq: 698.46, beats: 1 }, // F5
  { freq: 523.25, beats: 1, bassFreq: 130.81 }, // C5 + C3
  { freq: 698.46, beats: 1 }, // F5
  // Bar 4
  { freq: 880.0, beats: 1.5, bassFreq: 146.83 }, // A5 + D3
  { freq: 783.99, beats: 0.5 }, // G5
  { freq: 698.46, beats: 0.5, bassFreq: 130.81 }, // F5 + C3
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 554.37, beats: 0.5 }, // C#5
  // Bar 5
  { freq: 523.25, beats: 1, bassFreq: 174.61 }, // C5 + F3
  { freq: 698.46, beats: 1 }, // F5
  { freq: 523.25, beats: 1, bassFreq: 130.81 }, // C5 + C3
  { freq: 349.23, beats: 1 }, // F4
  // Bar 6
  { freq: 523.25, beats: 1, bassFreq: 174.61 }, // C5 + F3
  { freq: 698.46, beats: 1 }, // F5
  { freq: 523.25, beats: 2, bassFreq: 130.81 }, // C5 + C3
  // Bar 7
  { freq: 698.46, beats: 1.5, bassFreq: 116.54 }, // F5 + Bb2
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 523.25, beats: 1, bassFreq: 130.81 }, // C5 + C3
  { freq: 466.16, beats: 1 }, // Bb4
  // Bar 8
  { freq: 440.0, beats: 1, bassFreq: 130.81 }, // A4 + C3
  { freq: 392.0, beats: 1 }, // G4
  { freq: 349.23, beats: 2, bassFreq: 174.61 }, // F4 + F3
];

export function shouldPlayThinkMusic(state: LiveSessionState): boolean {
  return Boolean(
    state.activeClue &&
      state.dailyDoubleRevealed &&
      !state.answerRevealed &&
      state.timerRunning &&
      state.timerRemaining > 0
  );
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private muted = false;
  private volume = 0.7;

  private musicPlaying = false;
  private musicTimerId: number | null = null;
  private nextNoteTime = 0;
  private noteIndex = 0;
  private activeMusicNodes: Set<OscillatorNode> = new Set();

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

  private ensureMusicGain(ctx: AudioContext): GainNode {
    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      this.musicGain.connect(ctx.destination);
    }
    const target = this.muted ? 0.0001 : Math.max(0.0001, this.volume);
    this.musicGain.gain.setValueAtTime(target, ctx.currentTime);
    return this.musicGain;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.musicGain) {
      const target = muted ? 0.0001 : Math.max(0.0001, this.volume);
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.ctx && this.musicGain && !this.muted) {
      this.musicGain.gain.setTargetAtTime(
        Math.max(0.0001, this.volume),
        this.ctx.currentTime,
        0.02
      );
    }
  }

  public unlock(): void {
    this.getContext();
  }

  public isThinkMusicPlaying(): boolean {
    return this.musicPlaying;
  }

  private scheduleMusicNote(ctx: AudioContext, master: GainNode, note: MusicNote, when: number): void {
    const noteDur = note.beats * BEAT_SECONDS;

    // Warm marimba-like lead (triangle + subtle octave sine harmonic)
    const lead = ctx.createOscillator();
    const leadGain = ctx.createGain();
    lead.type = 'triangle';
    lead.frequency.setValueAtTime(note.freq, when);

    leadGain.gain.setValueAtTime(0.0001, when);
    leadGain.gain.linearRampToValueAtTime(0.22, when + 0.015);
    leadGain.gain.exponentialRampToValueAtTime(0.06, when + noteDur * 0.72);
    leadGain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.08, noteDur - 0.03));

    lead.connect(leadGain);
    leadGain.connect(master);
    lead.start(when);
    lead.stop(when + noteDur);
    this.activeMusicNodes.add(lead);
    lead.onended = () => {
      this.activeMusicNodes.delete(lead);
    };

    // Soft walking bass on downbeats
    if (note.bassFreq) {
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = 'sine';
      bass.frequency.setValueAtTime(note.bassFreq, when);

      const bassDur = BEAT_SECONDS * 1.65;
      bassGain.gain.setValueAtTime(0.0001, when);
      bassGain.gain.linearRampToValueAtTime(0.16, when + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, when + bassDur);

      bass.connect(bassGain);
      bassGain.connect(master);
      bass.start(when);
      bass.stop(when + bassDur + 0.02);
      this.activeMusicNodes.add(bass);
      bass.onended = () => {
        this.activeMusicNodes.delete(bass);
      };
    }

    // Subtle crisp rhythmic woodblock pulse on each note onset
    const tick = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tick.type = 'sine';
    tick.frequency.setValueAtTime(1180, when);
    tickGain.gain.setValueAtTime(0.0001, when);
    tickGain.gain.linearRampToValueAtTime(0.035, when + 0.005);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.038);

    tick.connect(tickGain);
    tickGain.connect(master);
    tick.start(when);
    tick.stop(when + 0.045);
    this.activeMusicNodes.add(tick);
    tick.onended = () => {
      this.activeMusicNodes.delete(tick);
    };
  }

  private pumpThinkMusic = (): void => {
    if (!this.musicPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const master = this.ensureMusicGain(ctx);
    const lookaheadHorizon = ctx.currentTime + 0.25;

    while (this.nextNoteTime < lookaheadHorizon) {
      const note = THINK_MELODY[this.noteIndex];
      this.scheduleMusicNote(ctx, master, note, this.nextNoteTime);
      this.nextNoteTime += note.beats * BEAT_SECONDS;
      this.noteIndex = (this.noteIndex + 1) % THINK_MELODY.length;
    }
  };

  public startThinkMusic(): void {
    if (this.musicPlaying || this.muted || this.volume <= 0) return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.ensureMusicGain(ctx);
    this.musicPlaying = true;
    this.noteIndex = 0;
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.pumpThinkMusic();
    this.musicTimerId = window.setInterval(this.pumpThinkMusic, 80);
  }

  public stopThinkMusic(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    this.musicPlaying = false;

    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setTargetAtTime(0.0001, now, 0.015);
    }

    for (const node of this.activeMusicNodes) {
      try {
        node.stop();
      } catch {
        // Ignore already-stopped oscillators
      }
    }
    this.activeMusicNodes.clear();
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
