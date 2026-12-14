import { SoundEvents } from './engine';

export class RetroAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastCaptureSoundAt = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gain = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playEvents(events: SoundEvents): void {
    if (this.muted || !this.ctx) return;
    if (events.select) {
      this.playTone(540, 0.055, 'square', 0.045, 0, 680);
    }
    if (events.spawn) {
      this.playTone(330, 0.09, 'square', 0.07, 0);
      this.playTone(440, 0.09, 'square', 0.07, 0.07);
      this.playTone(660, 0.16, 'square', 0.08, 0.14);
    }
    if (events.send) {
      this.playTone(420, 0.07, 'triangle', 0.07, 0, 290);
      this.playTone(580, 0.06, 'square', 0.05, 0.04);
    }
    if (events.capture) {
      const now = performance.now();
      if (now - this.lastCaptureSoundAt > 75) {
        this.lastCaptureSoundAt = now;
        const pitch = 480 + (now % 140);
        this.playTone(pitch, 0.045, 'square', 0.035, 0, pitch * 1.15);
      }
    }
    if (events.capital) {
      this.playTone(587.33, 0.1, 'square', 0.08, 0);
      this.playTone(880, 0.18, 'square', 0.09, 0.09);
    }
    if (events.conquest > 0) {
      const boost = Math.min(4, events.conquest - 1);
      const root = 440 * Math.pow(1.06, boost);
      this.playTone(root, 0.09, 'square', 0.075, 0);
      this.playTone(root * 1.25, 0.09, 'square', 0.075, 0.08);
      this.playTone(root * 1.5, 0.11, 'square', 0.08, 0.16);
      this.playTone(root * 2, 0.22, 'square', 0.085, 0.24);
      if (events.conquest >= 2) {
        this.playTone(root * 2.5, 0.25, 'triangle', 0.065, 0.32);
      }
    }
    if (events.allyAccept) {
      this.playTone(392, 0.08, 'triangle', 0.08, 0);
      this.playTone(493.88, 0.08, 'triangle', 0.08, 0.07);
      this.playTone(587.33, 0.16, 'triangle', 0.09, 0.14);
    }
    if (events.help) {
      this.playTone(349.23, 0.07, 'sawtooth', 0.06, 0);
      this.playTone(523.25, 0.14, 'square', 0.07, 0.07);
    }
    if (events.refusal) {
      this.playTone(190, 0.11, 'sawtooth', 0.065, 0, 140);
      this.playTone(150, 0.13, 'sawtooth', 0.065, 0.09, 110);
    }
    if (events.defeat) {
      this.playTone(330, 0.16, 'sawtooth', 0.08, 0);
      this.playTone(293.66, 0.16, 'sawtooth', 0.08, 0.16);
      this.playTone(246.94, 0.18, 'sawtooth', 0.08, 0.32);
      this.playTone(196, 0.38, 'sawtooth', 0.09, 0.5);
    }
    if (events.victory) {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.playTone(f, idx === notes.length - 1 ? 0.42 : 0.11, 'square', 0.085, idx * 0.11);
      });
    }
  }
}
