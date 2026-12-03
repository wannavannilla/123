class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private rainBuffer: AudioBuffer | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainLowpass: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainActive = false;
  private rainStopTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
      this.setRainAmbience(false);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep() {
    const pitch = 135 + Math.random() * 25;
    this.playTone(pitch, 0.045, 'triangle', 0.035, 0, pitch * 0.72);
  }

  public playClick() {
    this.playTone(540, 0.06, 'square', 0.035, 0, 720);
  }

  public playDialogueBlip() {
    const pitch = 290 + Math.random() * 55;
    this.playTone(pitch, 0.035, 'triangle', 0.025, 0, pitch * 1.08);
  }

  public playLampSwitch(on: boolean) {
    if (on) {
      this.playTone(620, 0.07, 'sine', 0.06, 0, 880);
    } else {
      this.playTone(520, 0.07, 'sine', 0.05, 0, 340);
    }
  }

  public playFireToggle(lit: boolean) {
    if (lit) {
      this.playTone(220, 0.14, 'triangle', 0.07, 0, 440);
      this.playTone(440, 0.16, 'sine', 0.05, 0.07, 660);
    } else {
      this.playTone(340, 0.18, 'triangle', 0.05, 0, 140);
    }
  }

  public playCatPurr() {
    this.playTone(523.25, 0.1, 'sine', 0.06, 0, 659.25);
    this.playTone(783.99, 0.16, 'sine', 0.06, 0.09, 880);
  }

  public playWaterSplash() {
    this.playTone(460, 0.08, 'sine', 0.05, 0, 760);
    this.playTone(620, 0.1, 'sine', 0.05, 0.06, 980);
    this.playTone(840, 0.11, 'sine', 0.04, 0.12, 1120);
  }

  public playChestToggle(open: boolean) {
    if (open) {
      this.playTone(210, 0.12, 'triangle', 0.07, 0, 320);
      this.playTone(420, 0.14, 'sine', 0.05, 0.08, 520);
    } else {
      this.playTone(290, 0.12, 'triangle', 0.07, 0, 160);
    }
  }

  public playSipOrEat() {
    this.playTone(440, 0.09, 'sine', 0.05, 0, 587);
    this.playTone(587, 0.14, 'sine', 0.05, 0.08, 784);
  }

  public playNapChime() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, 'sine', 0.05, idx * 0.11);
    });
  }

  public playShockPop() {
    this.playTone(587.33, 0.06, 'square', 0.045, 0, 880);
    this.playTone(1046.5, 0.12, 'triangle', 0.06, 0.045, 987.77);
  }

  public playDoorAppear() {
    this.playTone(146.83, 0.22, 'triangle', 0.075, 0, 110);
    this.playTone(440, 0.16, 'sine', 0.045, 0.05, 587.33);
    this.playTone(659.25, 0.24, 'sine', 0.05, 0.14, 880);
  }

  public playDoorOpen() {
    this.playTone(220, 0.12, 'triangle', 0.06, 0, 310);
    this.playTone(340, 0.18, 'sine', 0.05, 0.08, 490);
  }

  public playClockChime() {
    // Warm resonant Stardew mantel/grandfather clock single midnight toll
    this.playTone(196.0, 0.55, 'triangle', 0.045, 0, 194.0);
    this.playTone(392.0, 1.25, 'sine', 0.085, 0, 390.0);
    this.playTone(783.99, 0.85, 'sine', 0.036, 0.01, 780.0);
    this.playTone(1174.66, 0.22, 'sine', 0.018, 0);
  }

  public playClockTick() {
    this.playTone(680, 0.03, 'triangle', 0.03, 0, 520);
  }

  public startMusic() {
    if (this.muted) return;
    if (this.musicTimer !== null) return;

    // Gentle Stardew-inspired cozy pastoral music-box melody in C major / Fmaj7
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      587.33, 698.46, 880.0, 698.46,
      523.25, 659.25, 783.99, 1046.5,
      880.0, 783.99, 659.25, 587.33,
    ];
    const bass = [
      261.63, 0, 392.0, 0,
      293.66, 0, 349.23, 0,
      261.63, 0, 392.0, 0,
      349.23, 0, 392.0, 0,
    ];

    this.stepIndex = 0;
    const playStep = () => {
      if (this.muted) {
        this.stopMusic();
        return;
      }
      const idx = this.stepIndex % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m > 0) this.playTone(m, 0.36, 'sine', 0.038);
      if (b > 0) this.playTone(b, 0.45, 'triangle', 0.028);
      this.stepIndex++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 430);
  }

  public startEpicDawnMusic() {
    if (this.muted) return;
    this.stopMusic();

    // Sweeping cinematic pastoral dawn progression (Cmaj9 -> Fmaj9 -> Am9 -> G6)
    const melody = [
      523.25, 659.25, 783.99, 987.77,
      1046.5, 987.77, 783.99, 659.25,
      698.46, 880.0, 1046.5, 1174.66,
      1046.5, 880.0, 783.99, 659.25,
      587.33, 783.99, 987.77, 1174.66,
      1318.51, 1174.66, 987.77, 783.99,
      659.25, 783.99, 1046.5, 1318.51,
      1046.5, 783.99, 659.25, 523.25,
    ];
    const harmony = [
      261.63, 0, 392.0, 0,
      329.63, 0, 392.0, 0,
      174.61, 0, 261.63, 0,
      349.23, 0, 440.0, 0,
      220.0, 0, 329.63, 0,
      392.0, 0, 493.88, 0,
      196.0, 0, 293.66, 0,
      392.0, 0, 523.25, 0,
    ];

    this.stepIndex = 0;
    const playStep = () => {
      if (this.muted) {
        this.stopMusic();
        return;
      }
      const idx = this.stepIndex % melody.length;
      const m = melody[idx];
      const h = harmony[idx];
      if (m > 0) this.playTone(m, 0.56, 'sine', 0.042);
      if (h > 0) this.playTone(h, 0.85, 'triangle', 0.036);
      this.stepIndex++;
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 460);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private getOrCreateRainBuffer(ctx: AudioContext): AudioBuffer {
    if (this.rainBuffer && this.rainBuffer.sampleRate === ctx.sampleRate) {
      return this.rainBuffer;
    }
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet's pink noise filter + subtle soft raindrop patters
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let dropEnv = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;

      // Occasional soft raindrop tap smoothed by exponential decay
      if (Math.random() < 0.00055) {
        dropEnv = 0.28 + Math.random() * 0.25;
      }
      dropEnv *= 0.994;
      const patter = dropEnv * (Math.random() * 2 - 1) * 0.35;

      data[i] = Math.max(-0.95, Math.min(0.95, pink + patter));
    }

    // Seamless crossfade across loop seam (~400 samples)
    const fadeSamples = Math.min(400, Math.floor(length / 8));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const endIdx = length - fadeSamples + i;
      const blended = data[i] * t + data[endIdx] * (1 - t);
      data[i] = blended;
      data[endIdx] = blended;
    }

    this.rainBuffer = buffer;
    return buffer;
  }

  public resumeAudio() {
    if (this.muted) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setRainAmbience(active: boolean, windowOpen = false) {
    if (!active || this.muted) {
      if (!this.rainActive && !this.rainSource) return;
      this.rainActive = false;
      const ctx = this.ctx;
      const src = this.rainSource;
      const gainNode = this.rainGain;
      if (this.rainStopTimer !== null) {
        clearTimeout(this.rainStopTimer);
        this.rainStopTimer = null;
      }
      if (ctx && gainNode) {
        const now = ctx.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      }
      this.rainStopTimer = window.setTimeout(() => {
        this.rainStopTimer = null;
        if (!this.rainActive) {
          try {
            src?.stop();
            src?.disconnect();
          } catch {
            // ignore already-stopped source
          }
          if (this.rainSource === src) {
            this.rainSource = null;
            this.rainLowpass = null;
            this.rainGain = null;
          }
        }
      }, 420);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.rainStopTimer !== null) {
      clearTimeout(this.rainStopTimer);
      this.rainStopTimer = null;
    }

    const targetGain = windowOpen ? 0.048 : 0.03;
    const targetCutoff = windowOpen ? 1320 : 620;
    const now = ctx.currentTime;

    if (this.rainSource && this.rainLowpass && this.rainGain) {
      this.rainActive = true;
      this.rainLowpass.frequency.cancelScheduledValues(now);
      this.rainLowpass.frequency.setValueAtTime(this.rainLowpass.frequency.value, now);
      this.rainLowpass.frequency.exponentialRampToValueAtTime(targetCutoff, now + 0.35);

      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setValueAtTime(Math.max(0.0001, this.rainGain.gain.value), now);
      this.rainGain.gain.linearRampToValueAtTime(targetGain, now + 0.35);
      return;
    }

    const buffer = this.getOrCreateRainBuffer(ctx);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(140, now);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(targetCutoff, now);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(targetGain, now + 0.55);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gainNode);
    gainNode.connect(ctx.destination);
    source.start(now);

    this.rainSource = source;
    this.rainLowpass = lowpass;
    this.rainGain = gainNode;
    this.rainActive = true;
  }
}

export const soundEngine = new SoundEngine();
