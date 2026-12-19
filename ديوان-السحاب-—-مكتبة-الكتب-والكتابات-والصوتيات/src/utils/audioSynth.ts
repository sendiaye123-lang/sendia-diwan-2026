/**
 * Lightweight Web Audio synthesizer for previewing sample library audio items
 * when no external direct MP3 stream is attached. Produces a calm, subtle
 * acoustic/ambient cadence rather than silence or broken audio elements.
 */
export class CalmAudioPreviewEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private playing = false;
  private volume = 0.35;
  private tone: 'oud' | 'ambient' | 'lecture' = 'lecture';

  private readonly scales: Record<'oud' | 'ambient' | 'lecture', number[]> = {
    // Hijaz-inspired warm acoustic intervals
    oud: [220, 233.08, 277.18, 293.66, 329.63, 349.23, 293.66, 220],
    ambient: [196, 246.94, 293.66, 329.63, 392, 329.63, 293.66, 246.94],
    lecture: [174.61, 220, 261.63, 293.66, 261.63, 220, 196, 174.61],
  };

  start(tone: 'oud' | 'ambient' | 'lecture' = 'lecture', volume = 0.35) {
    this.tone = tone;
    this.volume = volume;
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.volume * 0.22;
      this.gainNode.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (this.playing) return;
    this.playing = true;
    this.triggerNote();
    this.timerId = window.setInterval(() => {
      this.triggerNote();
    }, 1450);
  }

  private triggerNote() {
    if (!this.ctx || !this.gainNode || !this.playing) return;
    const notes = this.scales[this.tone];
    const freq = notes[this.step % notes.length];
    this.step += 1;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = this.tone === 'oud' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.01, this.volume * 0.25), now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    osc.connect(env);
    env.connect(this.gainNode);

    osc.start(now);
    osc.stop(now + 1.4);
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(this.volume * 0.22, this.ctx.currentTime, 0.05);
    }
  }

  stop() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  dispose() {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.gainNode = null;
    }
  }
}
