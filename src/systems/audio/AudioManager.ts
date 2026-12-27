import { AudioEngine } from './AudioEngine';
import { MusicManager } from './MusicManager';
import { AmbientAudioManager } from './AmbientAudioManager';
import { SoundEffectManager } from './SoundEffectManager';
import { DEFAULT_AUDIO_SETTINGS, type AudioSettings } from './AudioConfig';
import type { AudioEvent } from './AudioEvents';
import type { WorldId } from '../../worlds/WorldConfig';

const AUDIO_STORAGE_KEY = 'void-runner-audio';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class AudioManager {
  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  public readonly engine = new AudioEngine();
  public readonly music = new MusicManager(this.engine);
  public readonly environment = new AmbientAudioManager(this.engine);
  public readonly effects = new SoundEffectManager(this.engine);
  private initialized = false;
  private footstepAccumulator = 0;
  private paused = false;
  private worldId: WorldId = 'jungle';

  constructor() {
    this.load();
  }

  public async initialize(): Promise<void> {
    if (this.initialized) {
      await this.engine.ensureRunning();
      return;
    }
    await this.engine.initialize();
    this.initialized = true;
    this.engine.applySettings(this.settings);
  }

  public async ensureUserGesture(): Promise<void> {
    await this.initialize();
    await this.engine.ensureRunning();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(next: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...next };
    this.engine.applySettings(this.settings);
    this.save();
  }

  public setWorld(worldId: WorldId): void {
    this.worldId = worldId;
    this.music.setWorld(worldId);
    this.environment.setWorld(worldId);
  }

  public startGameplay(worldId: WorldId): void {
    this.worldId = worldId;
    this.music.setWorld(worldId);
    this.environment.setWorld(worldId);
    this.paused = false;
    this.music.start();
    this.environment.start();
  }

  public pause(): void {
    if (this.paused) return;
    this.paused = true;
    this.play({ type: 'pause' });
  }

  public resume(worldId: WorldId): void {
    if (!this.paused) return;
    this.paused = false;
    this.setWorld(worldId);
    this.play({ type: 'resume' });
  }

  public stopGameplay(): void {
    this.music.stop();
    this.environment.stop();
  }

  public gameOver(): void {
    this.stopGameplay();
    this.music.gameOver();
  }

  public missionComplete(): void {
    this.music.missionComplete();
  }

  public update(deltaTime: number, running: boolean, forwardSpeed: number): void {
    this.music.setIntensity(forwardSpeed);
    if (!running || this.paused) return;
    this.footstepAccumulator += deltaTime;
    const interval = Math.max(0.22, 0.42 - forwardSpeed / 100);
    if (this.footstepAccumulator >= interval) {
      this.footstepAccumulator %= interval;
      this.play({ type: 'footstep', worldId: this.worldId });
    }
  }

  public play(event: AudioEvent): void {
    void this.ensureUserGesture();
    this.effects.play(event);
  }

  public dispose(): void {
    this.stopGameplay();
    this.music.dispose();
    this.environment.dispose();
    this.engine.dispose();
  }

  private save(): void {
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch (error) {
      console.warn('[Audio] Could not save audio settings:', error);
    }
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!isObject(parsed)) return;
      for (const key of Object.keys(DEFAULT_AUDIO_SETTINGS) as (keyof AudioSettings)[]) {
        const value = parsed[key];
        if (typeof value === typeof DEFAULT_AUDIO_SETTINGS[key]) {
          Object.assign(this.settings, { [key]: value });
        }
      }
    } catch (error) {
      console.warn('[Audio] Could not load audio settings:', error);
    }
  }
}
