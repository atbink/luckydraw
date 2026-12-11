/**
 * Dramatic Web Audio API synthesizer for Stage Display sound effects.
 * Zero external MP3 dependencies; works offline and respects mute state.
 */

class StageAudioEngine {
  private ctx: AudioContext | null = null;
  private spinTimer: number | null = null;
  private muted = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpinLoop();
    } else {
      this.ensureContext();
    }
  }

  public isMuted() {
    return this.muted;
  }

  /** Warm golden bell chime for Prize Intro */
  public playPrizeIntro() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 1.25);
    });
  }

  /** Rhythmic dramatic drumroll + suspense tick loop during Drawing */
  public startSpinLoop() {
    this.stopSpinLoop();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    let step = 0;
    const triggerTick = () => {
      if (this.muted) return;
      const c = this.ensureContext();
      if (!c) return;
      const now = c.currentTime;

      // Crisp metallic roulette click
      const clickOsc = c.createOscillator();
      const clickGain = c.createGain();
      clickOsc.type = "sine";
      const pitch = 680 + (step % 4) * 65;
      clickOsc.frequency.setValueAtTime(pitch, now);
      clickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.045);

      clickGain.gain.setValueAtTime(0.11, now);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      clickOsc.connect(clickGain);
      clickGain.connect(c.destination);
      clickOsc.start(now);
      clickOsc.stop(now + 0.06);

      // Deep timpani-like tension thump every 4th tick
      if (step % 4 === 0) {
        const subOsc = c.createOscillator();
        const subGain = c.createGain();
        subOsc.type = "triangle";
        subOsc.frequency.setValueAtTime(92, now);
        subOsc.frequency.exponentialRampToValueAtTime(48, now + 0.18);

        subGain.gain.setValueAtTime(0.18, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        subOsc.connect(subGain);
        subGain.connect(c.destination);
        subOsc.start(now);
        subOsc.stop(now + 0.22);
      }

      step += 1;
    };

    triggerTick();
    this.spinTimer = window.setInterval(triggerTick, 115);
  }

  public stopSpinLoop() {
    if (this.spinTimer !== null) {
      clearInterval(this.spinTimer);
      this.spinTimer = null;
    }
  }

  /** Dramatic gala impact + golden brass/chime fanfare on Winner Reveal */
  public playWinnerFanfare() {
    this.stopSpinLoop();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Deep cinematic bass/timpani impact
    const impact = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impact.type = "sine";
    impact.frequency.setValueAtTime(130, now);
    impact.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    impactGain.gain.setValueAtTime(0.35, now);
    impactGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    impact.connect(impactGain);
    impactGain.connect(ctx.destination);
    impact.start(now);
    impact.stop(now + 0.9);

    // 2. Shimmering noise burst (cymbal/confetti whoosh)
    const bufferSize = ctx.sampleRate * 0.9;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(3200, now);
    filter.Q.setValueAtTime(1.2, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.09, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 3. Triumphant golden chord arpeggio (C4 + G4 + C5 + E5 + G5 + C6)
    const chord = [
      { freq: 261.63, delay: 0, type: "sawtooth" as OscillatorType, peak: 0.08, dur: 2.2 },
      { freq: 392.0, delay: 0.05, type: "sawtooth" as OscillatorType, peak: 0.08, dur: 2.2 },
      { freq: 523.25, delay: 0.1, type: "triangle" as OscillatorType, peak: 0.14, dur: 2.3 },
      { freq: 659.25, delay: 0.16, type: "triangle" as OscillatorType, peak: 0.14, dur: 2.3 },
      { freq: 783.99, delay: 0.22, type: "triangle" as OscillatorType, peak: 0.15, dur: 2.4 },
      { freq: 1046.5, delay: 0.3, type: "sine" as OscillatorType, peak: 0.16, dur: 2.6 },
    ];

    chord.forEach((n) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(2600, now + n.delay);

      const gain = ctx.createGain();
      osc.type = n.type;
      osc.frequency.setValueAtTime(n.freq, now + n.delay);

      gain.gain.setValueAtTime(0.0001, now + n.delay);
      gain.gain.exponentialRampToValueAtTime(n.peak, now + n.delay + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.dur);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.delay);
      osc.stop(now + n.delay + n.dur + 0.05);
    });
  }
}

export const stageAudio = new StageAudioEngine();
