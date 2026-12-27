import { getWorldConfig } from './WorldRegistry';
import type { WorldConfig, WorldId } from './WorldConfig';

export type WorldLoadProgressListener = (progress: number) => void;

export class WorldLoader {
  private readonly cache = new Map<WorldId, WorldConfig>();

  public async load(
    worldId: WorldId,
    onProgress?: WorldLoadProgressListener,
  ): Promise<WorldConfig> {
    onProgress?.(0);
    let world = this.cache.get(worldId);
    if (!world) {
      await Promise.resolve();
      world = getWorldConfig(worldId);
      this.cache.set(worldId, world);
    }
    onProgress?.(100);
    return world;
  }
}
