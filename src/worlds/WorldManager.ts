import type { ObstacleManager } from '../obstacles/ObstacleManager';
import type { EnvironmentManager } from '../environment/EnvironmentManager';
import type { Lighting } from '../world/Lighting';
import type { SceneManager } from '../core/SceneManager';
import type { World } from '../world/World';
import { WorldLoader, type WorldLoadProgressListener } from './WorldLoader';
import type { WorldConfig, WorldId } from './WorldConfig';

export class WorldManager {
  private readonly loader = new WorldLoader();
  private current: WorldConfig;
  private switching = false;

  constructor(
    initialWorld: WorldConfig,
    private readonly world: World,
    private readonly lighting: Lighting,
    private readonly environment: EnvironmentManager,
    private readonly obstacles: ObstacleManager,
    private readonly scene: SceneManager,
  ) {
    this.current = initialWorld;
    this.apply(initialWorld);
  }

  public getCurrentWorld(): WorldConfig {
    return this.current;
  }

  public async selectWorld(
    worldId: WorldId,
    onProgress?: WorldLoadProgressListener,
  ): Promise<WorldConfig> {
    if (this.switching) {
      throw new Error('A world transition is already in progress.');
    }
    this.switching = true;
    try {
      const world = await this.loader.load(worldId, onProgress);
      this.apply(world);
      return world;
    } finally {
      this.switching = false;
    }
  }

  private apply(world: WorldConfig): void {
    this.scene.setWorldAtmosphere(
      world.backgroundColor,
      world.fogColor,
      world.fogNear,
      world.fogFar,
    );
    this.world.setWorldConfig(world);
    this.lighting.setWorldConfig(world);
    this.environment.setWorldConfig(world);
    this.obstacles.setWorldConfig(world);
    this.current = world;
  }
}
