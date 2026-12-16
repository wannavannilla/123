import { TeaCabinTrackId, TimeOfDay, WeatherType } from '../game/types';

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

  // Dynamic time-of-day Tea Cabin BGM & Nature Ambience state
  private teaBgmActive = false;
  private teaBgmTrack: TeaCabinTrackId = 'guzheng';
  private teaBgmTimeOfDay: TimeOfDay = 'morning';
  private teaBgmWeather: WeatherType = 'sunny';
  private teaBgmWindowOpen = false;
  private teaBgmGeneration = 0;
  private teaBgmMasterGain: GainNode | null = null;
  private teaMusicBus: GainNode | null = null;
  private teaNatureBus: GainNode | null = null;
  private teaPhraseTimer: number | null = null;
  private teaNatureTimer: number | null = null;
  private teaDroneTimer: number | null = null;
  private teaStopTimer: number | null = null;
  private teaStep = 0;
  private teaDroneStep = 0;
  private teaActiveDrones: Array<{ stop: () => void }> = [];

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
      this.stopTeaCabinMusic(0.12);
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

  public playDownstairsFootsteps() {
    // Soft distant wooden door latch + 4 muffled floorboard steps from downstairs
    this.playTone(190, 0.06, 'triangle', 0.03, 0, 120);
    const delays = [0.16, 0.44, 0.72, 1.0];
    delays.forEach((d, idx) => {
      const pitch = 104 + (idx % 2) * 10 + Math.random() * 8;
      this.playTone(pitch, 0.065, 'triangle', 0.042, d, pitch * 0.65);
    });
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

  public playCatProximityChirp() {
    // Subtle, delicate "mrrp?" chirp & whisper-soft purr when player walks close
    this.playTone(430, 0.085, 'triangle', 0.024, 0, 610);
    this.playTone(620, 0.11, 'sine', 0.022, 0.05, 515);
    this.playTone(108, 0.18, 'sine', 0.014, 0.02, 98);
  }

  public playCatPetPurr() {
    // Warm affectionate double-chirp and rhythmic cozy purr
    this.playTone(465, 0.095, 'triangle', 0.032, 0, 660);
    this.playTone(660, 0.14, 'sine', 0.03, 0.06, 560);
    this.playTone(96, 0.22, 'sine', 0.02, 0.04, 88);
    this.playTone(96, 0.22, 'sine', 0.018, 0.28, 88);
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

  private triggerPorcelainStrike(
    baseFreq: number,
    duration = 0.11,
    volume = 0.032,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const jitter = 0.975 + Math.random() * 0.05;
    const f0 = baseFreq * jitter;

    // Damped inharmonic ceramic sine partials (clear, bell-like yet whisper-soft)
    const partials: Array<{ ratio: number; gainMul: number; durMul: number }> = [
      { ratio: 1.0, gainMul: 1.0, durMul: 1.0 },
      { ratio: 1.585, gainMul: 0.48, durMul: 0.68 },
      { ratio: 2.38, gainMul: 0.22, durMul: 0.42 },
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * p.ratio, now);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(120, f0 * p.ratio * 0.985),
        now + duration * p.durMul
      );

      const peak = Math.max(0.0005, volume * p.gainMul);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration * p.durMul);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration * p.durMul + 0.02);
    }

    // Ultra-brief glaze contact micro-click (~7ms bandpass noise)
    const clickLen = Math.max(32, Math.floor(ctx.sampleRate * 0.01));
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      const env = Math.pow(1 - i / clickLen, 2.6);
      clickData[i] = (Math.random() * 2 - 1) * env;
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(5400, f0 * 1.65), now);
    bp.Q.setValueAtTime(2.8, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(volume * 0.62, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    clickSrc.connect(bp);
    bp.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickSrc.start(now);
    clickSrc.stop(now + 0.015);
  }

  public playPorcelainClink(
    kind: 'select' | 'inspect' | 'place' | 'hot' = 'select',
    slotBias = 0
  ) {
    const pitchShift = 1 + ((slotBias % 7) - 3) * 0.028;
    if (kind === 'select') {
      // Soft porcelain cup-on-saucer touch when browsing curios on 博古架
      this.triggerPorcelainStrike(2040 * pitchShift, 0.095, 0.026, 0);
      this.triggerPorcelainStrike(2420 * pitchShift, 0.12, 0.022, 0.085);
    } else if (kind === 'inspect') {
      // Clear, warm celadon/blue-and-white chime when lifting a piece for close-up
      this.triggerPorcelainStrike(1960 * pitchShift, 0.13, 0.03, 0);
      this.triggerPorcelainStrike(2580 * pitchShift, 0.15, 0.028, 0.085);
      this.triggerPorcelainStrike(3080 * pitchShift, 0.14, 0.018, 0.185);
    } else if (kind === 'place') {
      // Gentle downward set-down onto rosewood shelf
      this.triggerPorcelainStrike(2260 * pitchShift, 0.09, 0.024, 0);
      this.triggerPorcelainStrike(1840 * pitchShift, 0.11, 0.022, 0.075);
      this.playTone(230, 0.055, 'triangle', 0.018, 0.075, 165);
    } else {
      // Brisk double lid tap when the gaiwan feels hot
      this.triggerPorcelainStrike(2520, 0.075, 0.028, 0);
      this.triggerPorcelainStrike(2690, 0.085, 0.024, 0.07);
    }
  }

  public playShelfWoodTap() {
    this.playTone(175, 0.055, 'triangle', 0.024, 0, 120);
    this.playTone(340, 0.04, 'sine', 0.012, 0.005, 250);
  }

  public playPorcelainShelfToggle(open: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const slideDur = open ? 0.18 : 0.14;
    const len = Math.floor(ctx.sampleRate * slideDur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lp = lp * 0.78 + white * 0.22;
      data[i] = lp;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.6, now);
    bp.frequency.setValueAtTime(open ? 420 : 640, now);
    bp.frequency.exponentialRampToValueAtTime(open ? 880 : 320, now + slideDur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.036, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + slideDur);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + slideDur + 0.02);

    if (open) {
      this.playTone(215, 0.11, 'triangle', 0.045, 0, 310);
      this.triggerPorcelainStrike(2080, 0.12, 0.024, 0.085);
      this.triggerPorcelainStrike(2560, 0.14, 0.02, 0.18);
    } else {
      this.playTone(260, 0.11, 'triangle', 0.045, 0, 150);
      this.triggerPorcelainStrike(1940, 0.09, 0.018, 0.07);
    }
  }

  public playTeawareStallChime() {
    // Sea-glass pitcher, celadon gaiwan, and gilded lotus teapot rim chimes
    this.triggerPorcelainStrike(2740, 0.14, 0.026, 0);
    this.triggerPorcelainStrike(2160, 0.15, 0.028, 0.095);
    this.triggerPorcelainStrike(2460, 0.16, 0.024, 0.2);
  }

  public playCanisterGiftChime() {
    // Warm celadon tea canister lid chime followed by gentle maritime bell arpeggio
    this.triggerPorcelainStrike(2340, 0.16, 0.028, 0);
    this.triggerPorcelainStrike(2860, 0.14, 0.024, 0.11);
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'sine', 0.048, 0.22 + idx * 0.1);
    });
  }

  public playSipOrEat() {
    this.playTone(440, 0.09, 'sine', 0.05, 0, 587);
    this.playTone(587, 0.14, 'sine', 0.05, 0.08, 784);
  }

  public playStomachRumble() {
    this.playTone(155, 0.16, 'triangle', 0.065, 0, 96);
    this.playTone(122, 0.2, 'sawtooth', 0.032, 0.12, 74);
    this.playTone(138, 0.22, 'triangle', 0.05, 0.26, 82);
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

  public playTeaKettleSimmer(duration = 1.35, style: 'clay' | 'iron' = 'clay', delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Warm Brownian-filtered kettle water simmering texture + gentle steam swell
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const white = Math.random() * 2 - 1;
      lp = lp * 0.86 + white * 0.14;
      const boilPulse = 0.72 + 0.28 * Math.sin(t * Math.PI * 11 + Math.sin(t * 7) * 1.5);
      data[i] = lp * boilPulse;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    // Kettle body resonance ("蟹眼汤" warm simmering belly)
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'bandpass';
    bodyFilter.frequency.setValueAtTime(style === 'iron' ? 390 : 480, now);
    bodyFilter.Q.setValueAtTime(2.2, now);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.085, now + 0.16);
    bodyGain.gain.setValueAtTime(0.075, now + duration * 0.68);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Whisper-soft high-frequency steam breath
    const steamFilter = ctx.createBiquadFilter();
    steamFilter.type = 'bandpass';
    steamFilter.frequency.setValueAtTime(2450, now);
    steamFilter.frequency.exponentialRampToValueAtTime(3100, now + duration);
    steamFilter.Q.setValueAtTime(1.2, now);

    const steamGain = ctx.createGain();
    steamGain.gain.setValueAtTime(0.0001, now);
    steamGain.gain.linearRampToValueAtTime(0.03, now + 0.22);
    steamGain.gain.setValueAtTime(0.026, now + duration * 0.65);
    steamGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);

    src.connect(steamFilter);
    steamFilter.connect(steamGain);
    steamGain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.03);

    // Gentle rising micro-bubble pops inside simmering water
    const bubbleCount = Math.max(5, Math.round(duration * 9));
    for (let i = 0; i < bubbleCount; i++) {
      const bDelay = delay + 0.07 + (i / bubbleCount) * (duration - 0.16) + (Math.random() - 0.5) * 0.05;
      const fStart = (style === 'iron' ? 320 : 410) + Math.random() * 290;
      const fEnd = fStart * (1.42 + Math.random() * 0.35);
      const bDur = 0.038 + Math.random() * 0.026;
      const bVol = 0.011 + Math.random() * 0.011;
      this.playTone(fStart, bDur, 'sine', bVol, Math.max(0, bDelay), fEnd);
    }

    // Subtle lid quiver on the boiling kettle
    if (style === 'clay') {
      this.triggerPorcelainStrike(1880, 0.065, 0.013, delay + duration * 0.38);
      this.triggerPorcelainStrike(1960, 0.06, 0.011, delay + duration * 0.72);
    } else {
      this.playTone(860, 0.05, 'triangle', 0.012, delay + duration * 0.42, 790);
    }
  }

  public playTeaPour(delay = 0, duration = 1.15) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    // Smooth noise base modulated with gentle liquid turbulence
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const white = Math.random() * 2 - 1;
      lp = lp * 0.72 + white * 0.28;
      const ripple = 0.75 + 0.25 * Math.sin(t * Math.PI * 18 + Math.sin(t * 9) * 1.4);
      data[i] = lp * ripple;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    // Sweeping resonant bandpass mimicking rising pitch as the porcelain teacup fills
    const cupResonance = ctx.createBiquadFilter();
    cupResonance.type = 'bandpass';
    cupResonance.Q.setValueAtTime(3.6, now);
    cupResonance.frequency.setValueAtTime(480, now);
    cupResonance.frequency.exponentialRampToValueAtTime(1420, now + duration * 0.92);

    // Soft upper water-stream shimmer
    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.Q.setValueAtTime(1.4, now);
    streamFilter.frequency.setValueAtTime(1950, now);
    streamFilter.frequency.exponentialRampToValueAtTime(2650, now + duration);

    const streamGain = ctx.createGain();
    streamGain.gain.setValueAtTime(0.0001, now);
    streamGain.gain.linearRampToValueAtTime(0.075, now + 0.09);
    streamGain.gain.setValueAtTime(0.07, now + duration * 0.72);
    streamGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const cupGain = ctx.createGain();
    cupGain.gain.setValueAtTime(0.0001, now);
    cupGain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    cupGain.gain.setValueAtTime(0.13, now + duration * 0.75);
    cupGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(cupResonance);
    cupResonance.connect(cupGain);
    cupGain.connect(ctx.destination);

    src.connect(streamFilter);
    streamFilter.connect(streamGain);
    streamGain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.03);

    // Subtle soft porcelain liquid droplet plinks during pouring
    const droplets = [
      { d: 0.14, f0: 660, f1: 920 },
      { d: 0.34, f0: 760, f1: 1080 },
      { d: 0.58, f0: 880, f1: 1240 },
      { d: 0.84, f0: 1020, f1: 1380 },
    ];
    for (const drop of droplets) {
      if (drop.d < duration - 0.08) {
        this.playTone(drop.f0, 0.075, 'sine', 0.022, delay + drop.d, drop.f1);
      }
    }
  }

  public playTeaTableBrew(step: number) {
    const phase = ((Math.max(1, step) - 1) % 5) + 1;
    if (phase === 1) {
      // Step 1: 温杯烫壶 — gentle porcelain gaiwan lid clink + warm rinse pour + cup settle
      this.triggerPorcelainStrike(2340, 0.11, 0.026, 0);
      this.triggerPorcelainStrike(2580, 0.1, 0.02, 0.09);
      this.playTeaPour(0.18, 0.85);
      this.triggerPorcelainStrike(2060, 0.11, 0.022, 1.08);
    } else if (phase === 2) {
      // Step 2: 炭炉煮水 — clay kettle simmering bubbles & soft steam + ceramic lid touch
      this.triggerPorcelainStrike(1980, 0.1, 0.02, 0);
      this.playTeaKettleSimmer(1.42, 'clay', 0.06);
      this.triggerPorcelainStrike(2260, 0.11, 0.02, 1.42);
    } else if (phase === 3) {
      // Step 3: 高冲注汤 — brief simmer into rising tea pour + gaiwan lid close
      this.playTeaKettleSimmer(0.45, 'clay', 0);
      this.playTeaPour(0.32, 1.05);
      this.triggerPorcelainStrike(2440, 0.12, 0.028, 1.42);
      this.triggerPorcelainStrike(2120, 0.09, 0.018, 1.54);
    } else if (phase === 4) {
      // Step 4: 公道分茶 — smooth pour into delicate tasting cups + twin porcelain clinks
      this.playTeaPour(0, 1.05);
      this.triggerPorcelainStrike(2280, 0.11, 0.028, 1.12);
      this.triggerPorcelainStrike(2560, 0.12, 0.026, 1.32);
      this.triggerPorcelainStrike(2740, 0.12, 0.02, 1.52);
    } else {
      // Step 5: 举盏品茗 — soft final kettle steam + delicate cup clink + warm sip resonance
      this.playTeaKettleSimmer(0.75, 'clay', 0);
      this.triggerPorcelainStrike(2380, 0.13, 0.028, 0.72);
      this.triggerPorcelainStrike(2660, 0.14, 0.022, 0.94);
      this.playTone(440, 0.14, 'sine', 0.02, 1.24, 587.33);
      this.playTone(659.25, 0.18, 'sine', 0.016, 1.34, 783.99);
    }
  }

  public playTeaPourAndCupClink() {
    // Rich full ceremony: kettle simmer & gaiwan lid lift -> smooth tea pour -> twin cup clinks -> warm sip
    this.playTeaKettleSimmer(0.55, 'clay', 0);
    this.triggerPorcelainStrike(2180, 0.1, 0.024, 0.06);
    this.playTeaPour(0.34, 1.1);
    this.triggerPorcelainStrike(2380, 0.12, 0.032, 1.52);
    this.triggerPorcelainStrike(2640, 0.13, 0.028, 1.78);
    this.playTone(440, 0.15, 'sine', 0.024, 2.08, 587.33);
  }

  public playCurtainToggle(closed: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.28;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lp = lp * 0.65 + white * 0.35;
      data[i] = lp;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.8, now);
    bp.frequency.setValueAtTime(closed ? 1400 : 950, now);
    bp.frequency.exponentialRampToValueAtTime(closed ? 780 : 1650, now + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);

    // Subtle brass curtain-ring glints
    this.playTone(closed ? 2150 : 2400, 0.045, 'sine', 0.016, 0.02, closed ? 1950 : 2650);
    this.playTone(closed ? 1850 : 2650, 0.045, 'sine', 0.014, 0.09, closed ? 1720 : 2850);
  }

  public playWardrobeChange() {
    this.playTone(210, 0.09, 'triangle', 0.05, 0, 290);
    this.playTone(523.25, 0.14, 'sine', 0.036, 0.08, 659.25);
    this.playTone(783.99, 0.18, 'sine', 0.032, 0.15, 880);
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

  private getTeaNatureTargetGain(): number {
    const windowFactor = this.teaBgmWindowOpen ? 1.0 : 0.68;
    const weatherFactor = this.teaBgmWeather === 'rainy' ? 0.6 : 1.0;
    return windowFactor * weatherFactor;
  }

  private clearTeaSchedulers() {
    if (this.teaPhraseTimer !== null) {
      clearTimeout(this.teaPhraseTimer);
      this.teaPhraseTimer = null;
    }
    if (this.teaNatureTimer !== null) {
      clearTimeout(this.teaNatureTimer);
      this.teaNatureTimer = null;
    }
    if (this.teaDroneTimer !== null) {
      clearTimeout(this.teaDroneTimer);
      this.teaDroneTimer = null;
    }
    for (const d of this.teaActiveDrones) {
      d.stop();
    }
    this.teaActiveDrones = [];
  }

  private ensureTeaBuses(ctx: AudioContext) {
    if (!this.teaBgmMasterGain) {
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);
      this.teaBgmMasterGain = master;
    }
    if (!this.teaMusicBus) {
      const musicBus = ctx.createGain();
      musicBus.gain.setValueAtTime(1.0, ctx.currentTime);
      musicBus.connect(this.teaBgmMasterGain);
      this.teaMusicBus = musicBus;
    }
    if (!this.teaNatureBus) {
      const natureBus = ctx.createGain();
      natureBus.gain.setValueAtTime(this.getTeaNatureTargetGain(), ctx.currentTime);
      natureBus.connect(this.teaBgmMasterGain);
      this.teaNatureBus = natureBus;
    }
  }

  private connectWithOptionalPan(
    ctx: AudioContext,
    node: AudioNode,
    dest: AudioNode,
    pan: number
  ) {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
      node.connect(panner);
      panner.connect(dest);
    } else {
      node.connect(dest);
    }
  }

  private playGuzhengPluck(
    freq: number,
    volume: number,
    duration: number,
    brightness = 4.6,
    delay = 0,
    pan = 0
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.teaMusicBus || !this.teaBgmActive) return;

    const now = ctx.currentTime + delay;

    // Warm string body (triangle) + harmonic overtones (2nd & 3rd sine)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 1.007, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.032);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(volume, now + 0.008);
    g1.gain.exponentialRampToValueAtTime(volume * 0.34, now + duration * 0.35);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(volume * 0.36, now + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.65);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.0001, now);
    g3.gain.linearRampToValueAtTime(volume * 0.11, now + 0.005);
    g3.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.34);

    // Acoustic string damping lowpass filter sweeping gently down after the pluck
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.1, now);
    filter.frequency.setValueAtTime(Math.min(5200, freq * brightness), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.65), now + Math.min(0.65, duration * 0.55));

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    this.connectWithOptionalPan(ctx, filter, this.teaMusicBus, pan);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    const stopAt = now + duration + 0.04;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  private playGuzhengGlissando(notes: number[], volume = 0.022, stepSec = 0.045) {
    notes.forEach((n, idx) => {
      this.playGuzhengPluck(n, volume * (0.78 + idx * 0.06), 1.35, 4.9, idx * stepSec, -0.2 + idx * 0.09);
    });
  }

  private playBirdChirp(lively: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.teaNatureBus || !this.teaBgmActive) return;

    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.9;
    const pattern = Math.random();
    const baseGain = lively ? 0.02 : 0.014;

    const chirpNote = (startOffset: number, f0: number, f1: number, dur: number, vol: number, vibrato = false) => {
      const t0 = now + startOffset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(800, f1), t0 + dur * 0.85);

      let lfo: OscillatorNode | null = null;
      if (vibrato) {
        lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(22, t0);
        lfoGain.gain.setValueAtTime(75, t0);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(t0);
        lfo.stop(t0 + dur + 0.02);
      }

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(vol, t0 + dur * 0.22);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.5, t0);
      bp.frequency.setValueAtTime((f0 + f1) * 0.5, t0);

      osc.connect(bp);
      bp.connect(env);
      this.connectWithOptionalPan(ctx, env, this.teaNatureBus!, pan);

      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    if (pattern < 0.38) {
      // Bright two-syllable morning tweet
      const pitchShift = 0.92 + Math.random() * 0.2;
      chirpNote(0, 2150 * pitchShift, 3050 * pitchShift, 0.075, baseGain);
      chirpNote(0.11, 2480 * pitchShift, 3480 * pitchShift, 0.095, baseGain * 0.92, true);
    } else if (pattern < 0.72) {
      // Three-note woodland warble
      const pitchShift = 0.9 + Math.random() * 0.18;
      chirpNote(0, 2550 * pitchShift, 3150 * pitchShift, 0.06, baseGain * 0.85);
      chirpNote(0.085, 2950 * pitchShift, 2320 * pitchShift, 0.065, baseGain * 0.82);
      chirpNote(0.18, 2500 * pitchShift, 3550 * pitchShift, 0.105, baseGain, true);
    } else {
      // Soft single distant call
      const f0 = 1850 + Math.random() * 450;
      chirpNote(0, f0, f0 * 1.28, 0.11, baseGain * 0.72, false);
    }
  }

  private playCricketChirp() {
    const ctx = this.ctx;
    if (!ctx || !this.teaNatureBus || !this.teaBgmActive) return;

    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.05;
    const isBellCricket = Math.random() < 0.35;
    const carrierFreq = isBellCricket
      ? 3150 + Math.random() * 320
      : 4050 + Math.random() * 480;
    const pulses = isBellCricket ? 5 : 3 + Math.floor(Math.random() * 2);
    const pulseDur = isBellCricket ? 0.026 : 0.022;
    const pulseGap = isBellCricket ? 0.042 : 0.044;
    const peak = isBellCricket ? 0.011 : 0.014;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(carrierFreq, now);
    filter.Q.setValueAtTime(2.6, now);
    this.connectWithOptionalPan(ctx, filter, this.teaNatureBus, pan);

    for (let i = 0; i < pulses; i++) {
      const t0 = now + i * pulseGap;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(carrierFreq + (i % 2 === 0 ? 0 : 45), t0);

      const env = ctx.createGain();
      const fade = isBellCricket ? 1 - i * 0.14 : 0.9 + (i === 1 ? 0.15 : 0);
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak * fade, t0 + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + pulseDur);

      osc.connect(env);
      env.connect(filter);
      osc.start(t0);
      osc.stop(t0 + pulseDur + 0.01);
    }
  }

  private playNightDeepBassNote(freq: number, duration = 2.9, volume = 0.068, glideFrom?: number) {
    const ctx = this.ctx;
    if (!ctx || !this.teaMusicBus || !this.teaBgmActive) return;

    const now = ctx.currentTime;

    // Deep warm lowpass-filtered sine + gentle sub-triangle body (audible warmth on all speakers)
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(glideFrom ?? freq, now);
    if (glideFrom !== undefined) {
      subOsc.frequency.exponentialRampToValueAtTime(freq, now + 0.24);
    }

    const warmOsc = ctx.createOscillator();
    warmOsc.type = 'triangle';
    warmOsc.frequency.setValueAtTime((glideFrom ?? freq) * 2, now);
    if (glideFrom !== undefined) {
      warmOsc.frequency.exponentialRampToValueAtTime(freq * 2, now + 0.24);
    }

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(volume, now + 0.18);
    subGain.gain.exponentialRampToValueAtTime(volume * 0.45, now + duration * 0.48);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const warmGain = ctx.createGain();
    warmGain.gain.setValueAtTime(0.0001, now);
    warmGain.gain.linearRampToValueAtTime(volume * 0.28, now + 0.12);
    warmGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.72);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, now);
    lp.Q.setValueAtTime(0.85, now);

    subOsc.connect(subGain);
    warmOsc.connect(warmGain);
    subGain.connect(lp);
    warmGain.connect(lp);
    lp.connect(this.teaMusicBus);

    subOsc.start(now);
    warmOsc.start(now);
    subOsc.stop(now + duration + 0.05);
    warmOsc.stop(now + duration + 0.05);
  }

  private spawnNightBassDrone(freq: number, durationSec: number, volume = 0.036) {
    const ctx = this.ctx;
    if (!ctx || !this.teaMusicBus || !this.teaBgmActive) return;

    const now = ctx.currentTime;
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(freq, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(freq * 1.498, now); // soft fifth warmth

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(195, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 1.4);
    gain.gain.setValueAtTime(volume, now + Math.max(1.5, durationSec - 1.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.teaMusicBus);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + durationSec + 0.06);
    oscB.stop(now + durationSec + 0.06);

    let stopped = false;
    const handle = {
      stop: () => {
        if (stopped || !this.ctx) return;
        stopped = true;
        const t = this.ctx.currentTime;
        try {
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
          oscA.stop(t + 0.5);
          oscB.stop(t + 0.5);
        } catch {
          // ignore already stopped
        }
      },
    };
    this.teaActiveDrones.push(handle);
    window.setTimeout(() => {
      this.teaActiveDrones = this.teaActiveDrones.filter((d) => d !== handle);
    }, (durationSec + 0.2) * 1000);
  }

  public playGramophoneSwitch() {
    // Mechanical brass latch click + gentle vinyl needle drop
    this.playTone(340, 0.045, 'square', 0.032, 0, 210);
    this.playTone(587.33, 0.09, 'triangle', 0.04, 0.055, 739.99);
    this.playTone(880.0, 0.14, 'sine', 0.035, 0.11, 1046.5);
  }

  private playTeaPixelTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.028,
    cutoffHz = 2100,
    delay = 0,
    pan = 0
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.teaMusicBus || !this.teaBgmActive) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoffHz, now);
    lp.Q.setValueAtTime(0.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(lp);
    lp.connect(gain);
    this.connectWithOptionalPan(ctx, gain, this.teaMusicBus, pan);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private runTeaCabinSchedulers(gen: number) {
    if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;

    const tod = this.teaBgmTimeOfDay;
    const track = this.teaBgmTrack;

    // 1. Musical phrase scheduler
    if (track === 'pixel_pastoral') {
      // Cozy 8-bit chiptune pastoral melody in G major / Em7
      const lead = [
        392.0, 493.88, 587.33, 783.99,
        659.25, 587.33, 493.88, 440.0,
        392.0, 440.0, 493.88, 587.33,
        659.25, 587.33, 493.88, 0,
        523.25, 659.25, 783.99, 659.25,
        587.33, 493.88, 440.0, 392.0,
        440.0, 493.88, 587.33, 493.88,
        392.0, 0, 392.0, 0,
      ];
      const bass = [
        196.0, 0, 293.66, 0,
        164.81, 0, 246.94, 0,
        196.0, 0, 293.66, 0,
        220.0, 0, 293.66, 0,
        130.81, 0, 196.0, 0,
        146.83, 0, 220.0, 0,
        146.83, 0, 220.0, 0,
        196.0, 0, 293.66, 0,
      ];

      const tickPastoral = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const idx = this.teaStep % lead.length;
          const m = lead[idx];
          const b = bass[idx];
          if (m > 0) {
            this.playTeaPixelTone(m, 0.28, 'square', 0.022, 1850, 0, 0.08);
          }
          if (b > 0) {
            this.playTeaPixelTone(b, 0.42, 'triangle', 0.036, 950, 0, -0.1);
          }
          this.teaStep++;
        }
        this.teaPhraseTimer = window.setTimeout(tickPastoral, 330);
      };
      tickPastoral();
    } else if (track === 'pixel_musicbox') {
      // Crisp twinkling pixel music-box lullaby in D major pentatonic
      const chimes = [
        587.33, 739.99, 880.0, 1174.66,
        987.77, 880.0, 739.99, 587.33,
        659.25, 739.99, 880.0, 659.25,
        587.33, 493.88, 440.0, 0,
        587.33, 880.0, 1174.66, 987.77,
        880.0, 739.99, 659.25, 587.33,
        493.88, 587.33, 739.99, 659.25,
        587.33, 0, 0, 0,
      ];
      const pad = [
        293.66, 0, 0, 0,
        246.94, 0, 0, 0,
        220.0, 0, 0, 0,
        293.66, 0, 0, 0,
        293.66, 0, 0, 0,
        246.94, 0, 0, 0,
        220.0, 0, 0, 0,
        293.66, 0, 0, 0,
      ];

      const tickMusicBox = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const idx = this.teaStep % chimes.length;
          const c = chimes[idx];
          const p = pad[idx];
          if (c > 0) {
            this.playTeaPixelTone(c, 0.72, 'sine', 0.036, 4200, 0, ((idx % 3) - 1) * 0.14);
            this.playTeaPixelTone(c * 2, 0.25, 'sine', 0.01, 4800, 0.005, ((idx % 3) - 1) * 0.14);
          }
          if (p > 0) {
            this.playTeaPixelTone(p, 1.35, 'triangle', 0.025, 900, 0, -0.08);
          }
          this.teaStep++;
        }
        this.teaPhraseTimer = window.setTimeout(tickMusicBox, 385);
      };
      tickMusicBox();
    } else if (track === 'pixel_lofi') {
      // Warm cozy pixel lo-fi vinyl chords (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
      const chords: Array<{ bass: number; tones: number[]; melody: number }> = [
        { bass: 174.61, tones: [261.63, 329.63, 440.0], melody: 523.25 },
        { bass: 0, tones: [], melody: 659.25 },
        { bass: 164.81, tones: [246.94, 293.66, 392.0], melody: 587.33 },
        { bass: 0, tones: [], melody: 493.88 },
        { bass: 146.83, tones: [220.0, 261.63, 349.23], melody: 440.0 },
        { bass: 0, tones: [], melody: 523.25 },
        { bass: 130.81, tones: [196.0, 246.94, 329.63], melody: 392.0 },
        { bass: 0, tones: [], melody: 0 },
      ];

      const tickLofi = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const idx = this.teaStep % chords.length;
          const step = chords[idx];
          if (step.bass > 0) {
            this.playTeaPixelTone(step.bass, 1.15, 'triangle', 0.042, 420, 0, -0.1);
          }
          step.tones.forEach((t, ti) => {
            this.playTeaPixelTone(t, 0.95, 'sine', 0.019, 1100, ti * 0.035, -0.08 + ti * 0.08);
          });
          if (step.melody > 0) {
            this.playTeaPixelTone(step.melody, 0.58, 'triangle', 0.024, 1350, 0.08, 0.16);
          }
          this.teaStep++;
        }
        this.teaPhraseTimer = window.setTimeout(tickLofi, 560);
      };
      tickLofi();
    } else if (tod === 'morning' || tod === 'afternoon') {
      // D major pentatonic: D4=293.66, E4=329.63, F#4=369.99, A4=440, B4=493.88,
      // D5=587.33, E5=659.25, F#5=739.99, A5=880, B5=987.77
      const morningMelody = [
        587.33, 659.25, 739.99, 880.0,
        739.99, 659.25, 587.33, 493.88,
        440.0, 587.33, 659.25, 880.0,
        987.77, 880.0, 739.99, 587.33,
        659.25, 739.99, 880.0, 739.99,
        587.33, 493.88, 440.0, 0,
      ];
      const afternoonMelody = [
        440.0, 587.33, 659.25, 0,
        739.99, 659.25, 587.33, 493.88,
        440.0, 493.88, 587.33, 0,
        659.25, 587.33, 440.0, 369.99,
        329.63, 440.0, 587.33, 0,
        493.88, 440.0, 369.99, 293.66,
      ];
      const accompaniment = [
        293.66, 0, 440.0, 0,
        369.99, 0, 440.0, 0,
        293.66, 0, 493.88, 0,
        329.63, 0, 440.0, 0,
        293.66, 0, 369.99, 0,
        329.63, 0, 293.66, 0,
      ];

      const melody = tod === 'morning' ? morningMelody : afternoonMelody;
      const stepMs = tod === 'morning' ? 375 : 495;

      const tickPhrase = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const idx = this.teaStep % melody.length;
          const m = melody[idx];
          const a = accompaniment[idx];

          if (idx === 0 && this.teaStep > 0) {
            this.playGuzhengGlissando([293.66, 369.99, 440.0, 587.33], 0.02, 0.042);
          } else if (m > 0) {
            const pan = ((idx % 4) - 1.5) * 0.14;
            const dur = tod === 'morning' ? 1.45 : 1.75;
            const bright = tod === 'morning' ? 4.8 : 3.9;
            this.playGuzhengPluck(m, 0.036, dur, bright, 0, pan);
          }

          if (a > 0) {
            this.playGuzhengPluck(a, 0.024, 1.9, 3.1, 0.015, -0.18);
          }

          this.teaStep++;
        }
        this.teaPhraseTimer = window.setTimeout(tickPhrase, stepMs);
      };

      tickPhrase();
    } else if (tod === 'sunset') {
      // Warm nostalgic evening pentatonic guzheng + soft deep root tone
      const sunsetMelody = [
        587.33, 493.88, 440.0, 0,
        369.99, 440.0, 493.88, 0,
        329.63, 369.99, 440.0, 0,
        493.88, 440.0, 293.66, 0,
      ];
      const sunsetBass = [
        146.83, 0, 0, 0,
        123.47, 0, 0, 0,
        110.0, 0, 0, 0,
        146.83, 0, 0, 0,
      ];

      const tickSunset = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const idx = this.teaStep % sunsetMelody.length;
          const m = sunsetMelody[idx];
          const b = sunsetBass[idx];
          if (m > 0) {
            this.playGuzhengPluck(m, 0.03, 2.0, 3.2, 0, 0.1);
          }
          if (b > 0) {
            this.playNightDeepBassNote(b, 2.5, 0.042);
          }
          this.teaStep++;
        }
        this.teaPhraseTimer = window.setTimeout(tickSunset, 620);
      };
      tickSunset();
    } else {
      // Night: deep resonant bass melody & sustained nocturnal drone
      const nightBassNotes = [
        { freq: 73.42, glide: 69.3 }, // D2
        { freq: 110.0 },              // A2
        { freq: 98.0, glide: 103.8 }, // G2
        { freq: 82.41 },              // E2
        { freq: 73.42 },              // D2
        { freq: 65.41, glide: 61.74 },// C2 / deep resonance
        { freq: 98.0 },               // G2
        { freq: 73.42 },              // D2
      ];
      const nightHarmonics = [0, 440.0, 0, 0, 587.33, 0, 493.88, 0];

      const tickNightBass = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const idx = this.teaStep % nightBassNotes.length;
          const note = nightBassNotes[idx];
          this.playNightDeepBassNote(note.freq, 3.1, 0.068, note.glide);

          const harm = nightHarmonics[idx];
          if (harm > 0 && Math.random() < 0.75) {
            // Very quiet, delicate moonlight overtone
            this.playGuzhengPluck(harm, 0.013, 2.4, 2.1, 0.35, 0.22);
          }

          this.teaStep++;
        }
        this.teaPhraseTimer = window.setTimeout(tickNightBass, 2150);
      };

      const droneRoots = [73.42, 65.41, 98.0, 73.42]; // D2, C2, G2, D2
      const tickNightDrone = () => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        if (this.ctx && this.ctx.state !== 'suspended') {
          const root = droneRoots[this.teaDroneStep % droneRoots.length];
          this.spawnNightBassDrone(root, 6.2, 0.036);
          this.teaDroneStep++;
        }
        this.teaDroneTimer = window.setTimeout(tickNightDrone, 5200);
      };

      tickNightDrone();
      tickNightBass();
    }

    // 2. Nature ambience scheduler (birds by day, crickets by night)
    const scheduleNextNature = (initialDelayMs: number) => {
      if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
      this.teaNatureTimer = window.setTimeout(() => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration) return;
        const canPlay = Boolean(this.ctx && this.ctx.state !== 'suspended');
        const currentTod = this.teaBgmTimeOfDay;
        if (currentTod === 'morning') {
          if (canPlay) this.playBirdChirp(true);
          scheduleNextNature(1700 + Math.random() * 2300);
        } else if (currentTod === 'afternoon') {
          if (canPlay) this.playBirdChirp(false);
          scheduleNextNature(2600 + Math.random() * 3200);
        } else if (currentTod === 'sunset') {
          if (canPlay) {
            if (Math.random() < 0.55) {
              this.playBirdChirp(false);
            } else {
              this.playCricketChirp();
            }
          }
          scheduleNextNature(2800 + Math.random() * 3000);
        } else {
          if (canPlay) this.playCricketChirp();
          scheduleNextNature(1400 + Math.random() * 2100);
        }
      }, initialDelayMs);
    };

    scheduleNextNature(tod === 'night' ? 650 : 450);
  }

  public startTeaCabinMusic(
    timeOfDay: TimeOfDay,
    weather: WeatherType = 'sunny',
    windowOpen = false,
    fadeInSec = 1.8
  ) {
    this.teaBgmTimeOfDay = timeOfDay;
    this.teaBgmWeather = weather;
    this.teaBgmWindowOpen = windowOpen;
    if (this.muted) return;

    this.stopMusic();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.teaStopTimer !== null) {
      clearTimeout(this.teaStopTimer);
      this.teaStopTimer = null;
    }

    this.ensureTeaBuses(ctx);
    const now = ctx.currentTime;

    if (this.teaBgmActive) {
      // Ensure master gain stays audible and apply any time/weather/window updates
      if (this.teaBgmMasterGain) {
        this.teaBgmMasterGain.gain.cancelScheduledValues(now);
        this.teaBgmMasterGain.gain.setValueAtTime(Math.max(0.0001, this.teaBgmMasterGain.gain.value), now);
        this.teaBgmMasterGain.gain.linearRampToValueAtTime(1.0, now + 0.5);
      }
      this.updateTeaCabinMusic(timeOfDay, weather, windowOpen);
      return;
    }

    this.clearTeaSchedulers();
    this.teaBgmActive = true;
    this.teaStep = 0;
    this.teaDroneStep = 0;
    const gen = ++this.teaBgmGeneration;

    if (this.teaMusicBus) {
      this.teaMusicBus.gain.cancelScheduledValues(now);
      this.teaMusicBus.gain.setValueAtTime(1.0, now);
    }
    if (this.teaNatureBus) {
      this.teaNatureBus.gain.cancelScheduledValues(now);
      this.teaNatureBus.gain.setValueAtTime(this.getTeaNatureTargetGain(), now);
    }
    if (this.teaBgmMasterGain) {
      this.teaBgmMasterGain.gain.cancelScheduledValues(now);
      this.teaBgmMasterGain.gain.setValueAtTime(0.0001, now);
      this.teaBgmMasterGain.gain.linearRampToValueAtTime(1.0, now + Math.max(0.25, fadeInSec));
    }

    this.runTeaCabinSchedulers(gen);
  }

  public getTeaCabinTrack(): TeaCabinTrackId {
    return this.teaBgmTrack;
  }

  public setTeaCabinTrack(track: TeaCabinTrackId) {
    if (this.teaBgmTrack === track) return;
    this.teaBgmTrack = track;

    if (!this.teaBgmActive || this.muted || !this.ctx) {
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const gen = ++this.teaBgmGeneration;

    if (this.teaMusicBus) {
      this.teaMusicBus.gain.cancelScheduledValues(now);
      this.teaMusicBus.gain.setValueAtTime(Math.max(0.0001, this.teaMusicBus.gain.value), now);
      this.teaMusicBus.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    }

    this.clearTeaSchedulers();
    window.setTimeout(() => {
      if (!this.teaBgmActive || gen !== this.teaBgmGeneration || !this.ctx) return;
      const t = this.ctx.currentTime;
      this.teaStep = 0;
      this.teaDroneStep = 0;
      if (this.teaMusicBus) {
        this.teaMusicBus.gain.cancelScheduledValues(t);
        this.teaMusicBus.gain.setValueAtTime(0.0001, t);
        this.teaMusicBus.gain.linearRampToValueAtTime(1.0, t + 0.55);
      }
      if (this.teaNatureBus) {
        this.teaNatureBus.gain.cancelScheduledValues(t);
        this.teaNatureBus.gain.setValueAtTime(Math.max(0.0001, this.teaNatureBus.gain.value), t);
        this.teaNatureBus.gain.linearRampToValueAtTime(this.getTeaNatureTargetGain(), t + 0.55);
      }
      this.runTeaCabinSchedulers(gen);
    }, 320);
  }

  public updateTeaCabinMusic(
    timeOfDay: TimeOfDay,
    weather: WeatherType = this.teaBgmWeather,
    windowOpen = this.teaBgmWindowOpen
  ) {
    const prevTod = this.teaBgmTimeOfDay;
    this.teaBgmWeather = weather;
    this.teaBgmWindowOpen = windowOpen;

    if (!this.teaBgmActive || this.muted || !this.ctx) {
      this.teaBgmTimeOfDay = timeOfDay;
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (this.teaNatureBus && prevTod === timeOfDay) {
      this.teaNatureBus.gain.cancelScheduledValues(now);
      this.teaNatureBus.gain.setValueAtTime(Math.max(0.0001, this.teaNatureBus.gain.value), now);
      this.teaNatureBus.gain.linearRampToValueAtTime(this.getTeaNatureTargetGain(), now + 0.45);
    }

    if (prevTod !== timeOfDay) {
      this.teaBgmTimeOfDay = timeOfDay;
      const gen = ++this.teaBgmGeneration;

      // Smoothly dip current music/nature buses, swap time-of-day soundscape, and fade back in
      if (this.teaMusicBus) {
        this.teaMusicBus.gain.cancelScheduledValues(now);
        this.teaMusicBus.gain.setValueAtTime(Math.max(0.0001, this.teaMusicBus.gain.value), now);
        this.teaMusicBus.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      }
      if (this.teaNatureBus) {
        this.teaNatureBus.gain.cancelScheduledValues(now);
        this.teaNatureBus.gain.setValueAtTime(Math.max(0.0001, this.teaNatureBus.gain.value), now);
        this.teaNatureBus.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      }

      this.clearTeaSchedulers();
      window.setTimeout(() => {
        if (!this.teaBgmActive || gen !== this.teaBgmGeneration || !this.ctx) return;
        const t = this.ctx.currentTime;
        this.teaStep = 0;
        this.teaDroneStep = 0;
        if (this.teaMusicBus) {
          this.teaMusicBus.gain.cancelScheduledValues(t);
          this.teaMusicBus.gain.setValueAtTime(0.0001, t);
          this.teaMusicBus.gain.linearRampToValueAtTime(1.0, t + 0.9);
        }
        if (this.teaNatureBus) {
          this.teaNatureBus.gain.cancelScheduledValues(t);
          this.teaNatureBus.gain.setValueAtTime(0.0001, t);
          this.teaNatureBus.gain.linearRampToValueAtTime(this.getTeaNatureTargetGain(), t + 0.9);
        }
        this.runTeaCabinSchedulers(gen);
      }, 520);
    }
  }

  public stopTeaCabinMusic(fadeOutSec = 0.5) {
    if (!this.teaBgmActive && !this.teaBgmMasterGain) return;
    this.teaBgmActive = false;
    this.teaBgmGeneration++;
    this.clearTeaSchedulers();

    if (this.teaStopTimer !== null) {
      clearTimeout(this.teaStopTimer);
      this.teaStopTimer = null;
    }

    const ctx = this.ctx;
    const master = this.teaBgmMasterGain;
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.08, fadeOutSec));
    }

    this.teaStopTimer = window.setTimeout(() => {
      this.teaStopTimer = null;
      if (!this.teaBgmActive) {
        try {
          this.teaMusicBus?.disconnect();
          this.teaNatureBus?.disconnect();
          this.teaBgmMasterGain?.disconnect();
        } catch {
          // ignore disconnect errors
        }
        this.teaMusicBus = null;
        this.teaNatureBus = null;
        this.teaBgmMasterGain = null;
      }
    }, Math.ceil((fadeOutSec + 0.08) * 1000));
  }

  public playFishingCast() {
    this.playTone(320, 0.08, 'triangle', 0.04, 0, 540);
    this.playTone(460, 0.09, 'sine', 0.045, 0.14, 240);
  }

  public playFishingBite() {
    this.playTone(740, 0.07, 'sine', 0.06, 0, 920);
    this.playTone(987.77, 0.11, 'sine', 0.06, 0.07, 1174.66);
  }

  public playFishingCatch() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.24 : 0.12, 'sine', 0.06, idx * 0.08);
    });
  }

  public playFishingMiss() {
    this.playTone(360, 0.11, 'triangle', 0.045, 0, 210);
    this.playTone(230, 0.14, 'sine', 0.04, 0.08, 140);
  }

  public playAchievementUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const isFinal = idx === notes.length - 1;
      this.playTone(freq, isFinal ? 0.34 : 0.13, 'triangle', isFinal ? 0.065 : 0.052, idx * 0.075);
      this.playTone(freq * 2, isFinal ? 0.28 : 0.1, 'sine', 0.024, idx * 0.075 + 0.01);
    });
  }

  public playCowbellClink() {
    // Crisp bronze cowbell chime with warm overtones
    this.playTone(622.25, 0.18, 'triangle', 0.062, 0);
    this.playTone(932.33, 0.22, 'sine', 0.036, 0.01);
    this.playTone(783.99, 0.24, 'triangle', 0.052, 0.11);
    this.playTone(1174.66, 0.24, 'sine', 0.028, 0.12);
  }

  public playGentleMoo() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(142, now);
    osc.frequency.linearRampToValueAtTime(164, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(126, now + 0.56);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.Q.setValueAtTime(2.0, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.62);
  }

  public playOrePickUp() {
    this.triggerPorcelainStrike(2420, 0.12, 0.028, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.045, 0.03, 783.99);
    this.playTone(987.77, 0.2, 'sine', 0.04, 0.1);
  }

  public playAnvilForgeChime() {
    // Three resonant blacksmith anvil strikes followed by warm quenched steel chord
    const strikeOffsets = [0, 0.2, 0.4];
    strikeOffsets.forEach((delay, idx) => {
      const pitchShift = 1 + idx * 0.07;
      this.playTone(980 * pitchShift, 0.22, 'triangle', 0.058, delay, 940 * pitchShift);
      this.playTone(1980 * pitchShift, 0.28, 'sine', 0.042, delay + 0.005, 1940 * pitchShift);
      this.playTone(2960 * pitchShift, 0.16, 'sine', 0.02, delay + 0.008);
    });
    const chord = [440, 554.37, 659.25, 880];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.34, 'sine', 0.045, 0.64 + idx * 0.085);
    });
  }
}

export const soundEngine = new SoundEngine();
