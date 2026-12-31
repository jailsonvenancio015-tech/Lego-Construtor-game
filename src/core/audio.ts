import type { AmbientMode } from './types';

export type SoundType = 'place' | 'remove' | 'paint' | 'rotate' | 'zoom' | 'undo' | 'error' | 'click';

export interface AmbientConfig {
  enabled: boolean;
  masterVolume: number;
  mode: AmbientMode;
  hour: number;
  windVolume: number;
  birdsVolume: number;
  cicadasVolume: number;
  cricketsVolume: number;
}

class SoundSynth {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.7;

  // Ambient soundscape nodes
  private ambientMaster: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windLfoGain: GainNode | null = null;
  private cicadaGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private ambientCfg: AmbientConfig = {
    enabled: true,
    masterVolume: 0.55,
    mode: 'auto',
    hour: 16,
    windVolume: 0.65,
    birdsVolume: 0.7,
    cicadasVolume: 0.6,
    cricketsVolume: 0.65,
  };
  private ambientStarted = false;
  private currentWeights = { windStrength: 0.35, birds: 0.2, cicadas: 0.5, crickets: 0, label: 'Tarde' };

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(2, volume));
  }

  public getAmbientLabel(): string {
    if (!this.ambientCfg.enabled || this.ambientCfg.masterVolume <= 0.01) return 'Silêncio';
    return this.currentWeights.label;
  }

  public configureAmbient(cfg: AmbientConfig): void {
    this.ambientCfg = { ...cfg };
    this.currentWeights = this.computeWeights(cfg);
    this.applyAmbientLevels();
  }

  public unlockAmbient(): void {
    if (!this.ambientCfg.enabled) return;
    const ctx = this.ensureRawCtx();
    if (!ctx) return;
    if (!this.ambientStarted) {
      this.initAmbientGraph(ctx);
    }
    this.applyAmbientLevels();
  }

  public testBirdOrCricket(): void {
    const ctx = this.ensureRawCtx();
    if (!ctx) return;
    if (!this.ambientStarted) this.initAmbientGraph(ctx);
    if (this.currentWeights.crickets > 0.4) {
      this.spawnCricketChirp(ctx, 0.85);
    } else if (this.currentWeights.cicadas > 0.45) {
      this.spawnBirdCall(ctx, 0.6);
    } else {
      this.spawnBirdCall(ctx, 0.9);
    }
  }

  private computeWeights(cfg: AmbientConfig): {
    windStrength: number;
    birds: number;
    cicadas: number;
    crickets: number;
    label: string;
  } {
    if (cfg.mode === 'morning') {
      return { windStrength: 0.32, birds: 1.0, cicadas: 0.05, crickets: 0.0, label: 'Brisa e pássaros' };
    }
    if (cfg.mode === 'afternoon') {
      return { windStrength: 0.72, birds: 0.15, cicadas: 1.0, crickets: 0.15, label: 'Cigarras e vento' };
    }
    if (cfg.mode === 'night') {
      return { windStrength: 0.85, birds: 0.0, cicadas: 0.0, crickets: 1.0, label: 'Grilos e vento' };
    }
    if (cfg.mode === 'custom') {
      return { windStrength: 0.75, birds: 1.0, cicadas: 1.0, crickets: 1.0, label: 'Personalizado' };
    }
    // Auto by hour: morning breeze & birds -> afternoon cicadas & wind -> night strong wind & crickets
    const h = ((cfg.hour % 24) + 24) % 24;
    if (h >= 5.5 && h < 12.5) {
      const morningPeak = Math.sin(((h - 5.5) / 7) * Math.PI);
      return {
        windStrength: 0.25 + 0.15 * (1 - morningPeak),
        birds: Math.max(0.35, morningPeak),
        cicadas: h > 11 ? (h - 11) * 0.25 : 0,
        crickets: h < 6.8 ? (6.8 - h) * 0.45 : 0,
        label: 'Brisa e pássaros',
      };
    }
    if (h >= 12.5 && h < 19.5) {
      const duskRamp = Math.max(0, Math.min(1, (h - 13) / 4.5));
      return {
        windStrength: 0.42 + duskRamp * 0.45,
        birds: Math.max(0.05, (1 - duskRamp) * 0.35),
        cicadas: 0.35 + Math.sin(Math.min(1, (h - 12.5) / 6.5) * Math.PI) * 0.65,
        crickets: h > 17.8 ? (h - 17.8) / 1.7 : 0,
        label: 'Cigarras e vento',
      };
    }
    return {
      windStrength: 0.86,
      birds: 0,
      cicadas: h >= 19.5 && h < 20.5 ? (20.5 - h) * 0.3 : 0,
      crickets: 0.95,
      label: 'Grilos e vento',
    };
  }

  private ensureRawCtx(): AudioContext | null {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.01) return null;
    return this.ensureRawCtx();
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 4): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const out = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private initAmbientGraph(ctx: AudioContext): void {
    if (this.ambientStarted) return;
    this.ambientStarted = true;

    try {
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      this.ambientMaster = master;

      const noiseBuf = this.createPinkNoiseBuffer(ctx, 5);

      // Gentle modulated wind bed
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.4;
      this.windFilter = windFilter;

      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      this.windGain = windGain;

      // Slow organic wind swell LFO
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.13;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 110;
      this.windLfoGain = lfoGain;
      lfo.connect(lfoGain).connect(windFilter.frequency);
      lfo.start();

      windSrc.connect(windFilter).connect(windGain).connect(master);
      windSrc.start();

      // Warm afternoon cicadas chorus (soft pulsing bandpass buzz)
      const cicadaSrc = ctx.createBufferSource();
      cicadaSrc.buffer = noiseBuf;
      cicadaSrc.loop = true;

      const cicadaBp = ctx.createBiquadFilter();
      cicadaBp.type = 'bandpass';
      cicadaBp.frequency.value = 5100;
      cicadaBp.Q.value = 4.2;

      const cicadaMod = ctx.createOscillator();
      cicadaMod.type = 'sine';
      cicadaMod.frequency.value = 16; // soft flutter
      const cicadaModGain = ctx.createGain();
      cicadaModGain.gain.value = 0.015;

      const cicadaSlow = ctx.createOscillator();
      cicadaSlow.type = 'sine';
      cicadaSlow.frequency.value = 0.22; // gentle wave in/out
      const cicadaSlowGain = ctx.createGain();
      cicadaSlowGain.gain.value = 0.018;

      const cicadaGain = ctx.createGain();
      cicadaGain.gain.value = 0;
      this.cicadaGain = cicadaGain;

      cicadaMod.connect(cicadaModGain).connect(cicadaGain.gain);
      cicadaSlow.connect(cicadaSlowGain).connect(cicadaGain.gain);
      cicadaMod.start();
      cicadaSlow.start();

      cicadaSrc.connect(cicadaBp).connect(cicadaGain).connect(master);
      cicadaSrc.start();

      // Periodic serene bird calls & cricket/grasshopper chirps
      if (this.ambientTimer !== null) clearInterval(this.ambientTimer);
      this.ambientTimer = window.setInterval(() => {
        if (!this.ctx || !this.ambientMaster || this.ctx.state !== 'running') return;
        if (!this.ambientCfg.enabled || this.ambientCfg.masterVolume <= 0.01) return;

        const w = this.currentWeights;
        const birdLevel = w.birds * this.ambientCfg.birdsVolume;
        const cricketLevel = w.crickets * this.ambientCfg.cricketsVolume;

        if (birdLevel > 0.08 && Math.random() < 0.36 * birdLevel) {
          this.spawnBirdCall(this.ctx, birdLevel);
        }
        if (cricketLevel > 0.08 && Math.random() < 0.55 * cricketLevel) {
          this.spawnCricketChirp(this.ctx, cricketLevel);
        }
      }, 1500);
    } catch {
      // Ignore Web Audio errors in headless/restricted environments
    }
  }

  private applyAmbientLevels(): void {
    if (!this.ctx || !this.ambientMaster || !this.windGain || !this.windFilter || !this.cicadaGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const active = this.ambientCfg.enabled && this.ambientCfg.masterVolume > 0.01;
    const masterVal = active ? Math.min(0.9, this.ambientCfg.masterVolume * 0.72) : 0;
    this.ambientMaster.gain.setTargetAtTime(masterVal, now, 0.35);

    const w = this.currentWeights;
    const windLevel = active ? w.windStrength * this.ambientCfg.windVolume : 0;
    this.windGain.gain.setTargetAtTime(windLevel * 0.24, now, 0.6);
    this.windFilter.frequency.setTargetAtTime(220 + w.windStrength * 440, now, 0.6);
    if (this.windLfoGain) {
      this.windLfoGain.gain.setTargetAtTime(60 + w.windStrength * 180, now, 0.6);
    }

    const cicadaLevel = active ? w.cicadas * this.ambientCfg.cicadasVolume : 0;
    this.cicadaGain.gain.setTargetAtTime(cicadaLevel * 0.065, now, 0.5);
  }

  private spawnBirdCall(ctx: AudioContext, level: number): void {
    if (!this.ambientMaster) return;
    try {
      const now = ctx.currentTime + Math.random() * 0.35;
      const baseFreq = 2100 + Math.random() * 1400;
      const notes = Math.random() < 0.5 ? 2 : 3;

      for (let i = 0; i < notes; i++) {
        const t = now + i * (0.14 + Math.random() * 0.06);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const f0 = baseFreq * (i % 2 === 0 ? 1 : 1.18 + Math.random() * 0.14);
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 1.16 : 0.88), t + 0.11);

        const peak = Math.min(0.055, 0.032 * level);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.12);

        osc.connect(g).connect(this.ambientMaster);
        osc.start(t);
        osc.stop(t + 0.13);
      }
    } catch {
      // ignore
    }
  }

  private spawnCricketChirp(ctx: AudioContext, level: number): void {
    if (!this.ambientMaster) return;
    try {
      const now = ctx.currentTime + Math.random() * 0.4;
      const freq = 4050 + Math.random() * 650;
      const pulses = 3 + Math.floor(Math.random() * 3);

      for (let i = 0; i < pulses; i++) {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        const peak = Math.min(0.036, 0.02 * level);
        g.gain.setValueAtTime(0.0005, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.048);

        osc.connect(g).connect(this.ambientMaster);
        osc.start(t);
        osc.stop(t + 0.055);
      }
    } catch {
      // ignore
    }
  }

  public play(type: SoundType): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peak = Math.max(0.002, Math.min(0.28, 0.11 * this.volume));

      switch (type) {
        case 'place':
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520 + (Math.random() - 0.5) * 40, now);
          osc.frequency.exponentialRampToValueAtTime(340, now + 0.07);
          gain.gain.setValueAtTime(peak, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.085);
          break;
        case 'remove':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(280, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
          gain.gain.setValueAtTime(peak * 0.9, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.11);
          break;
        case 'paint':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(640, now);
          osc.frequency.exponentialRampToValueAtTime(780, now + 0.06);
          gain.gain.setValueAtTime(peak * 0.65, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.075);
          break;
        case 'rotate':
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(560, now + 0.05);
          gain.gain.setValueAtTime(peak * 0.5, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.065);
          break;
        case 'zoom':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(480, now);
          osc.frequency.exponentialRampToValueAtTime(620, now + 0.05);
          gain.gain.setValueAtTime(peak * 0.4, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.065);
          break;
        case 'undo':
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(380, now);
          osc.frequency.exponentialRampToValueAtTime(260, now + 0.07);
          gain.gain.setValueAtTime(peak * 0.65, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.085);
          break;
        case 'error':
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(175, now);
          osc.frequency.exponentialRampToValueAtTime(120, now + 0.11);
          gain.gain.setValueAtTime(peak * 0.55, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.13);
          break;
        case 'click':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(720, now);
          gain.gain.setValueAtTime(peak * 0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.045);
          break;
      }
    } catch {
      // Ignore audio failures in restricted contexts
    }
  }

  public dispose(): void {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.ambientStarted = false;
  }
}

export const sound = new SoundSynth();
