import type { SoundscapeId } from '../types/domain';

const SOUNDTRACKS: Record<SoundscapeId, string> = {
  sound_cosmic: 'where-the-mind-settles.mp3',
  sound_drops: 'the-forgotten-deep.mp3',
  sound_resonance: 'where-the-tropics-breathe.mp3',
};

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private track: HTMLAudioElement | null = null;
  private volume = 35;

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(100, Math.round(value)));
    if (this.master) this.master.gain.setTargetAtTime((this.volume / 100) * 0.62, this.ctx?.currentTime ?? 0, 0.04);
    if (this.track) this.track.volume = this.volume / 100;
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
    const track = this.track;
    this.track = null;
    track?.pause();
  }

  public start(id: SoundscapeId, onError: (error: unknown) => void): void {
    this.stop();
    let track: HTMLAudioElement;
    try {
      track = new Audio(new URL(`audio/${SOUNDTRACKS[id]}`, document.baseURI).href);
      track.loop = true;
      track.preload = 'auto';
      track.volume = this.volume / 100;
    } catch (error) {
      onError(error);
      return;
    }

    this.track = track;
    const reportError = (error: unknown) => {
      if (this.track !== track) return;
      this.track = null;
      track.pause();
      onError(error);
    };
    track.addEventListener('error', () => {
      reportError(track.error ?? new Error('Could not load the selected soundtrack'));
    }, { once: true });

    try {
      void track.play().catch(reportError);
    } catch (error) {
      reportError(error);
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
