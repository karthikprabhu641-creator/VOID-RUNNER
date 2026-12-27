import type { AudioEngine } from './AudioEngine';
import type { WorldId } from '../../worlds/WorldConfig';

export class AmbientAudioManager {
  private timer: number | undefined;
  private worldId: WorldId = 'jungle';
  private strength = 0.5;

  constructor(private readonly engine: AudioEngine) {}

  public setWorld(worldId: WorldId): void {
    this.worldId = worldId;
  }

  public setStrength(strength: number): void {
    this.strength = Math.max(0, Math.min(1, strength));
  }

  public start(): void {
    if (this.timer !== undefined) return;
    this.timer = window.setInterval(() => this.playAmbient(), 1800);
  }

  public stop(): void {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
  }

  private playAmbient(): void {
    const base = this.worldId === 'cyber' ? 70 :
      this.worldId === 'desert' ? 95 :
      this.worldId === 'frozen' ? 80 : 180;
    this.engine.createNoise(0.9, 'environment', 0.025 * this.strength);
    this.engine.createTone(base, 1.2, 'environment', 'sine', 0.018 * this.strength);
  }

  public dispose(): void {
    this.stop();
  }
}
