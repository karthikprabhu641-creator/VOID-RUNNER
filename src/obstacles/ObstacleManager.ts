import * as THREE from 'three';
import type { ObstacleConfig } from './ObstacleConfig';
import { ObstacleFactory } from './ObstacleFactory';
import { ObstaclePool } from './ObstaclePool';
import { ObstacleSpawner } from './ObstacleSpawner';
import type { Obstacle } from './Obstacle';

export class ObstacleManager {
  private readonly group = new THREE.Group();
  private readonly pool = new ObstaclePool();
  private readonly factory: ObstacleFactory;
  private readonly spawner: ObstacleSpawner;
  private readonly active = new Set<Obstacle>();
  private elapsedTime = 0;
  private disposed = false;

  constructor(
    laneWidth: number,
    private readonly config: ObstacleConfig,
  ) {
    this.group.name = 'ActiveObstacles';
    this.factory = new ObstacleFactory(laneWidth);
    this.spawner = new ObstacleSpawner(config.randomSeed);
  }

  public update(deltaTime: number, playerZ: number): void {
    if (this.disposed) {
      return;
    }
    this.elapsedTime += deltaTime;

    for (const obstacle of this.active) {
      if (obstacle.getPosition().z > playerZ + this.config.recycleDistance) {
        this.group.remove(obstacle.getObject3D());
        this.pool.release(obstacle);
        this.active.delete(obstacle);
      }
    }

    const patterns = this.spawner.update(
      playerZ,
      this.config.spawnDistance,
      this.config.minimumSpawnGap,
      Math.max(0, this.config.maximumActiveObstacles - this.active.size),
    );

    for (const pattern of patterns) {
      for (const item of pattern.obstacles) {
        if (this.active.size >= this.config.maximumActiveObstacles) {
          break;
        }
        const obstacle = this.pool.acquire();
        this.factory.activate(
          obstacle,
          item.type,
          item.lane,
          pattern.z,
          this.spawnerSeed(pattern.z),
        );
        this.active.add(obstacle);
        this.group.add(obstacle.getObject3D());
      }
    }

    for (const obstacle of this.active) {
      obstacle.update(deltaTime, this.elapsedTime);
    }
  }

  private spawnerSeed(z: number): number {
    return Math.abs(Math.round(z * 1000));
  }

  public getObstacles(): readonly Obstacle[] {
    return [...this.active];
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public getActiveCount(): number {
    return this.active.size;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.active.clear();
    this.group.clear();
    this.pool.dispose();
  }
}
