import type { Sfx } from './types';

/**
 * Every sound is synthesized with Web Audio oscillators and filtered noise:
 * there are no audio files. Browsers only allow audio after a user gesture,
 * so the context is created on the first touch (see `unlock`).
 */
class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;

  /** Call from a pointer/keyboard handler. Safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  private tone(
    freq: number,
    dur: number,
    opts: { type?: OscillatorType; vol?: number; at?: number; to?: number } = {},
  ) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + (opts.at ?? 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = opts.type ?? 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    const vol = opts.vol ?? 0.2;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private noise(dur: number, opts: { vol?: number; from?: number; to?: number; q?: number; at?: number } = {}) {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + (opts.at ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = opts.q ?? 1.2;
    filter.frequency.setValueAtTime(opts.from ?? 800, t0);
    filter.frequency.exponentialRampToValueAtTime(opts.to ?? 800, t0 + dur);
    const gain = this.ctx.createGain();
    const vol = opts.vol ?? 0.2;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  play(sfx: Sfx) {
    if (!this.ctx || this.muted) return;
    const n = sfx.n ?? 1;
    switch (sfx.name) {
      case 'toss': // paper whoosh
        this.noise(0.2, { vol: 0.16, from: 500, to: 2600, q: 0.9 });
        break;
      case 'hit': {
        // stamp + blip that climbs with the streak multiplier
        const base = 440 * Math.pow(1.122, (n - 1) * 2);
        this.noise(0.05, { vol: 0.2, from: 2200, to: 900 });
        this.tone(base, 0.09, { vol: 0.16 });
        this.tone(base * 1.5, 0.14, { vol: 0.16, at: 0.07 });
        break;
      }
      case 'snag': // wiper flick, then the same reward blip
        this.noise(0.09, { vol: 0.18, from: 3200, to: 1200, q: 3 });
        this.tone(660, 0.07, { vol: 0.14, type: 'triangle', at: 0.05, to: 990 });
        this.tone(990, 0.12, { vol: 0.14, at: 0.12 });
        break;
      case 'miss':
        this.tone(170, 0.16, { vol: 0.16, type: 'triangle', to: 90 });
        this.noise(0.1, { vol: 0.07, from: 700, to: 300 });
        break;
      case 'muni': // bus horn, then a falling buzzer
        this.tone(311, 0.34, { vol: 0.14, type: 'sawtooth' });
        this.tone(392, 0.34, { vol: 0.12, type: 'sawtooth' });
        this.tone(220, 0.4, { vol: 0.16, at: 0.36, to: 70 });
        break;
      case 'tow': // fanfare with amber-light chirps
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { vol: 0.16, at: i * 0.09 }));
        this.tone(1568, 0.3, { vol: 0.1, type: 'triangle', at: 0.36 });
        break;
      case 'tick':
        this.tone(880, 0.06, { vol: 0.13 });
        break;
      case 'start':
        [392, 523, 659].forEach((f, i) => this.tone(f, 0.12, { vol: 0.15, at: i * 0.08 }));
        break;
      case 'over':
        [659, 523, 392, 262].forEach((f, i) => this.tone(f, 0.2, { vol: 0.16, type: 'triangle', at: i * 0.14 }));
        break;
      case 'foghorn': // two long low notes rolling in off the bay
        this.tone(98, 1.1, { vol: 0.2, type: 'sawtooth' });
        this.tone(98.6, 1.1, { vol: 0.14, type: 'triangle' });
        this.tone(82, 1.3, { vol: 0.2, type: 'sawtooth', at: 1.0 });
        break;
      case 'honk': // one short blast for each crowd-mode tap
        this.tone(104, 0.42, { vol: 0.22, type: 'sawtooth' });
        this.tone(104.8, 0.42, { vol: 0.14, type: 'triangle' });
        break;
      case 'gust':
        this.noise(0.9, { vol: 0.08, from: 300, to: 1100, q: 0.6 });
        break;
    }
  }
}

export const synth = new Synth();
