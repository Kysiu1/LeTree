import type { SoundscapeId } from '../types/domain';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private nodes: AudioNode[] = [];
  private interval: number | null = null;
  private playing = false;
  private volume = 35;

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(100, Math.round(value)));
    if (this.master) this.master.gain.setTargetAtTime((this.volume / 100) * 0.62, this.ctx?.currentTime ?? 0, 0.04);
  }

  private ensure(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = (this.volume / 100) * 0.62;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public stop(): void {
    try {
      if (this.interval !== null) {
        window.clearInterval(this.interval);
        this.interval = null;
      }
      for (const n of this.nodes) {
        try {
          if ('stop' in n && typeof (n as OscillatorNode).stop === 'function') {
            (n as OscillatorNode).stop();
          }
          n.disconnect();
        } catch {
          // Node may already be stopped
        }
      }
      this.nodes = [];
      this.playing = false;
    } catch {
      // Ignore cleanup errors
    }
  }

  public start(id: SoundscapeId): void {
    this.stop();
    const ctx = this.ensure();
    if (!ctx || !this.master) return;

    try {
      this.playing = true;
      if (id === 'sound_cosmic') {
        const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < data.length; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.95 * b2 + w * 0.048;
          data[i] = (b0 + b1 + b2) * 0.16;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 280;

        const ng = ctx.createGain();
        ng.gain.value = 0.34;

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 110;

        const og = ctx.createGain();
        og.gain.value = 0.08;

        src.connect(flt);
        flt.connect(ng);
        ng.connect(this.master);
        osc.connect(og);
        og.connect(this.master);

        src.start();
        osc.start();
        this.nodes.push(src, flt, ng, osc, og);
      } else if (id === 'sound_drops') {
        const scale = [261.63, 293.66, 329.63, 392, 440, 523.25];
        const chime = () => {
          if (!this.playing || !this.ctx || !this.master) return;
          try {
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'sine';
            o.frequency.value = scale[Math.floor(Math.random() * scale.length)];
            const now = this.ctx.currentTime;
            g.gain.setValueAtTime(0.001, now);
            g.gain.exponentialRampToValueAtTime(0.14, now + 0.08);
            g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
            o.connect(g);
            g.connect(this.master);
            o.start(now);
            o.stop(now + 2.7);
          } catch {
            // Ignore audio scheduling errors
          }
        };
        chime();
        this.interval = window.setInterval(chime, 2600);
      } else {
        const freqs = [98, 147, 196];
        freqs.forEach((f, idx) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.value = f;
          g.gain.value = idx === 0 ? 0.11 : 0.045;
          o.connect(g);
          g.connect(this.master!);
          o.start();
          this.nodes.push(o, g);
        });
      }
    } catch {
      this.stop();
    }
  }

  private chord(freqs: number[], vol: number): void {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    try {
      const now = ctx.currentTime;
      freqs.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.001, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(vol, now + i * 0.07 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.95);
        o.connect(g);
        g.connect(this.master!);
        o.start(now + i * 0.07);
        o.stop(now + i * 0.07 + 1.05);
      });
    } catch {
      // Ignore chord playback errors
    }
  }

  public pulse(): void {
    this.chord([329.63, 440, 587.33, 659.25], 0.14);
  }

  public fruit(): void {
    this.chord([523.25, 659.25, 783.99, 1046.5], 0.18);
  }

  public quest(): void {
    this.chord([392, 493.88, 587.33, 783.99], 0.16);
  }
}

export const audioEngine = new AmbientAudioEngine();
