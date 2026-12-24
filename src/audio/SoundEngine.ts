import { StageMode } from '../types/episode';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private voiceoverBuffer: AudioBuffer | null = null;
  private voiceoverSource: AudioBufferSourceNode | null = null;
  private voiceoverGain: GainNode | null = null;

  // Ambient crossfade buses
  private studioAmbGain: GainNode | null = null;
  private streetAmbGain: GainNode | null = null;
  private portAmbGain: GainNode | null = null;
  private factoryAmbGain: GainNode | null = null;
  private deltaAmbGain: GainNode | null = null;
  private ambientNodesToStop: AudioScheduledSourceNode[] = [];
  private portHornTimer: number | null = null;
  private currentAmbience: StageMode = 'map';

  private muted = false;
  private sfxEnabled = true;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.masterGain.connect(this.recordDest);
      }

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 1 : 0;
      this.sfxGain.connect(this.masterGain);

      this.buildNoiseBuffer(this.ctx);
      this.initAmbientBeds(this.ctx);
      this.applyAmbienceCrossfade(this.currentAmbience);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext): void {
    const length = Math.floor(ctx.sampleRate * 2.0);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-tinted noise so whooshes, paper, and water sound warm rather than harsh
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 0.65));
    }
    this.noiseBuffer = buffer;
  }

  private initAmbientBeds(ctx: AudioContext): void {
    if (!this.sfxGain || !this.noiseBuffer) return;

    // 1. Studio / Map / World / Offices subtle low pad
    const studioGain = ctx.createGain();
    studioGain.gain.value = 0.016;
    const studioFilter = ctx.createBiquadFilter();
    studioFilter.type = 'lowpass';
    studioFilter.frequency.value = 115;
    studioFilter.Q.value = 0.7;

    const sOsc1 = ctx.createOscillator();
    sOsc1.type = 'sine';
    sOsc1.frequency.value = 55;
    const sOsc2 = ctx.createOscillator();
    sOsc2.type = 'triangle';
    sOsc2.frequency.value = 82.41;
    const sOsc2Gain = ctx.createGain();
    sOsc2Gain.gain.value = 0.3;

    sOsc1.connect(studioFilter);
    sOsc2.connect(sOsc2Gain);
    sOsc2Gain.connect(studioFilter);
    studioFilter.connect(studioGain);
    studioGain.connect(this.sfxGain);
    sOsc1.start();
    sOsc2.start();
    this.ambientNodesToStop.push(sOsc1, sOsc2);
    this.studioAmbGain = studioGain;

    // 2. Street: faint urban hum (warm low traffic rumble + distant air)
    const streetGain = ctx.createGain();
    streetGain.gain.value = 0;
    const streetLp = ctx.createBiquadFilter();
    streetLp.type = 'lowpass';
    streetLp.frequency.value = 195;

    const stOsc = ctx.createOscillator();
    stOsc.type = 'triangle';
    stOsc.frequency.value = 68;
    const stOscGain = ctx.createGain();
    stOscGain.gain.value = 0.42;

    const stNoise = ctx.createBufferSource();
    stNoise.buffer = this.noiseBuffer;
    stNoise.loop = true;
    const stBp = ctx.createBiquadFilter();
    stBp.type = 'bandpass';
    stBp.frequency.value = 260;
    stBp.Q.value = 0.9;

    stOsc.connect(stOscGain);
    stOscGain.connect(streetLp);
    stNoise.connect(stBp);
    stBp.connect(streetLp);
    streetLp.connect(streetGain);
    streetGain.connect(this.sfxGain);
    stOsc.start();
    stNoise.start();
    this.ambientNodesToStop.push(stOsc, stNoise);
    this.streetAmbGain = streetGain;

    // 3. Port: soft water lap (LFO-modulated bandpass noise) + distant ship horn scheduled separately
    const portGain = ctx.createGain();
    portGain.gain.value = 0;
    const portNoise = ctx.createBufferSource();
    portNoise.buffer = this.noiseBuffer;
    portNoise.loop = true;
    const portBp = ctx.createBiquadFilter();
    portBp.type = 'bandpass';
    portBp.frequency.value = 440;
    portBp.Q.value = 1.1;

    const portLfo = ctx.createOscillator();
    portLfo.type = 'sine';
    portLfo.frequency.value = 0.22;
    const portLfoGain = ctx.createGain();
    portLfoGain.gain.value = 155;
    portLfo.connect(portLfoGain);
    portLfoGain.connect(portBp.frequency);

    portNoise.connect(portBp);
    portBp.connect(portGain);
    portGain.connect(this.sfxGain);
    portNoise.start();
    portLfo.start();
    this.ambientNodesToStop.push(portNoise, portLfo);
    this.portAmbGain = portGain;

    // 4. Factory: low steady mechanical hum + gentle rhythmic chug
    const factoryGain = ctx.createGain();
    factoryGain.gain.value = 0;
    const facOsc1 = ctx.createOscillator();
    facOsc1.type = 'sawtooth';
    facOsc1.frequency.value = 58;
    const facLp = ctx.createBiquadFilter();
    facLp.type = 'lowpass';
    facLp.frequency.value = 135;
    facLp.Q.value = 1.4;

    const facChugLfo = ctx.createOscillator();
    facChugLfo.type = 'sine';
    facChugLfo.frequency.value = 2.1;
    const facChugGain = ctx.createGain();
    facChugGain.gain.value = 28;
    facChugLfo.connect(facChugGain);
    facChugGain.connect(facLp.frequency);

    facOsc1.connect(facLp);
    facLp.connect(factoryGain);
    factoryGain.connect(this.sfxGain);
    facOsc1.start();
    facChugLfo.start();
    this.ambientNodesToStop.push(facOsc1, facChugLfo);
    this.factoryAmbGain = factoryGain;

    // 5. Delta: soft breeze + gentle flowing water
    const deltaGain = ctx.createGain();
    deltaGain.gain.value = 0;
    const delNoise = ctx.createBufferSource();
    delNoise.buffer = this.noiseBuffer;
    delNoise.loop = true;
    const delBp = ctx.createBiquadFilter();
    delBp.type = 'bandpass';
    delBp.frequency.value = 560;
    delBp.Q.value = 0.85;

    const delLfo = ctx.createOscillator();
    delLfo.type = 'sine';
    delLfo.frequency.value = 0.16;
    const delLfoGain = ctx.createGain();
    delLfoGain.gain.value = 190;
    delLfo.connect(delLfoGain);
    delLfoGain.connect(delBp.frequency);

    delNoise.connect(delBp);
    delBp.connect(deltaGain);
    deltaGain.connect(this.sfxGain);
    delNoise.start();
    delLfo.start();
    this.ambientNodesToStop.push(delNoise, delLfo);
    this.deltaAmbGain = deltaGain;
  }

  private playDistantShipHorn(): void {
    if (this.muted || !this.sfxEnabled || this.currentAmbience !== 'port') return;
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const hornFilter = ctx.createBiquadFilter();
    hornFilter.type = 'lowpass';
    hornFilter.frequency.value = 290;

    const hornGain = ctx.createGain();
    hornGain.gain.setValueAtTime(0.0005, now);
    hornGain.gain.linearRampToValueAtTime(0.022, now + 0.35);
    hornGain.gain.setValueAtTime(0.02, now + 1.05);
    hornGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.75);

    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(92, now);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(138.5, now);

    o1.connect(hornFilter);
    o2.connect(hornFilter);
    hornFilter.connect(hornGain);
    hornGain.connect(this.sfxGain);

    o1.start(now);
    o2.start(now);
    o1.stop(now + 1.8);
    o2.stop(now + 1.8);
  }

  private applyAmbienceCrossfade(mode: StageMode): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const tau = 0.35;

    const isGround =
      mode === 'street' || mode === 'port' || mode === 'factory' || mode === 'delta';

    this.studioAmbGain?.gain.setTargetAtTime(isGround ? 0.004 : 0.015, now, tau);
    this.streetAmbGain?.gain.setTargetAtTime(mode === 'street' ? 0.024 : 0, now, tau);
    this.portAmbGain?.gain.setTargetAtTime(mode === 'port' ? 0.028 : 0, now, tau);
    this.factoryAmbGain?.gain.setTargetAtTime(mode === 'factory' ? 0.024 : 0, now, tau);
    this.deltaAmbGain?.gain.setTargetAtTime(mode === 'delta' ? 0.026 : 0, now, tau);

    if (this.portHornTimer !== null) {
      window.clearInterval(this.portHornTimer);
      this.portHornTimer = null;
    }
    if (mode === 'port') {
      window.setTimeout(() => this.playDistantShipHorn(), 950);
      this.portHornTimer = window.setInterval(() => {
        this.playDistantShipHorn();
      }, 9500);
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.04);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(enabled ? 1 : 0, now, 0.06);
    }
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setSceneAmbience(mode: StageMode): void {
    this.currentAmbience = mode;
    this.applyAmbienceCrossfade(mode);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playEraFlip(): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(2100, now);
    bandpass.frequency.exponentialRampToValueAtTime(860, now + 0.075);
    bandpass.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.075, now + 0.008);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.09);

    const tickOsc = ctx.createOscillator();
    tickOsc.type = 'triangle';
    tickOsc.frequency.setValueAtTime(520, now + 0.015);
    tickOsc.frequency.exponentialRampToValueAtTime(160, now + 0.055);

    const tickGain = ctx.createGain();
    tickGain.gain.setValueAtTime(0.055, now + 0.015);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    tickOsc.connect(tickGain);
    tickGain.connect(this.sfxGain);
    tickOsc.start(now + 0.015);
    tickOsc.stop(now + 0.065);
  }

  public playTypewriterTick(pitchShift = 0): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400 + pitchShift * 360, now);
    bp.Q.value = 3.2;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.032, now + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0005, now + 0.022);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.025);
  }

  public playMarkerSwipe(): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.9;
    bp.frequency.setValueAtTime(3200, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.28);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    noise.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  public playDramaticBoom(intensity = 0.75): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (!this.unlocked) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(170, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + 0.85);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.75);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(60, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.85);

    const boomGain = ctx.createGain();
    // Keep subtle below voiceover level
    const peak = Math.min(0.24, 0.17 * intensity);
    boomGain.gain.setValueAtTime(0.001, now);
    boomGain.gain.linearRampToValueAtTime(peak, now + 0.03);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(boomGain);
    boomGain.connect(this.sfxGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.05);
    sub.stop(now + 1.05);
  }

  public playDieTick(progress = 0.5): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const baseFreq = 700 - progress * 220;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.03);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playUpliftChime(): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.055);
      g.gain.linearRampToValueAtTime(0.06, now + idx * 0.055 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.42);

      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.45);
    });
  }

  public playNewspaperSlam(): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;

    // Crisp paper snap
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1550, now);
    bp.frequency.exponentialRampToValueAtTime(460, now + 0.16);
    bp.Q.value = 1.2;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.16, now + 0.014);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.2);

    // Desk thud
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(128, now + 0.02);
    thud.frequency.exponentialRampToValueAtTime(40, now + 0.21);

    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now + 0.02);
    tg.gain.linearRampToValueAtTime(0.21, now + 0.035);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    thud.connect(tg);
    tg.connect(this.sfxGain);
    thud.start(now + 0.02);
    thud.stop(now + 0.26);
  }

  public playTransitionSwoosh(): void {
    if (this.muted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.3;
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.13);
    filter.frequency.exponentialRampToValueAtTime(390, now + 0.26);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.085);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);

    noise.start(now);
    noise.stop(now + 0.28);
  }

  public getRecordingAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.recordDest?.stream ?? null;
  }

  public async loadVoiceoverFile(file: File): Promise<string> {
    const ctx = this.ensureContext();
    if (!ctx) {
      throw new Error('Web Audio API unavailable');
    }
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    this.voiceoverBuffer = decoded;
    return file.name;
  }

  public clearVoiceover(): void {
    this.stopVoiceover();
    this.voiceoverBuffer = null;
  }

  public startVoiceover(): boolean {
    if (!this.voiceoverBuffer) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.stopVoiceover();

    const source = ctx.createBufferSource();
    source.buffer = this.voiceoverBuffer;

    const gain = ctx.createGain();
    gain.gain.value = 0.96;

    // Route voiceover directly to speakers and recording destination (clear above low SFX bed)
    source.connect(gain);
    gain.connect(ctx.destination);
    if (this.recordDest) {
      gain.connect(this.recordDest);
    }

    source.start(ctx.currentTime);
    this.voiceoverSource = source;
    this.voiceoverGain = gain;
    return true;
  }

  public stopVoiceover(): void {
    if (this.voiceoverSource) {
      try {
        this.voiceoverSource.stop();
        this.voiceoverSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.voiceoverSource = null;
    }
    if (this.voiceoverGain) {
      try {
        this.voiceoverGain.disconnect();
      } catch {
        // Ignore
      }
      this.voiceoverGain = null;
    }
  }

  public dispose(): void {
    if (this.portHornTimer !== null) {
      window.clearInterval(this.portHornTimer);
      this.portHornTimer = null;
    }
    this.stopVoiceover();
    for (const n of this.ambientNodesToStop) {
      try {
        n.stop();
        n.disconnect();
      } catch {
        // Ignore
      }
    }
    this.ambientNodesToStop = [];
    try {
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
    } catch {
      // Ignore audio teardown errors
    }
  }
}
