import { AudioMixer } from './AudioMixer';
import { AudioPool } from './AudioPool';
import type { AudioCategory, AudioSettings } from './AudioConfig';

export class AudioEngine {
  private context: AudioContext | null = null;
  private mixer: AudioMixer | null = null;
  public readonly pool = new AudioPool();

  public async initialize(): Promise<void> {
    if (this.context) {
      if (this.context.state === 'suspended') await this.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext;
    if (!AudioContextClass) {
      console.warn('[Audio] Web Audio API is not supported.');
      return;
    }
    this.context = new AudioContextClass();
    this.mixer = new AudioMixer(this.context);
  }

  public async ensureRunning(): Promise<void> {
    await this.initialize();
    if (this.context?.state === 'suspended') await this.context.resume();
  }

  public getContext(): AudioContext | null {
    return this.context;
  }

  public getOutput(category: AudioCategory): GainNode | null {
    return this.mixer?.get(category) ?? null;
  }

  public applySettings(settings: AudioSettings): void {
    this.mixer?.apply(settings);
  }

  public createTone(
    frequency: number,
    duration: number,
    category: AudioCategory = 'sfx',
    type: OscillatorType = 'sine',
    gainLevel = 0.12,
  ): void {
    if (!this.context || !this.mixer || this.context.state !== 'running') return;
    if (!this.pool.canPlay()) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.mixer.get(category));
    this.pool.started();
    oscillator.start(now);
    oscillator.stop(now + duration);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
      this.pool.stopped();
    };
  }

  public createNoise(
    duration: number,
    category: AudioCategory,
    gainLevel = 0.08,
  ): void {
    if (!this.context || !this.mixer || this.context.state !== 'running') return;
    if (!this.pool.canPlay()) return;
    const frameCount = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, frameCount, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    gain.gain.value = gainLevel;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.mixer.get(category));
    this.pool.started();
    source.start();
    source.stop(this.context.currentTime + duration);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      this.pool.stopped();
    };
  }

  public dispose(): void {
    this.mixer?.dispose();
    if (this.context && this.context.state !== 'closed') {
      void this.context.close();
    }
    this.context = null;
    this.mixer = null;
  }
}
