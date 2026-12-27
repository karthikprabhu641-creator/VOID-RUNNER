import type { AudioEngine } from './AudioEngine';
import type { WorldId } from '../../worlds/WorldConfig';

const WORLD_NOTES: Record<WorldId, readonly number[]> = {
  jungle: [110, 146.83, 164.81, 130.81],
  cyber: [55, 82.41, 110, 73.42],
  desert: [98, 130.81, 146.83, 123.47],
  frozen: [65.41, 87.31, 98, 73.42],
};

export class MusicManager {
  private timer: number | undefined;
  private step = 0;
  private worldId: WorldId = 'jungle';
  private speedIntensity = 0;

  constructor(private readonly engine: AudioEngine) {}

  public setWorld(worldId: WorldId): void {
    if (this.worldId === worldId && this.timer !== undefined) return;
    this.worldId = worldId;
    this.restart();
  }

  public setIntensity(speed: number): void {
    this.speedIntensity = Math.max(0, Math.min(1, speed / 40));
  }

  public start(): void {
    if (this.timer !== undefined) return;
    this.timer = window.setInterval(() => this.playStep(), 420);
  }

  public stop(): void {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
  }

  public gameOver(): void {
    this.stop();
    this.engine.createTone(73.42, 0.7, 'music', 'triangle', 0.16);
  }

  public missionComplete(): void {
    this.engine.createTone(329.63, 0.18, 'music', 'triangle', 0.12);
    window.setTimeout(() => this.engine.createTone(440, 0.22, 'music', 'triangle', 0.12), 140);
  }

  private restart(): void {
    this.step = 0;
  }

  private playStep(): void {
    const notes = WORLD_NOTES[this.worldId];
    const note = notes[this.step++ % notes.length];
    this.engine.createTone(
      note,
      0.28 + this.speedIntensity * 0.12,
      'music',
      this.worldId === 'cyber' ? 'square' : 'triangle',
      0.025 + this.speedIntensity * 0.018,
    );
  }

  public dispose(): void {
    this.stop();
  }
}
