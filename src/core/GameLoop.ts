export type UpdateCallback = (deltaTime: number, elapsedTime: number) => void;
export type RenderCallback = () => void;

/**
 * Centralized requestAnimationFrame loop with clamped delta-time calculation,
 * clean start/stop lifecycle, and zero per-frame object allocations.
 */
export class GameLoop {
  private readonly onUpdate: UpdateCallback;
  private readonly onRender: RenderCallback;
  private readonly maxDeltaTime: number;

  private animationFrameId: number | null = null;
  private running = false;
  private lastTimestampMs = 0;
  private elapsedTime = 0;

  constructor(onUpdate: UpdateCallback, onRender: RenderCallback, maxDeltaTime = 0.1) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.maxDeltaTime = maxDeltaTime;
  }

  public start(): void {
    if (this.running) {
      return;
    }

    this.running = true;
    this.lastTimestampMs = performance.now();
    this.animationFrameId = window.requestAnimationFrame(this.tick);
  }

  public stop(): void {
    if (!this.running) {
      return;
    }

    this.running = false;
    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public isRunning(): boolean {
    return this.running;
  }

  public getElapsedTime(): number {
    return this.elapsedTime;
  }

  private readonly tick = (timestampMs: number): void => {
    if (!this.running) {
      return;
    }

    const rawDeltaSeconds = (timestampMs - this.lastTimestampMs) / 1000;
    this.lastTimestampMs = timestampMs;

    const deltaTime = Math.min(Math.max(rawDeltaSeconds, 0), this.maxDeltaTime);
    this.elapsedTime += deltaTime;

    this.onUpdate(deltaTime, this.elapsedTime);
    this.onRender();

    if (this.running) {
      this.animationFrameId = window.requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.stop();
  }
}
