/**
 * Pure Web Audio API generative ambient soundscape & tactile micro-SFX.
 * Zero external audio files. 100% user-activated and independently mutable.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private enabled = false;

  public isEnabled() {
    return this.enabled;
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.mute();
      return false;
    }
    this.unmute();
    return true;
  }

  public unmute() {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);

      // Warm low-pass filtered ambient drone (55 Hz A1 + 82.4 Hz E2 fifth)
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 210;
      filter.connect(this.masterGain);

      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.16;
      this.droneGain.connect(filter);

      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = "sine";
      this.osc1.frequency.value = 55;
      this.osc1.connect(this.droneGain);
      this.osc1.start();

      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = "triangle";
      this.osc2.frequency.value = 82.41;
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.35;
      this.osc2.connect(subGain);
      subGain.connect(this.droneGain);
      this.osc2.start();
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain?.gain.cancelScheduledValues(now);
    this.masterGain?.gain.linearRampToValueAtTime(0.6, now + 0.8);
    this.enabled = true;
    this.playChime(440);
  }

  public mute() {
    if (!this.ctx || !this.masterGain) {
      this.enabled = false;
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(0.0, now + 0.35);
    this.enabled = false;
  }

  public playChime(freq = 523.25) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.15);
  }
}

export const soundEngine = new SoundEngine();
