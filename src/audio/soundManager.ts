import { ELEMENTS, type ElementId } from '../sim/elements';

/**
 * 100% Procedural Web Audio API Synthesizer (0 KB external audio assets).
 * - Each of the 8 elements has a harmonic pitch so queuing combos forms chords.
 * - Unlocks safely on first user gesture for macOS / iOS Safari compliance.
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.65;

  constructor(initialVolume = 0.65) {
    this.volume = initialVolume;
  }

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume;
    }
  }

  getVolume(): number {
    return this.volume;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.22,
    delay = 0
  ): void {
    if (!this.ctx || !this.masterGain || this.volume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playElementQueue(element: ElementId, isComboMatch: boolean): void {
    const def = ELEMENTS[element];
    this.playTone(def.pitchHz, 0.22, def.tier === 'higher' ? 'sine' : 'triangle', 0.2);
    if (isComboMatch) {
      // Shimmering fifth harmonic indicating a matched Spell/Art!
      this.playTone(def.pitchHz * 1.5, 0.28, 'sine', 0.14, 0.04);
    }
  }

  playCast(isRecipe: boolean): void {
    if (isRecipe) {
      this.playTone(220, 0.28, 'sawtooth', 0.12, 0);
      this.playTone(440, 0.3, 'triangle', 0.18, 0.04);
    } else {
      this.playTone(310, 0.14, 'triangle', 0.12, 0);
    }
  }

  playClear(): void {
    this.playTone(240, 0.12, 'sine', 0.12, 0);
    this.playTone(180, 0.14, 'sine', 0.1, 0.05);
  }

  playPerfectBlock(): void {
    // Crystalline parry bell
    this.playTone(880, 0.35, 'sine', 0.25, 0);
    this.playTone(1318.5, 0.42, 'triangle', 0.18, 0.03);
    this.playTone(1760, 0.45, 'sine', 0.12, 0.06);
  }

  playGuardBreak(): void {
    this.playTone(130, 0.32, 'sawtooth', 0.22, 0);
    this.playTone(95, 0.38, 'square', 0.16, 0.08);
  }

  playDiscoveryFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.38, 'triangle', 0.2, idx * 0.08);
    });
  }

  playJump(): void {
    if (!this.ctx || !this.masterGain || this.volume <= 0.001) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.11);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playHit(isBlocked = false): void {
    if (isBlocked) {
      this.playTone(260, 0.1, 'square', 0.1, 0);
    } else {
      this.playTone(170, 0.09, 'triangle', 0.16, 0);
      this.playTone(340, 0.07, 'sine', 0.09, 0.015);
    }
  }
}
